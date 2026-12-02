/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { TopNav, type AppView } from './components/TopNav';
import type {
  AnalystSubmissionInput,
  DiscoverProfile,
  ReflectionInput,
  RoleId,
  UxSubmissionInput,
  WorkspaceState,
} from './lib/types';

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

function getInitialView(): AppView {
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  if (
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
  return 'discover';
}

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export default function App() {
  const [state, setState] = useState<WorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<AppView>(getInitialView);
  const [activeExperimentRole, setActiveExperimentRole] = useState<RoleId>('data_analyst');

  useEffect(() => {
    let mounted = true;
    apiRequest<WorkspaceState>('/api/state')
      .then((data) => {
        if (mounted) {
          setState(data);
          setActiveExperimentRole(data.targetRole);
        }
      })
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
  }, []);

  useEffect(() => {
    const handlePopState = () => setActiveView(getInitialView());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (view: AppView) => {
    setActiveView(view);
    const url = new URL(window.location.href);
    url.searchParams.set('view', view);
    window.history.pushState({}, '', url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDiscover = async (nextProfile: Partial<DiscoverProfile>) => {
    const updated = await apiRequest<WorkspaceState>('/api/discover', {
      method: 'POST',
      body: JSON.stringify(nextProfile),
    });
    setState(updated);
  };

  const handleStartExperiment = (roleId: RoleId) => {
    setActiveExperimentRole(roleId);
    navigateTo('experiments');
  };

  const handleSubmitAnalyst = async (input: AnalystSubmissionInput) => {
    const updated = await apiRequest<WorkspaceState>('/api/experiments/analyst/submit', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setState(updated);
  };

  const handleSubmitUx = async (input: UxSubmissionInput) => {
    const updated = await apiRequest<WorkspaceState>('/api/experiments/ux/submit', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setState(updated);
  };

  const handleSubmitReflection = async (roleId: RoleId, input: ReflectionInput) => {
    const updated = await apiRequest<WorkspaceState>(`/api/experiments/${roleId}/reflect`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setState(updated);
  };

  const handleChangeConstraints = async (params: {
    targetRole?: RoleId;
    weeklyHours?: number;
    scopeMode?: 'full' | 'focused';
  }) => {
    const updated = await apiRequest<WorkspaceState>('/api/plan/constraints', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    setState(updated);
  };

  const handleChooseDirectionAndViewMap = async (roleId: RoleId) => {
    if (state && state.targetRole !== roleId) {
      await handleChangeConstraints({ targetRole: roleId });
    }
    navigateTo('career_map');
  };

  const handleToggleActivity = async (activityId: string) => {
    const updated = await apiRequest<WorkspaceState>('/api/plan/toggle-activity', {
      method: 'POST',
      body: JSON.stringify({ activityId }),
    });
    setState(updated);
  };

  const handleSelfReportSkill = async (skillId: string, note: string) => {
    const updated = await apiRequest<WorkspaceState>('/api/skills/self-report', {
      method: 'POST',
      body: JSON.stringify({ skillId, note }),
    });
    setState(updated);
  };

  const handleResetDemo = async () => {
    const updated = await apiRequest<WorkspaceState>('/api/reset', {
      method: 'POST',
    });
    setState(updated);
    setActiveExperimentRole('data_analyst');
  };

  const hasAnyExperiment = Boolean(
    state && (state.experiments.data_analyst || state.experiments.ux_designer)
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0B] text-white">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <TopNav
        activeView={activeView}
        onNavigate={navigateTo}
        hasAnyExperiment={hasAnyExperiment}
        onPrimaryAction={() =>
          hasAnyExperiment ? navigateTo('career_map') : handleStartExperiment('data_analyst')
        }
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10"
      >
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
            {activeView === 'discover' && (
              <DiscoverView
                profile={state.profile}
                onSaveDiscover={handleSaveDiscover}
                onStartExperiment={handleStartExperiment}
                hasCompletedAny={hasAnyExperiment}
              />
            )}

            {activeView === 'experiments' && (
              <ExperimentsView
                activeRole={activeExperimentRole}
                onSelectRole={setActiveExperimentRole}
                experiments={state.experiments}
                onSubmitAnalyst={handleSubmitAnalyst}
                onSubmitUx={handleSubmitUx}
                onSubmitReflection={handleSubmitReflection}
                onChooseDirectionAndViewMap={handleChooseDirectionAndViewMap}
              />
            )}

            {activeView === 'career_map' && (
              <CareerMapView
                state={state}
                onChangeConstraints={handleChangeConstraints}
                onToggleActivity={handleToggleActivity}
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
              />
            )}

            {activeView === 'opportunities' && (
              <OpportunitiesView
                targetRole={state.targetRole}
                skillEvidence={state.skillEvidence}
                onOpenCareerMapForRole={handleChooseDirectionAndViewMap}
              />
            )}
          </Suspense>
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#0B0B0B]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-400">
          <span>FORK · Test careers and pivot without losing your evidence</span>
          <span>
            Explore → Try a task → Inspect evidence → Choose a path → Adapt the plan → Find an opportunity
          </span>
        </div>
      </footer>
    </div>
  );
}
