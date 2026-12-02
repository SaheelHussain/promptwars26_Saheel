"use client";

import React from "react";
import { ArrowRight, Clock, Compass, Wallet } from "lucide-react";
import { ROLES, SHARED_SCENARIO } from "@/data/catalogue";
import { useFork } from "@/lib/store";
import { RoleId } from "@/lib/types";

const INTEREST_OPTIONS = [
  "Understanding user behaviour",
  "Finding patterns in numbers",
  "Visual design & clarity",
  "Solving campus problems",
  "Explaining decisions to teams",
];

export function DiscoverView() {
  const {
    discovery,
    updateDiscovery,
    setActiveTab,
    setExperimentRole,
    setActiveRole,
  } = useFork();

  const toggleInterest = (interest: string) => {
    const exists = discovery.interests.includes(interest);
    const next = exists
      ? discovery.interests.filter((i) => i !== interest)
      : [...discovery.interests, interest];
    updateDiscovery({ interests: next, completed: true });
  };

  const startExperiment = (roleId: RoleId) => {
    updateDiscovery({ completed: true });
    setActiveRole(roleId);
    setExperimentRole(roleId);
    setActiveTab("experiment");
  };

  const analystReason = discovery.interests.includes(
    "Finding patterns in numbers"
  )
    ? "Matches your interest in numbers — diagnose a real 5-step registration funnel."
    : "Test whether you enjoy investigating user drop-offs with data.";

  const uxReason = discovery.interests.includes("Visual design & clarity")
    ? "Matches your interest in visual clarity — audit a broken registration screen."
    : "Test whether you enjoy spotting UI friction and weighing design tradeoffs.";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8FF3B]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8FF3B]">
          <Compass className="h-3.5 w-3.5" />
          Step 1 · Discover
        </span>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
          Set your constraints, not a permanent career
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Both experiments share one campus problem:{" "}
          <span className="text-zinc-200">“{SHARED_SCENARIO}”</span>
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              First Name
            </label>
            <input
              type="text"
              value={discovery.name}
              onChange={(e) => updateDiscovery({ name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#B8FF3B] focus:outline-none"
              placeholder="e.g. Maya"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Experience
            </label>
            <select
              value={discovery.experienceLevel}
              onChange={(e) =>
                updateDiscovery({
                  experienceLevel: e.target.value as
                    | "none"
                    | "some-classes"
                    | "built-projects",
                })
              }
              className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#B8FF3B] focus:outline-none"
            >
              <option value="none">Complete beginner</option>
              <option value="some-classes">Taken intro classes</option>
              <option value="built-projects">Built small projects</option>
            </select>
          </div>

          <div>
            <label className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#B8FF3B]" />
                Weekly Time
              </span>
              <span className="text-sm font-bold text-[#B8FF3B]">
                {discovery.weeklyHours}h/wk
              </span>
            </label>
            <input
              type="range"
              min={2}
              max={15}
              step={1}
              value={discovery.weeklyHours}
              onChange={(e) =>
                updateDiscovery({ weeklyHours: Number(e.target.value) })
              }
              className="mt-3 w-full accent-[#B8FF3B]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              <Wallet className="h-3.5 w-3.5 text-[#B8FF3B]" />
              Budget
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {[
                { id: "free-only", label: "Free only" },
                { id: "under-50", label: "Under $50" },
                { id: "flexible", label: "Flexible" },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    updateDiscovery({
                      budget: b.id as "free-only" | "under-50" | "flexible",
                    })
                  }
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    discovery.budget === b.id
                      ? "border-[#B8FF3B] bg-[#B8FF3B]/10 text-[#B8FF3B]"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Interests
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => {
              const selected = discovery.interests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    selected
                      ? "border-[#B8FF3B] bg-[#B8FF3B] text-zinc-950 font-semibold"
                      : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Two suggested career experiments */}
      <div className="grid gap-4 md:grid-cols-2">
        {(["data-analyst", "ux-designer"] as RoleId[]).map((roleId) => {
          const role = ROLES[roleId];
          const reason = roleId === "data-analyst" ? analystReason : uxReason;
          return (
            <div
              key={roleId}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#111114] p-6 transition hover:border-[#B8FF3B]/40"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B8FF3B]">
                    {role.title}
                  </span>
                  <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] text-zinc-400">
                    {role.experimentDuration}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-white">
                  {role.experimentTitle}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">{reason}</p>
              </div>

              <button
                onClick={() => startExperiment(roleId)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B8FF3B] px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-[#c8ff63]"
              >
                {roleId === "data-analyst"
                  ? "Try your first career experiment"
                  : "Try UX Designer experiment"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
