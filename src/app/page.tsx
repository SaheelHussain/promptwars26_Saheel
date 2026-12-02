"use client";

import React from "react";
import {
  Award,
  Briefcase,
  Compass,
  FlaskConical,
  GitFork,
  Map,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { CareerMapDashboard } from "@/components/CareerMapDashboard";
import { DiscoverView } from "@/components/DiscoverView";
import { ExperimentView } from "@/components/ExperimentView";
import { OpportunitiesView } from "@/components/OpportunitiesView";
import { ShowcaseView } from "@/components/ShowcaseView";
import { AppTab, useFork } from "@/lib/store";

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "map", label: "Career Map", icon: Map },
  { id: "discover", label: "Discover", icon: Compass },
  { id: "experiment", label: "Test Drives", icon: FlaskConical },
  { id: "showcase", label: "Evidence Profile", icon: Award },
  { id: "opportunities", label: "Opportunities", icon: Briefcase },
];

export default function HomePage() {
  const { activeTab, setActiveTab, loadDemoState, resetAll, submissions } =
    useFork();

  const completedCount = Object.keys(submissions).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <GitFork className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  FORK
                </h1>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  Career OS
                </span>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block">
                Try the work. Discover your strengths. Build a career plan that
                adapts to your life.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDemoState}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
              title="Populate a realistic student profile with completed Data Analyst evidence to test pivoting"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Demo State
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              title="Reset local progress"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav
            className="-mb-px flex gap-1 overflow-x-auto"
            aria-label="Primary journey navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition ${
                    active
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                  {item.id === "experiment" && completedCount > 0 && (
                    <span className="rounded-full bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] text-blue-700">
                      {completedCount}/2
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === "map" && <CareerMapDashboard />}
        {activeTab === "discover" && <DiscoverView />}
        {activeTab === "experiment" && <ExperimentView />}
        {activeTab === "showcase" && <ShowcaseView />}
        {activeTab === "opportunities" && <OpportunitiesView />}
      </main>
    </div>
  );
}
