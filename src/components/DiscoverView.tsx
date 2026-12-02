"use client";

import React from "react";
import { ArrowRight, Clock, Compass, Sparkles, Wallet } from "lucide-react";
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
    ? "Matches your interest in finding patterns in numbers — you'll diagnose a real 5-step registration funnel."
    : "Tests whether you enjoy investigating user drop-offs with concrete numbers before jumping to solutions.";

  const uxReason = discovery.interests.includes("Visual design & clarity")
    ? "Matches your interest in visual clarity — you'll audit a broken registration screen and weigh design tradeoffs."
    : "Tests whether you enjoy spotting interface friction and proposing simpler student flows.";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              <Compass className="h-3.5 w-3.5" />
              Step 1 · Discover
            </span>
            <h2 className="mt-2 text-xl font-semibold text-slate-900">
              Tell FORK about your constraints, not a fixed career choice
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              We won’t declare your “ideal career.” Instead, you’ll get two
              6–8 minute experiments around one shared campus problem:{" "}
              <span className="font-medium text-slate-800">
                “{SHARED_SCENARIO}”
              </span>
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Your First Name
            </label>
            <input
              type="text"
              value={discovery.name}
              onChange={(e) => updateDiscovery({ name: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              placeholder="e.g. Maya"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Prior Experience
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
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="none">Complete beginner (just exploring)</option>
              <option value="some-classes">
                Taken a few intro classes / spreadsheets
              </option>
              <option value="built-projects">
                Built small class or club projects
              </option>
            </select>
          </div>

          <div>
            <label className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                Weekly Study Time
              </span>
              <span className="font-mono text-sm font-semibold text-blue-600">
                {discovery.weeklyHours} hrs/week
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
              className="mt-3 w-full accent-blue-600"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-400">
              <span>2h (exam week)</span>
              <span>6h (typical)</span>
              <span>15h (break)</span>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Wallet className="h-3.5 w-3.5 text-blue-600" />
              Learning Budget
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
                  className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                    discovery.budget === b.id
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            What sounds interesting right now?
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => {
              const selected = discovery.interests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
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
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-blue-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Two Career Experiments to Try Next
          </h3>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {(["data-analyst", "ux-designer"] as RoleId[]).map((roleId) => {
            const role = ROLES[roleId];
            const reason =
              roleId === "data-analyst" ? analystReason : uxReason;
            return (
              <div
                key={roleId}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                      {role.title}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {role.experimentDuration}
                    </span>
                  </div>
                  <h4 className="mt-1.5 text-base font-semibold text-slate-900">
                    {role.experimentTitle}
                  </h4>
                  <p className="mt-2 text-sm text-slate-600">{reason}</p>
                </div>

                <button
                  onClick={() => startExperiment(roleId)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  {roleId === "data-analyst"
                    ? "Try your first career experiment"
                    : "Try the UX Designer experiment"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
