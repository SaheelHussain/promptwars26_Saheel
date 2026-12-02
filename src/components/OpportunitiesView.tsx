"use client";

import React from "react";
import { Briefcase, CheckCircle2, CircleDashed, Clock, ExternalLink } from "lucide-react";
import { OPPORTUNITIES, ROLES } from "@/data/catalogue";
import { getSkillName } from "@/lib/planner";
import { useFork } from "@/lib/store";

export function OpportunitiesView() {
  const { activeRole, evidenceBySkill, discovery, setActiveTab } = useFork();

  const sorted = [...OPPORTUNITIES].sort((a, b) =>
    a.role === activeRole ? -1 : b.role === activeRole ? 1 : 0
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              <Briefcase className="h-3.5 w-3.5" />
              Step 6 · Opportunities
            </span>
            <h2 className="mt-2 text-xl font-semibold text-slate-900">
              Curated Opportunities Matched to Your Evidence
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Requirements are compared directly against your demonstrated
              skills — showing what you already proved and what gaps remain.
            </p>
          </div>
          <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
            Demo Data · Curated sample listings
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sorted.map((opp) => {
          const matched = opp.requiredSkillIds.filter((sid) => {
            const ev = evidenceBySkill[sid];
            return ev && (ev.level === "assessed" || ev.level === "practised");
          });
          const gaps = opp.requiredSkillIds.filter(
            (sid) => !matched.includes(sid)
          );
          const fitsTime = opp.estimatedHoursPerWeek <= discovery.weeklyHours;

          return (
            <div
              key={opp.id}
              className={`flex flex-col justify-between rounded-xl border bg-white p-5 ${
                opp.role === activeRole
                  ? "border-blue-200"
                  : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    {ROLES[opp.role].title} · {opp.type}
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {matched.length}/{opp.requiredSkillIds.length} matched
                  </span>
                </div>

                <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                  {opp.title}
                </h3>
                <p className="text-xs font-medium text-slate-500">
                  {opp.organization}
                </p>
                <p className="mt-2 text-sm text-slate-600">{opp.summary}</p>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">
                      Matched by your evidence:
                    </span>
                    {matched.length > 0 ? (
                      <ul className="mt-1 space-y-1">
                        {matched.map((sid) => (
                          <li
                            key={sid}
                            className="flex items-center gap-1.5 text-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            {getSkillName(sid)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-slate-400">
                        None yet — try the {ROLES[opp.role].title} experiment.
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700">
                      Remaining gaps:
                    </span>
                    {gaps.length > 0 ? (
                      <ul className="mt-1 space-y-1">
                        {gaps.map((sid) => (
                          <li
                            key={sid}
                            className="flex items-center gap-1.5 text-slate-600"
                          >
                            <CircleDashed className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            {getSkillName(sid)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-emerald-700">
                        All listed requirements evidenced!
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {opp.estimatedHoursPerWeek}h/wk{" "}
                  {!fitsTime && (
                    <span className="text-amber-700">
                      (above your {discovery.weeklyHours}h/wk)
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-3">
                  <span>Checked {opp.lastChecked}</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("map")}
                    className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                  >
                    Plan gaps
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
