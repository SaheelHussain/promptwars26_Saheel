import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { WorkspaceState } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    return await signInWithPopup(auth, provider);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Google Sign-In popup was closed before completing.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'Your browser blocked the Google Sign-In popup. Allow popups or sign in with Email or a Quick Profile on this page.'
      );
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error(
        'This domain is not yet added to Firebase Authentication Authorized Domains.'
      );
    }
    throw error;
  }
}

export async function signOutGoogle() {
  return signOut(auth);
}

function buildWorkspacePayload(uid: string, state: WorkspaceState) {
  return stripUndefined({
    ownerId: uid,
    stage: state.stage,
    targetRole: state.targetRole,
    weeklyHours: state.weeklyHours,
    scopeMode: state.scopeMode,
    profile: state.profile,
    completedActivityIds: state.completedActivityIds.slice(0, 60),
    savedPausedActivityIds: state.savedPausedActivityIds.slice(0, 60),
    skillEvidence: state.skillEvidence,
    experiments: state.experiments,
    showcaseProjects: state.showcaseProjects.slice(0, 30),
    identityNarrative: state.identityNarrative ?? null,
    currentPlan: state.currentPlan,
    previousPlan: state.previousPlan ?? null,
    lastPlanDiff: state.lastPlanDiff ?? null,
  });
}

export async function loadOrCreateUserWorkspace(
  user: User,
  guestFallbackState: WorkspaceState
): Promise<WorkspaceState> {
  const userPath = `users/${user.uid}`;
  const workspacePath = `users/${user.uid}/workspaces/main`;
  const userRef = doc(db, 'users', user.uid);
  const workspaceRef = doc(db, 'users', user.uid, 'workspaces', 'main');

  let existingUserSnap;
  try {
    existingUserSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  let existingWsSnap;
  try {
    existingWsSnap = await getDoc(workspaceRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, workspacePath);
  }

  if (existingUserSnap.exists() && existingWsSnap.exists()) {
    const data = existingWsSnap.data();
    return {
      stage: data.stage,
      profile: data.profile,
      targetRole: data.targetRole,
      weeklyHours: data.weeklyHours,
      scopeMode: data.scopeMode,
      completedActivityIds: data.completedActivityIds ?? [],
      savedPausedActivityIds: data.savedPausedActivityIds ?? [],
      skillEvidence: data.skillEvidence ?? guestFallbackState.skillEvidence,
      experiments: data.experiments ?? {},
      showcaseProjects: data.showcaseProjects ?? [],
      identityNarrative: data.identityNarrative ?? null,
      currentPlan: data.currentPlan,
      previousPlan: data.previousPlan ?? null,
      lastPlanDiff: data.lastPlanDiff ?? null,
    };
  }

  const displayName = (user.displayName || user.email?.split('@')[0] || 'FORK Learner').slice(0, 120);
  const userDocPayload: Record<string, unknown> = {
    uid: user.uid,
    displayName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (user.photoURL && user.photoURL.length <= 500) {
    userDocPayload.photoURL = user.photoURL;
  }

  const wsPayload = {
    ...buildWorkspacePayload(user.uid, guestFallbackState),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (!existingUserSnap.exists() && !existingWsSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(userRef, userDocPayload);
      batch.set(workspaceRef, wsPayload);
      await batch.commit();
    } else if (!existingUserSnap.exists()) {
      await setDoc(userRef, userDocPayload);
    } else {
      await setDoc(workspaceRef, wsPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, workspacePath);
  }

  return guestFallbackState;
}

export async function saveWorkspaceToFirestore(uid: string, state: WorkspaceState): Promise<void> {
  const workspacePath = `users/${uid}/workspaces/main`;
  const workspaceRef = doc(db, 'users', uid, 'workspaces', 'main');
  const payload = {
    ...buildWorkspacePayload(uid, state),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(workspaceRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, workspacePath);
  }
}
