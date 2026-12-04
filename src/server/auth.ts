import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'crypto';
import fs from 'fs';
import path from 'path';
import { buildCareerPlan } from '../lib/planner.ts';
import type {
  AuthAccount,
  AuthSessionResponse,
  CareerStage,
  PersonaPreset,
  RoleId,
  WorkspaceState,
} from '../lib/types.ts';
import {
  createInitialWorkspaceState,
  hasWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from './store.ts';

interface StoredAccount {
  uid: string;
  email: string;
  displayName: string;
  stage: CareerStage;
  workspaceId: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface SessionTokenPayload {
  uid: string;
  displayName: string;
  email?: string;
  stage: CareerStage;
  provider: 'email' | 'persona';
  workspaceId: string;
  subtitle?: string;
  exp?: number;
}

export interface IssuedAuthSession extends AuthSessionResponse {
  token: string;
}

const VALID_STAGES: CareerStage[] = [
  'class_10',
  'intermediate',
  'college',
  'internship',
  'dream_job',
];

const VALID_ROLES: RoleId[] = [
  'data_analyst',
  'ux_designer',
  'software_engineer',
  'product_manager',
];

const DATA_DIR = process.env.FORK_DATA_DIR
  ? path.resolve(process.env.FORK_DATA_DIR)
  : process.env.VERCEL
    ? path.join('/tmp', 'fork-data')
    : path.resolve(process.cwd(), '.data');
const ACCOUNTS_FILE = path.resolve(DATA_DIR, 'accounts.json');

if (!ACCOUNTS_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid accounts storage path configuration.');
}

let sessionSecret: string | null | undefined;

const memoryAccounts = new Map<string, StoredAccount>();

export class AuthError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

export const PERSONA_PRESETS: PersonaPreset[] = [
  {
    id: 'aarav_class10',
    displayName: 'Aarav Mehta',
    stage: 'class_10',
    targetRole: 'data_analyst',
    tagline: 'Testing numbers & logic early · 4 hrs/wk',
  },
  {
    id: 'maya_college',
    displayName: 'Maya Lin',
    stage: 'college',
    targetRole: 'ux_designer',
    tagline: 'Comparing UX vs. Data in college · 8 hrs/wk',
  },
  {
    id: 'rohan_intern',
    displayName: 'Rohan Nair',
    stage: 'internship',
    targetRole: 'software_engineer',
    tagline: 'Prepping verifiable API & UI work · 10 hrs/wk',
  },
  {
    id: 'priya_switch',
    displayName: 'Priya Kapoor',
    stage: 'dream_job',
    targetRole: 'product_manager',
    tagline: 'Pivoting roles on a 6 hrs/wk budget',
  },
];

function loadAccountsMap(): Map<string, StoredAccount> {
  try {
    if (fs.existsSync(ACCOUNTS_FILE)) {
      const raw = fs.readFileSync(ACCOUNTS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoredAccount[];
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item?.email && item?.passwordHash && item?.salt && item?.workspaceId) {
            memoryAccounts.set(item.email.toLowerCase(), item);
          }
        }
      }
    }
  } catch {
    // Keep in-memory accounts if disk read fails
  }
  return memoryAccounts;
}

function persistAccountsMap(accounts: Map<string, StoredAccount>): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tempFile = `${ACCOUNTS_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(
      tempFile,
      JSON.stringify(Array.from(accounts.values()), null, 2),
      'utf-8'
    );
    fs.renameSync(tempFile, ACCOUNTS_FILE);
  } catch {
    // Keep in-memory state if filesystem is read-only
  }
}

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHashHex: string): boolean {
  const derived = scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHashHex, 'hex');
  if (derived.length !== stored.length) return false;
  return timingSafeEqual(derived, stored);
}

function getSessionSecret(): string | null {
  if (sessionSecret !== undefined) return sessionSecret;

  const configuredSecret = process.env.SESSION_SECRET?.trim();
  if (configuredSecret) {
    sessionSecret = configuredSecret;
  } else if (process.env.VERCEL) {
    sessionSecret = null;
  } else {
    sessionSecret = randomBytes(32).toString('hex');
  }

  return sessionSecret;
}

function requireSessionSecret(): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new AuthError(
      'Sign-in is not configured on this Vercel deployment. Add a stable SESSION_SECRET environment variable and redeploy.',
      503
    );
  }
  return secret;
}

function signSessionToken(payload: SessionTokenPayload): string {
  const secret = requireSessionSecret();
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(authHeader.trim());
  return match ? match[1] : null;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;
  const secret = getSessionSecret();
  if (!secret) return null;

  const expectedSig = createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as SessionTokenPayload;
    if (
      !parsed ||
      typeof parsed.uid !== 'string' ||
      typeof parsed.workspaceId !== 'string' ||
      !/^[a-zA-Z0-9_-]{16,128}$/.test(parsed.workspaceId) ||
      (parsed.exp !== undefined &&
        (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()))
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function normalizeEmail(email: unknown): string {
  if (typeof email !== 'string') {
    throw new AuthError('Please enter a valid email address.', 400);
  }
  const normalized = email.trim().toLowerCase();
  if (
    normalized.length < 5 ||
    normalized.length > 160 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)
  ) {
    throw new AuthError('Please enter a valid email address.', 400);
  }
  return normalized;
}

function normalizePassword(password: unknown, requireMinLength = true): string {
  if (typeof password !== 'string' || password.length === 0) {
    throw new AuthError('Please enter your password.', 400);
  }
  if (requireMinLength && password.length < 6) {
    throw new AuthError('Password must be at least 6 characters long.', 400);
  }
  if (password.length > 128) {
    throw new AuthError('Password must be 128 characters or fewer.', 400);
  }
  return password;
}

function normalizeDisplayName(displayName: unknown, fallback = 'FORK Learner'): string {
  if (typeof displayName !== 'string') return fallback;
  const trimmed = displayName.trim().replace(/\s+/g, ' ');
  if (trimmed.length === 0) return fallback;
  return trimmed.slice(0, 80);
}

function normalizeStage(stage: unknown, fallback: CareerStage = 'college'): CareerStage {
  if (typeof stage === 'string' && VALID_STAGES.includes(stage as CareerStage)) {
    return stage as CareerStage;
  }
  return fallback;
}

function normalizeOptionalRole(role: unknown): RoleId | undefined {
  if (typeof role === 'string' && VALID_ROLES.includes(role as RoleId)) {
    return role as RoleId;
  }
  return undefined;
}

function buildSeededWorkspace(params: {
  stage: CareerStage;
  targetRole?: RoleId;
  pathChosen?: boolean;
  weeklyHours?: number;
  goalStatement?: string;
}): WorkspaceState {
  const base = createInitialWorkspaceState();
  const targetRole = params.targetRole ?? base.targetRole;
  const weeklyHours = params.weeklyHours ?? base.weeklyHours;
  const stage = params.stage;
  const pathChosen =
    typeof params.pathChosen === 'boolean' ? params.pathChosen : Boolean(params.targetRole);

  return {
    ...base,
    stage,
    targetRole,
    weeklyHours,
    profile: {
      ...base.profile,
      stage,
      weeklyHours,
      pathChosen,
      goalStatement: params.goalStatement ?? base.profile.goalStatement,
    },
    currentPlan: buildCareerPlan({
      targetRole,
      weeklyHours,
      scopeMode: base.scopeMode,
      completedActivityIds: [],
      skillEvidence: base.skillEvidence,
    }),
  };
}

export function registerEmailAccount(input: {
  email: unknown;
  password: unknown;
  displayName: unknown;
  stage?: unknown;
  targetRole?: unknown;
}): IssuedAuthSession {
  requireSessionSecret();
  const email = normalizeEmail(input.email);
  const password = normalizePassword(input.password, true);
  const displayName = normalizeDisplayName(input.displayName, '');
  if (!displayName) {
    throw new AuthError('Please enter your name to create an account.', 400);
  }
  const stage = normalizeStage(input.stage, 'college');
  const chosenRole = normalizeOptionalRole(input.targetRole);

  const accounts = loadAccountsMap();
  if (accounts.has(email)) {
    throw new AuthError(
      'An account with this email already exists. Switch to Sign in instead.',
      409
    );
  }

  const salt = randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const workspaceId = `acct_${createHash('sha256').update(email).digest('hex').slice(0, 28)}`;
  const uid = `usr_${randomUUID().replace(/-/g, '')}`;

  const stored: StoredAccount = {
    uid,
    email,
    displayName,
    stage,
    workspaceId,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  accounts.set(email, stored);
  persistAccountsMap(accounts);

  const workspace = hasWorkspaceState(workspaceId)
    ? loadWorkspaceState(workspaceId)
    : buildSeededWorkspace({
        stage,
        targetRole: chosenRole,
        pathChosen: Boolean(chosenRole),
      });
  saveWorkspaceState(workspaceId, workspace);

  const payload: SessionTokenPayload = {
    uid,
    displayName,
    email,
    stage,
    provider: 'email',
    workspaceId,
  };

  const account: AuthAccount = {
    uid,
    displayName,
    email,
    stage,
    provider: 'email',
  };

  return {
    token: signSessionToken(payload),
    account,
    workspace,
  };
}

export function loginEmailAccount(input: {
  email: unknown;
  password: unknown;
}): IssuedAuthSession {
  requireSessionSecret();
  const email = normalizeEmail(input.email);
  const password = normalizePassword(input.password, false);

  const accounts = loadAccountsMap();
  const stored = accounts.get(email);

  if (!stored || !verifyPassword(password, stored.salt, stored.passwordHash)) {
    throw new AuthError('Invalid email or password. Please check your credentials.', 401);
  }

  const workspace = loadWorkspaceState(stored.workspaceId);

  const payload: SessionTokenPayload = {
    uid: stored.uid,
    displayName: stored.displayName,
    email: stored.email,
    stage: stored.stage,
    provider: 'email',
    workspaceId: stored.workspaceId,
  };

  const account: AuthAccount = {
    uid: stored.uid,
    displayName: stored.displayName,
    email: stored.email,
    stage: stored.stage,
    provider: 'email',
  };

  return {
    token: signSessionToken(payload),
    account,
    workspace,
  };
}

export function loginPersonaAccount(input: {
  presetId?: unknown;
  displayName?: unknown;
  stage?: unknown;
  targetRole?: unknown;
}): IssuedAuthSession {
  requireSessionSecret();
  if (typeof input.presetId === 'string' && input.presetId.trim().length > 0) {
    const preset = PERSONA_PRESETS.find((p) => p.id === input.presetId);
    if (!preset) {
      throw new AuthError('Selected learner profile was not found.', 404);
    }

    const workspaceId = `persona_${createHash('sha256').update(preset.id).digest('hex').slice(0, 26)}`;
    const weeklyHours =
      preset.id === 'aarav_class10'
        ? 4
        : preset.id === 'maya_college'
          ? 8
          : preset.id === 'rohan_intern'
            ? 10
            : 6;

    let workspace: WorkspaceState;
    if (hasWorkspaceState(workspaceId)) {
      workspace = loadWorkspaceState(workspaceId);
    } else {
      workspace = buildSeededWorkspace({
        stage: preset.stage,
        targetRole: preset.targetRole,
        pathChosen: true,
        weeklyHours,
        goalStatement: preset.tagline,
      });
      saveWorkspaceState(workspaceId, workspace);
    }

    const uid = `per_${preset.id}`;
    const payload: SessionTokenPayload = {
      uid,
      displayName: preset.displayName,
      stage: preset.stage,
      provider: 'persona',
      workspaceId,
      subtitle: preset.tagline,
    };

    const account: AuthAccount = {
      uid,
      displayName: preset.displayName,
      stage: preset.stage,
      targetRole: preset.targetRole,
      provider: 'persona',
      subtitle: preset.tagline,
    };

    return {
      token: signSessionToken(payload),
      account,
      workspace,
    };
  }

  const displayName = normalizeDisplayName(input.displayName, '');
  if (!displayName) {
    throw new AuthError('Enter a profile name to create a quick workspace.', 400);
  }
  const stage = normalizeStage(input.stage, 'college');
  const chosenRole = normalizeOptionalRole(input.targetRole);
  const slugHash = createHash('sha256')
    .update(`${displayName.toLowerCase()}::${stage}::${chosenRole ?? 'undecided'}`)
    .digest('hex')
    .slice(0, 26);
  const workspaceId = `custom_${slugHash}`;
  const uid = `per_${slugHash.slice(0, 16)}`;

  let workspace: WorkspaceState;
  if (hasWorkspaceState(workspaceId)) {
    workspace = loadWorkspaceState(workspaceId);
  } else {
    workspace = buildSeededWorkspace({
      stage,
      targetRole: chosenRole,
      pathChosen: Boolean(chosenRole),
    });
    saveWorkspaceState(workspaceId, workspace);
  }

  const payload: SessionTokenPayload = {
    uid,
    displayName,
    stage,
    provider: 'persona',
    workspaceId,
    subtitle: 'Quick Learner Profile',
  };

  const account: AuthAccount = {
    uid,
    displayName,
    stage,
    targetRole: chosenRole,
    provider: 'persona',
    subtitle: 'Quick Learner Profile',
  };

  return {
    token: signSessionToken(payload),
    account,
    workspace,
  };
}
