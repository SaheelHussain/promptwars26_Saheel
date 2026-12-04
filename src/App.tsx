/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AlertCircle, ArrowLeftRight, Bot, Cloud, LogIn, LogOut, UserCheck } from 'lucide-react';
import { TopNav, type AppView } from './components/TopNav';
import { ApiRequestError, apiRequest } from './lib/apiRequest';
import {
  clearAgentChatHistory,
  getAgentChatStorageKey,
  loadAgentChatHistory,
  saveAgentChatHistory,
  type AgentChatMessage,
} from './lib/agentChatHistory';
import { CAREER_STAGES, ROLES } from './lib/catalog';
import {
  auth,
  loadOrCreateUserWorkspace,
  saveWorkspaceToFirestore,
  signOutGoogle,
} from './lib/firebase';
import type {
  AgentConversationMessage,
  AgentProposedAction,
  AgentResponse,
  AnalystSubmissionInput,
  AuthAccount,
  AuthSessionResponse,
  CareerStage,
  DiscoverProfile,
  PmSubmissionInput,
  ReflectionInput,
  RoleId,
  SelectionPrepCritique,
  SelectionPrepQuestion,
  SweSubmissionInput,
  UxSubmissionInput,
  WorkspaceState,
} from './lib/types';

const LoginView = lazy(() =>
  import('./components/LoginView').then((module) => ({ default: module.LoginView }))
);
const DiscoverView = lazy(() =>
  import('./components/DiscoverView').then((module) => ({ default: module.DiscoverView }))
);
const ExperimentsView = lazy(() =>
  import('./components/ExperimentsView').then((module) => ({ default: module.ExperimentsView }))
);
const CareerMapView = lazy(() =>
  import('./components/CareerMapView').then((module) => ({ default: module.CareerMapView }))
);
const EvidenceProfileView = lazy(() =>
  import('./components/EvidenceProfileView').then((module) => ({ default: module.EvidenceProfileView }))
);
const OpportunitiesView = lazy(() =>
  import('./components/OpportunitiesView').then((module) => ({ default: module.OpportunitiesView }))
);
const CareerAgentDrawer = lazy(() =>
  import('./components/CareerAgentDrawer').then((module) => ({
    default: module.CareerAgentDrawer,
  }))
);

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class WorkspaceErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred in your workspace.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0B] text-white flex items-center justify-center p-6">
          <div
            role="alert"
            className="max-w-lg w-full bg-[#141414] border border-red-400/40 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-start gap-3 text-red-300">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h1 className="text-base font-bold text-white">Workspace error</h1>
                <p className="text-xs text-red-200 leading-relaxed break-words">
                  {this.state.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full cursor-pointer"
            >
              Reload workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function getInitialView(): AppView {
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  if (
    viewParam === 'login' ||
    viewParam === 'discover' ||
    viewParam === 'experiments' ||
    viewParam === 'career_map' ||
    viewParam === 'evidence' ||
    viewParam === 'opportunities'
  ) {
    return viewParam;
  }
  if (params.get('autostart') === '1') {
    return 'career_map';
  }
  return 'login';
}

export default function App() {
  const [state, setState] = useState<WorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<AppView>(getInitialView);
  const [activeExperimentRole, setActiveExperimentRole] = useState<RoleId>('data_analyst');
  const [agentOpen, setAgentOpen] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [localAccount, setLocalAccount] = useState<AuthAccount | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [agentHistory, setAgentHistory] = useState<AgentChatMessage[]>([]);
  const [loadedAgentHistoryKey, setLoadedAgentHistoryKey] = useState<string | null>(null);

  const agentHistoryKey = getAgentChatStorageKey(
    firebaseUser
      ? { uid: firebaseUser.uid, provider: 'google' }
      : localAccount
        ? { uid: localAccount.uid, provider: localAccount.provider }
        : null
  );

  const guestStatePromiseRef = useRef<Promise<WorkspaceState> | null>(null);
  const stateRef = useRef<WorkspaceState | null>(null);
  const activeViewRef = useRef<AppView>(activeView);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    activeViewRef.current = activeView;
  }, [activeView]);

  useEffect(() => {
    setAgentOpen(false);
    try {
      setAgentHistory(loadAgentChatHistory(window.localStorage, agentHistoryKey));
    } catch (err) {
      console.error('[Career Agent] Failed to load saved chat history.', err);
      setAgentHistory([]);
      setSyncError('Unable to load saved Career Agent chat history in this browser.');
    }
    setLoadedAgentHistoryKey(agentHistoryKey);
  }, [agentHistoryKey]);

  useEffect(() => {
    if (loadedAgentHistoryKey !== agentHistoryKey) return;
    try {
      saveAgentChatHistory(window.localStorage, agentHistoryKey, agentHistory);
    } catch (err) {
      console.error('[Career Agent] Failed to save chat history.', err);
      setSyncError('Unable to save Career Agent chat history in this browser.');
    }
  }, [agentHistory, agentHistoryKey, loadedAgentHistoryKey]);

  const postWithState = useCallback(
    <T,>(url: string, body?: Record<string, unknown>): Promise<T> => {
      const payload =
        stateRef.current !== null
          ? { ...(body ?? {}), _workspaceState: stateRef.current }
          : body ?? {};
      return apiRequest<T>(url, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    []
  );

  const fetchInitialWorkspace = useCallback(() => {
    if (!guestStatePromiseRef.current) {
      guestStatePromiseRef.current = apiRequest<WorkspaceState>('/api/state');
    }
    return guestStatePromiseRef.current;
  }, []);

  const navigateTo = useCallback((view: AppView) => {
    setActiveView(view);
    const url = new URL(window.location.href);
    url.searchParams.set('view', view);
    window.history.pushState({}, '', url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadWorkspace = async () => {
      let restoredAccount: AuthAccount | null = null;
      try {
        const session = await apiRequest<{ account: AuthAccount }>('/api/auth/session');
        restoredAccount = session.account;
      } catch (err) {
        if (!(err instanceof ApiRequestError && err.status === 401)) {
          throw err;
        }
      }

      const data = await fetchInitialWorkspace();
      if (!mounted) return;

      setState((prev) => prev ?? data);
      setActiveExperimentRole(data.targetRole);
      if (restoredAccount) {
        setLocalAccount(restoredAccount);
        const explicitView = new URLSearchParams(window.location.search).get('view');
        if (activeViewRef.current === 'login' && explicitView !== 'login') {
          navigateTo('discover');
        }
      }
    };

    loadWorkspace()
      .catch((err) => {
        if (mounted) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load workspace.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [fetchInitialWorkspace, navigateTo]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);
      setSyncError(null);

      if (!user) {
        return;
      }

      setLocalAccount(null);
      setSyncingCloud(true);
      try {
        await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
        guestStatePromiseRef.current = null;
        const guestFallback = await fetchInitialWorkspace();
        const syncedState = await loadOrCreateUserWorkspace(user, guestFallback);
        const hydrated = await apiRequest<WorkspaceState>('/api/workspace/hydrate', {
          method: 'POST',
          body: JSON.stringify(syncedState),
        });
        if (active) {
          setState(hydrated);
          setActiveExperimentRole(hydrated.targetRole);
          const explicitView = new URLSearchParams(window.location.search).get('view');
          if (activeViewRef.current === 'login' && explicitView !== 'login') {
            navigateTo('discover');
          }
        }
      } catch (err) {
        if (active) {
          setSyncError(
            err instanceof Error ? err.message : 'Unable to sync workspace with cloud account.'
          );
        }
      } finally {
        if (active) {
          setSyncingCloud(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [fetchInitialWorkspace, navigateTo]);

  useEffect(() => {
    const handlePopState = () => setActiveView(getInitialView());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const commitState = async (updated: WorkspaceState) => {
    setState(updated);
    if (auth.currentUser) {
      setSyncError(null);
      try {
        await saveWorkspaceToFirestore(auth.currentUser.uid, updated);
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? `Saved locally, but cloud sync failed: ${err.message}`
            : 'Saved locally, but cloud sync failed.'
        );
      }
    }
  };

  const handleSaveDiscover = async (
    nextProfile: Partial<DiscoverProfile> & { targetRole?: RoleId | 'undecided' }
  ) => {
    const updated = await postWithState<WorkspaceState>(
      '/api/discover',
      nextProfile as Record<string, unknown>
    );
    await commitState(updated);
  };

  const handleStartExperiment = (roleId: RoleId) => {
    setActiveExperimentRole(roleId);
    navigateTo('experiments');
  };

  const handleExploreExperiments = () => {
    if (state?.profile.pathChosen) {
      setActiveExperimentRole(state.targetRole);
    }
    navigateTo('experiments');
  };

  const handleSubmitAnalyst = async (input: AnalystSubmissionInput) => {
    const updated = await postWithState<WorkspaceState>(
      '/api/experiments/analyst/submit',
      input as unknown as Record<string, unknown>
    );
    await commitState(updated);
  };

  const handleSubmitUx = async (input: UxSubmissionInput) => {
    const updated = await postWithState<WorkspaceState>(
      '/api/experiments/ux/submit',
      input as unknown as Record<string, unknown>
    );
    await commitState(updated);
  };

  const handleSubmitSwe = async (input: SweSubmissionInput) => {
    const updated = await postWithState<WorkspaceState>(
      '/api/experiments/swe/submit',
      input as unknown as Record<string, unknown>
    );
    await commitState(updated);
  };

  const handleSubmitPm = async (input: PmSubmissionInput) => {
    const updated = await postWithState<WorkspaceState>(
      '/api/experiments/pm/submit',
      input as unknown as Record<string, unknown>
    );
    await commitState(updated);
  };

  const handleSubmitReflection = async (roleId: RoleId, input: ReflectionInput) => {
    const updated = await postWithState<WorkspaceState>(
      `/api/experiments/${roleId}/reflect`,
      input as unknown as Record<string, unknown>
    );
    await commitState(updated);
  };

  const handleChangeConstraints = async (params: {
    targetRole?: RoleId | 'undecided';
    pathChosen?: boolean;
    weeklyHours?: number;
    scopeMode?: 'full' | 'focused';
    stage?: CareerStage;
  }) => {
    const updated = await postWithState<WorkspaceState>(
      '/api/plan/constraints',
      params as Record<string, unknown>
    );
    await commitState(updated);
  };

  const handleSelectPath = async (roleId: RoleId | 'undecided') => {
    if (roleId === 'undecided') {
      await handleChangeConstraints({ pathChosen: false });
      return;
    }
    await handleChangeConstraints({ targetRole: roleId, pathChosen: true });
    setActiveExperimentRole(roleId);
  };

  const handleChooseDirectionAndViewMap = async (roleId: RoleId) => {
    if (state && (!state.profile.pathChosen || state.targetRole !== roleId)) {
      await handleChangeConstraints({ targetRole: roleId, pathChosen: true });
    }
    navigateTo('career_map');
  };

  const handleToggleActivity = async (activityId: string, selectedOptionIndex?: number) => {
    const updated = await postWithState<WorkspaceState>('/api/plan/toggle-activity', {
      activityId,
      selectedOptionIndex,
    });
    await commitState(updated);
  };

  const handleSubmitShowcase = async (params: {
    activityId: string;
    artifactUrl?: string;
    summary: string;
  }) => {
    const updated = await postWithState<WorkspaceState>(
      '/api/showcase/submit',
      params as Record<string, unknown>
    );
    await commitState(updated);
  };

  const handleGenerateIdentity = async () => {
    const updated = await postWithState<WorkspaceState>('/api/identity/narrative');
    await commitState(updated);
  };

  const handleSelfReportSkill = async (skillId: string, note: string) => {
    const updated = await postWithState<WorkspaceState>('/api/skills/self-report', {
      skillId,
      note,
    });
    await commitState(updated);
  };

  const handleResetDemo = async () => {
    const updated = await apiRequest<WorkspaceState>('/api/reset', {
      method: 'POST',
    });
    await commitState(updated);
    setActiveExperimentRole('data_analyst');
  };

  const handleGenerateSelectionQuestion = async (
    opportunityId: string
  ): Promise<SelectionPrepQuestion> => {
    return postWithState<SelectionPrepQuestion>('/api/selection/question', {
      opportunityId,
    });
  };

  const handleCritiqueSelectionAnswer = async (params: {
    opportunityId: string;
    question: string;
    answer: string;
  }): Promise<SelectionPrepCritique> => {
    return postWithState<SelectionPrepCritique>(
      '/api/selection/critique',
      params as Record<string, unknown>
    );
  };

  const handleAskAgent = async (
    message: string,
    conversationHistory: AgentConversationMessage[]
  ): Promise<AgentResponse> => {
    return postWithState<AgentResponse>('/api/agent/assist', {
      message,
      conversationHistory,
    });
  };

  const handleApplyAgentAction = async (action: AgentProposedAction) => {
    if (action.type === 'update_constraints') {
      await handleChangeConstraints({
        targetRole: action.targetRole,
        weeklyHours: action.weeklyHours,
        scopeMode: action.scopeMode,
        stage: action.stage,
      });
      navigateTo(action.view ?? 'career_map');
      return;
    }

    if (action.type === 'start_experiment') {
      handleStartExperiment(action.targetRole ?? state?.targetRole ?? 'data_analyst');
      return;
    }

    if (action.type === 'navigate' && action.view) {
      navigateTo(action.view);
    }
  };

  const applyServerAuthSession = (session: AuthSessionResponse) => {
    setLocalAccount(session.account);
    setState(session.workspace);
    setActiveExperimentRole(session.workspace.targetRole);
    navigateTo('discover');
  };

  const handleEmailLogin = async (params: { email: string; password: string }) => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      if (auth.currentUser) {
        await signOutGoogle();
      }
      const res = await apiRequest<AuthSessionResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      applyServerAuthSession(res);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailRegister = async (params: {
    displayName: string;
    email: string;
    password: string;
    stage: CareerStage;
    targetRole?: RoleId;
  }) => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      if (auth.currentUser) {
        await signOutGoogle();
      }
      const res = await apiRequest<AuthSessionResponse>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      applyServerAuthSession(res);
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePersonaLogin = async (params: {
    presetId?: string;
    displayName?: string;
    stage?: CareerStage;
    targetRole?: RoleId;
  }) => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      if (auth.currentUser) {
        await signOutGoogle();
      }
      const res = await apiRequest<AuthSessionResponse>('/api/auth/persona', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      applyServerAuthSession(res);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleContinueAsGuest = async () => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
      guestStatePromiseRef.current = null;
      setLocalAccount(null);
      if (auth.currentUser) {
        await signOutGoogle();
      }
      const guestState = await apiRequest<WorkspaceState>('/api/state');
      setState(guestState);
      setActiveExperimentRole(guestState.targetRole);
      navigateTo('discover');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      try {
        clearAgentChatHistory(window.localStorage, agentHistoryKey);
        const guestHistoryKey = getAgentChatStorageKey(null);
        if (guestHistoryKey !== agentHistoryKey) {
          clearAgentChatHistory(window.localStorage, guestHistoryKey);
        }
      } catch (err) {
        console.error('[Career Agent] Failed to clear chat history on sign-out.', err);
        setSyncError('Unable to clear saved Career Agent chat history in this browser.');
      }
      setAgentHistory([]);
      setAgentOpen(false);
      if (auth.currentUser) {
        await signOutGoogle();
      }
      await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
      setLocalAccount(null);
      guestStatePromiseRef.current = null;
      const freshGuest = await apiRequest<WorkspaceState>('/api/state');
      setState(freshGuest);
      setActiveExperimentRole(freshGuest.targetRole);
      navigateTo('login');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setAuthBusy(false);
    }
  };

  const activeAccount: AuthAccount | null = firebaseUser
    ? {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || firebaseUser.email || 'Google Account',
        email: firebaseUser.email ?? undefined,
        stage: state?.stage ?? 'college',
        provider: 'google',
      }
    : localAccount;

  const hasAnyExperiment = Boolean(
    state &&
      (state.experiments.data_analyst ||
        state.experiments.ux_designer ||
        state.experiments.software_engineer ||
        state.experiments.product_manager)
  );

  const stageLabel =
    CAREER_STAGES.find((s) => s.id === state?.stage)?.shortLabel ?? 'College';

  return (
    <WorkspaceErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#0B0B0B] text-white">
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <TopNav
          activeView={activeView}
          onNavigate={navigateTo}
          hasAnyExperiment={hasAnyExperiment}
          onPrimaryAction={() =>
            hasAnyExperiment
              ? navigateTo('career_map')
              : handleExploreExperiments()
          }
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8"
        >
          {!loading && state && activeView !== 'login' && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#141414] border border-white/15 rounded-2xl">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-300">
                <span>
                  Stage: <strong className="text-white font-semibold">{stageLabel}</strong>
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <label className="inline-flex items-center gap-2">
                  <span>Active path:</span>
                  <select
                    aria-label="Select your active career path"
                    value={state.profile.pathChosen ? state.targetRole : 'undecided'}
                    onChange={(e) =>
                      void handleSelectPath(e.target.value as RoleId | 'undecided').catch((err) =>
                        setSyncError(
                          err instanceof Error ? err.message : 'Unable to switch active path.'
                        )
                      )
                    }
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg border bg-[#1F1F1F] focus:outline-none focus:border-[#A0F532] cursor-pointer ${
                      state.profile.pathChosen
                        ? 'text-[#A0F532] border-[#A0F532]/50'
                        : 'text-white border-white/25'
                    }`}
                  >
                    <option value="undecided">Choose your path...</option>
                    {(Object.keys(ROLES) as RoleId[]).map((roleId) => (
                      <option key={roleId} value={roleId}>
                        {ROLES[roleId].title}
                      </option>
                    ))}
                  </select>
                </label>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="tabular-nums">
                  Budget: <strong className="text-white font-semibold">{state.weeklyHours} hrs/wk</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeAccount ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#E9FFCF]">
                      {activeAccount.provider === 'google' ? (
                        <Cloud className="w-3.5 h-3.5 text-[#A0F532]" aria-hidden="true" />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5 text-[#A0F532]" aria-hidden="true" />
                      )}
                      <span className="max-w-[160px] truncate font-medium">
                        {syncingCloud ? 'Syncing...' : activeAccount.displayName}
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => navigateTo('login')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/15 rounded-full whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <ArrowLeftRight className="w-3 h-3 text-[#A0F532]" aria-hidden="true" />
                      <span>Switch account</span>
                    </button>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleSignOut()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/15 rounded-full whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <LogOut className="w-3 h-3" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => navigateTo('login')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-zinc-200 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/15 rounded-full whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#A0F532]" aria-hidden="true" />
                    <span>Sign in / Switch account</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAgentOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] rounded-full whitespace-nowrap cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>AI Career Agent</span>
                </button>
              </div>
            </div>
          )}

          {syncError && activeView !== 'login' && (
            <div
              role="alert"
              className="mb-6 bg-red-950/50 border border-red-400/40 rounded-2xl p-4 flex items-start justify-between gap-3 text-xs text-red-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" aria-hidden="true" />
                <span>{syncError}</span>
              </div>
              <button
                type="button"
                onClick={() => setSyncError(null)}
                className="text-red-300 hover:text-white underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading && (
            <div className="space-y-6" aria-busy="true" aria-label="Loading FORK workspace">
              <div className="h-48 bg-[#141414] border border-white/15 rounded-2xl animate-pulse" />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-72 bg-[#141414] border border-white/15 rounded-2xl animate-pulse" />
                <div className="h-72 bg-[#141414] border border-white/15 rounded-2xl animate-pulse" />
              </div>
            </div>
          )}

          {!loading && loadError && (
            <div
              role="alert"
              className="bg-[#141414] border border-red-400/40 rounded-2xl p-6 flex items-start gap-3 text-red-300"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-2">
                <p className="text-sm font-semibold">Unable to load your workspace</p>
                <p className="text-xs text-red-200">{loadError}</p>
              </div>
            </div>
          )}

          {!loading && state && (
            <Suspense
              fallback={
                <div
                  role="status"
                  aria-live="polite"
                  className="h-48 rounded-2xl border border-white/15 bg-[#141414] animate-pulse"
                >
                  <span className="sr-only">Loading view...</span>
                </div>
              }
            >
              {activeView === 'login' && (
                <LoginView
                  currentAccount={activeAccount}
                  authBusy={authBusy}
                  externalError={syncError}
                  onClearExternalError={() => setSyncError(null)}
                  onEmailLogin={handleEmailLogin}
                  onEmailRegister={handleEmailRegister}
                  onPersonaLogin={handlePersonaLogin}
                  onContinueAsGuest={handleContinueAsGuest}
                  onReturnToWorkspace={() => navigateTo('discover')}
                  onSignOut={handleSignOut}
                />
              )}

              {activeView === 'discover' && (
                <DiscoverView
                  profile={state.profile}
                  targetRole={state.targetRole}
                  experiments={state.experiments}
                  skillEvidence={state.skillEvidence}
                  onSaveDiscover={handleSaveDiscover}
                  onSelectPath={handleSelectPath}
                  onStartExperiment={handleStartExperiment}
                  onExploreExperiments={handleExploreExperiments}
                  onOpenAgent={() => setAgentOpen(true)}
                  hasCompletedAny={hasAnyExperiment}
                />
              )}

              {activeView === 'experiments' && (
                <ExperimentsView
                  stage={state.stage}
                  activeRole={activeExperimentRole}
                  onSelectRole={setActiveExperimentRole}
                  experiments={state.experiments}
                  onSubmitAnalyst={handleSubmitAnalyst}
                  onSubmitUx={handleSubmitUx}
                  onSubmitSwe={handleSubmitSwe}
                  onSubmitPm={handleSubmitPm}
                  onSubmitReflection={handleSubmitReflection}
                  onChooseDirectionAndViewMap={handleChooseDirectionAndViewMap}
                />
              )}

              {activeView === 'career_map' && (
                <CareerMapView
                  state={state}
                  onChangeConstraints={handleChangeConstraints}
                  onToggleActivity={handleToggleActivity}
                  onSubmitShowcase={handleSubmitShowcase}
                  onOpenExperiment={handleStartExperiment}
                  onSelfReportSkill={handleSelfReportSkill}
                  onResetDemo={handleResetDemo}
                />
              )}

              {activeView === 'evidence' && (
                <EvidenceProfileView
                  state={state}
                  onStartExperiment={handleStartExperiment}
                  onSelfReportSkill={handleSelfReportSkill}
                  onGenerateIdentity={handleGenerateIdentity}
                  onOpenCareerMap={() => navigateTo('career_map')}
                />
              )}

              {activeView === 'opportunities' && (
                <OpportunitiesView
                  targetRole={state.targetRole}
                  weeklyHours={state.weeklyHours}
                  skillEvidence={state.skillEvidence}
                  onOpenCareerMapForRole={handleChooseDirectionAndViewMap}
                  onGenerateSelectionQuestion={handleGenerateSelectionQuestion}
                  onCritiqueSelectionAnswer={handleCritiqueSelectionAnswer}
                />
              )}
            </Suspense>
          )}
        </main>

        {agentOpen && (
          <Suspense fallback={null}>
            <CareerAgentDrawer
              open={agentOpen}
              onClose={() => setAgentOpen(false)}
              history={loadedAgentHistoryKey === agentHistoryKey ? agentHistory : []}
              onAppendHistory={(message) =>
                setAgentHistory((current) => [...current, message])
              }
              onAskAgent={handleAskAgent}
              onApplyAction={handleApplyAgentAction}
            />
          </Suspense>
        )}

        <footer className="border-t border-white/10 bg-[#0B0B0B]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-400">
            <span>FORK · Test careers and pivot without losing your evidence</span>
            <span>
              Discover → Try a task → Verify skills → Build &amp; showcase → Connect with opportunities
            </span>
          </div>
        </footer>
      </div>
    </WorkspaceErrorBoundary>
  );
}
