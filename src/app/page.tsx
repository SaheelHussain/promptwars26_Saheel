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
  { id: "showcase", label: "Evidence", icon: Award },
  { id: "opportunities", label: "Opportunities", icon: Briefcase },
];

export default function HomePage() {
  const { activeTab, setActiveTab, loadDemoState, resetAll, submissions } =
    useFork();

  const completedCount = Object.keys(submissions).length;

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B8FF3B] text-zinc-950">
              <GitFork className="h-5 w-5 stroke-[2.25]" />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-base font-bold tracking-tight text-white">
                FORK
              </span>
              <span className="hidden rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-zinc-400 sm:inline-block">
                Career OS
              </span>
            </div>
          </div>

          {/* Center Nav Pills */}
          <nav
            className="hidden items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900/70 p-1 md:flex"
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-[#B8FF3B] text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                  {item.id === "experiment" && completedCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                        active
                          ? "bg-zinc-950/15 text-zinc-950"
                          : "bg-zinc-800 text-[#B8FF3B]"
                      }`}
                    >
                      {completedCount}/2
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDemoState}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-[#B8FF3B] transition hover:border-[#B8FF3B]/50 hover:bg-zinc-800"
              title="Load sample Data Analyst progress to test pivoting"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Demo Data
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
              title="Reset local progress"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="border-t border-zinc-900 px-4 py-2 md:hidden">
          <nav className="flex gap-1 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-[#B8FF3B] text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === "map" && <CareerMapDashboard />}
        {activeTab === "discover" && <DiscoverView />}
        {activeTab === "experiment" && <ExperimentView />}
        {activeTab === "showcase" && <ShowcaseView />}
        {activeTab === "opportunities" && <OpportunitiesView />}
      </main>
    </div>
  );
}
