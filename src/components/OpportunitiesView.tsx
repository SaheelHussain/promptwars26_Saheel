"use client";

import React from "react";
import {
  Briefcase,
  CheckCircle2,
  CircleDashed,
  Clock,
  ExternalLink,
} from "lucide-react";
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#111114] p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8FF3B]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8FF3B]">
            <Briefcase className="h-3.5 w-3.5" />
            Opportunities
          </span>
          <h2 className="mt-2 text-2xl font-bold text-white">
            Matched to Your Evidence
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            See what you’ve already proved and what gaps remain.
          </p>
        </div>
        <span className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-400">
          Demo Data
        </span>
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
              className={`flex flex-col justify-between rounded-2xl border bg-[#111114] p-6 ${
                opp.role === activeRole
                  ? "border-[#B8FF3B]/40"
                  : "border-zinc-800"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8FF3B]">
                    {ROLES[opp.role].title} · {opp.type}
                  </span>
                  <span className="font-mono text-xs font-bold text-white">
                    {matched.length}/{opp.requiredSkillIds.length} matched
                  </span>
                </div>

                <h3 className="mt-2 text-base font-bold text-white">
                  {opp.title}
                </h3>
                <p className="text-xs text-zinc-500">{opp.organization}</p>
                <p className="mt-2 text-sm text-zinc-400">{opp.summary}</p>

                <div className="mt-4 space-y-2.5 border-t border-zinc-800/80 pt-3 text-xs">
                  <div>
                    <span className="font-semibold text-zinc-300">
                      Matched:
                    </span>
                    {matched.length > 0 ? (
                      <ul className="mt-1 space-y-1">
                        {matched.map((sid) => (
                          <li
                            key={sid}
                            className="flex items-center gap-1.5 text-[#B8FF3B]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            {getSkillName(sid)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-zinc-500">None yet</p>
                    )}
                  </div>

                  <div>
                    <span className="font-semibold text-zinc-300">Gaps:</span>
                    {gaps.length > 0 ? (
                      <ul className="mt-1 space-y-1">
                        {gaps.map((sid) => (
                          <li
                            key={sid}
                            className="flex items-center gap-1.5 text-zinc-400"
                          >
                            <CircleDashed className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                            {getSkillName(sid)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[#B8FF3B]">All matched</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-zinc-800/80 pt-3 font-mono text-[11px] text-zinc-500">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {opp.estimatedHoursPerWeek}h/wk
                  {!fitsTime && (
                    <span className="text-zinc-400">
                      (&gt;{discovery.weeklyHours}h)
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-3">
                  <span>Checked {opp.lastChecked}</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("map")}
                    className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[#B8FF3B] hover:underline"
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
