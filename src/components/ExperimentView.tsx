"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Heart,
  Layout,
  Loader2,
  Sparkles,
} from "lucide-react";
import {
  ANALYST_DATASET,
  ROLES,
  SHARED_SCENARIO,
  UX_FRICTION_POINTS,
} from "@/data/catalogue";
import { useFork } from "@/lib/store";
import { ExperimentSubmission, RoleId } from "@/lib/types";

export function ExperimentView() {
  const {
    experimentRole,
    setExperimentRole,
    submissions,
    reflections,
    saveSubmission,
    saveReflection,
    setActiveRole,
    setActiveTab,
  } = useFork();

  const [largestDropStep, setLargestDropStep] = useState(
    submissions["data-analyst"]?.answers.largestDropStep ?? ""
  );
  const [overallConversionPct, setOverallConversionPct] = useState(
    submissions["data-analyst"]?.answers.overallConversionPct ?? ""
  );
  const [steeperDeviceAtLogin, setSteeperDeviceAtLogin] = useState(
    submissions["data-analyst"]?.answers.steeperDeviceAtLogin ?? ""
  );
  const [analystExplanation, setAnalystExplanation] = useState(
    submissions["data-analyst"]?.answers.explanation ?? ""
  );

  const [selectedFrictionIds, setSelectedFrictionIds] = useState<string[]>(
    submissions["ux-designer"]?.answers.selectedFrictionIds
      ? submissions["ux-designer"]!.answers.selectedFrictionIds
          .split(",")
          .filter(Boolean)
      : []
  );
  const [uxProposal, setUxProposal] = useState(
    submissions["ux-designer"]?.answers.proposal ?? ""
  );

  const existingReflection = reflections[experimentRole];
  const [enjoyment, setEnjoyment] = useState<1 | 2 | 3 | 4 | 5>(
    existingReflection?.enjoyment ?? 4
  );
  const [enjoyedText, setEnjoyedText] = useState(
    existingReflection?.enjoyedText ?? ""
  );
  const [difficultText, setDifficultText] = useState(
    existingReflection?.difficultText ?? ""
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentSubmission = submissions[experimentRole];
  const currentReflection = reflections[experimentRole];

  const toggleFriction = (id: string) => {
    setSelectedFrictionIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const answers =
        experimentRole === "data-analyst"
          ? {
              largestDropStep,
              overallConversionPct,
              steeperDeviceAtLogin,
              explanation: analystExplanation,
            }
          : {
              selectedFrictionIds: selectedFrictionIds.join(","),
              proposal: uxProposal,
            };

      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleId: experimentRole, answers }),
      });

      if (!res.ok) throw new Error("Could not evaluate submission.");
      const data = (await res.json()) as ExperimentSubmission;
      saveSubmission(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveReflection = () => {
    saveReflection({
      roleId: experimentRole,
      enjoyment,
      enjoyedText,
      difficultText,
      completedAt: new Date().toISOString(),
    });
  };

  const chooseAsDirection = (roleId: RoleId) => {
    setActiveRole(roleId);
    setActiveTab("map");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header + Switcher */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#111114] p-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#B8FF3B]">
            Step 2 · Career Test Drive
          </span>
          <h2 className="mt-1 text-xl font-bold text-white">
            “{SHARED_SCENARIO}”
          </h2>
        </div>

        <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
          {(["data-analyst", "ux-designer"] as RoleId[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setExperimentRole(r)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                experimentRole === r
                  ? "bg-[#B8FF3B] text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {r === "data-analyst" ? (
                <BarChart3 className="h-3.5 w-3.5" />
              ) : (
                <Layout className="h-3.5 w-3.5" />
              )}
              {ROLES[r].title}
              {submissions[r] && <CheckCircle2 className="h-3 w-3" />}
            </button>
          ))}
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-zinc-800 bg-[#111114] p-6"
      >
        {experimentRole === "data-analyst" ? (
          <>
            <div>
              <h3 className="text-base font-bold text-white">
                1. Registration Funnel Dataset (3,000 students)
              </h3>

              <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-950 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    <tr>
                      <th className="px-4 py-3">Step</th>
                      <th className="px-4 py-3 text-right">Desktop</th>
                      <th className="px-4 py-3 text-right">Mobile</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Avg Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80 font-mono text-xs">
                    {ANALYST_DATASET.map((row) => (
                      <tr key={row.step} className="hover:bg-zinc-900/50">
                        <td className="px-4 py-2.5 font-sans font-medium text-zinc-200">
                          {row.step}
                        </td>
                        <td className="px-4 py-2.5 text-right text-zinc-400">
                          {row.desktopUsers.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right text-zinc-400">
                          {row.mobileUsers.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-white">
                          {row.totalUsers.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right text-zinc-500">
                          {row.avgTimeSec}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300">
                  Largest drop-off step?
                </label>
                <select
                  required
                  value={largestDropStep}
                  onChange={(e) => setLargestDropStep(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-[#B8FF3B] focus:outline-none"
                >
                  <option value="">Select step...</option>
                  {ANALYST_DATASET.slice(1).map((r) => (
                    <option key={r.step} value={r.step}>
                      {r.step}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300">
                  Overall conversion (%)?
                </label>
                <input
                  required
                  type="text"
                  value={overallConversionPct}
                  onChange={(e) => setOverallConversionPct(e.target.value)}
                  placeholder="e.g. 18%"
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-sm text-white focus:border-[#B8FF3B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300">
                  Steeper drop at Step 3?
                </label>
                <select
                  required
                  value={steeperDeviceAtLogin}
                  onChange={(e) => setSteeperDeviceAtLogin(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-[#B8FF3B] focus:outline-none"
                >
                  <option value="">Select device...</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Mobile">Mobile</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-white">
                2. Explain what the data shows — and what it does NOT prove
              </label>
              <textarea
                required
                rows={4}
                value={analystExplanation}
                onChange={(e) => setAnalystExplanation(e.target.value)}
                placeholder="Where do students drop off most, what does this NOT prove, and what follow-up check would you run?"
                className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#B8FF3B] focus:outline-none"
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <h3 className="text-base font-bold text-white">
                1. Inspect the Registration Screen
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Select the top 2 highest-impact friction points below.
              </p>

              <div className="mt-4 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 p-4">
                <div className="mx-auto max-w-md rounded-xl border border-zinc-800 bg-[#111114] p-4">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <span className="font-mono text-xs font-bold text-white">
                      CAMPUS TECH NIGHT 2026
                    </span>
                    <span className="text-[11px] text-[#B8FF3B] underline">
                      Show date, venue & fee ▾
                    </span>
                  </div>

                  <div className="mt-3 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200">
                    ⚠ Error: Invalid input. Please check your entries.
                  </div>

                  <p className="mt-3 text-xs font-semibold text-zinc-200">
                    Step 1 of 3: Mandatory Campus Account (12 fields required)
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px] text-zinc-500">
                    <div className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1">
                      Full Legal Name*
                    </div>
                    <div className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1">
                      Student ID#*
                    </div>
                    <div className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1">
                      Password (14+ chars)*
                    </div>
                    <div className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1">
                      Security Question*
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300"
                    >
                      Reset Form
                    </button>
                    <button
                      type="button"
                      className="rounded-lg bg-[#B8FF3B] px-3 py-1.5 text-xs font-bold text-zinc-950"
                    >
                      Continue →
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-white">
                2. Top 2 friction points ({selectedFrictionIds.length}/2)
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {UX_FRICTION_POINTS.map((pt) => {
                  const selected = selectedFrictionIds.includes(pt.id);
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => toggleFriction(pt.id)}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                        selected
                          ? "border-[#B8FF3B] bg-[#B8FF3B]/10 text-white"
                          : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        readOnly
                        className="mt-0.5 accent-[#B8FF3B]"
                      />
                      <span>{pt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-white">
                3. Propose fixes & name one tradeoff
              </label>
              <textarea
                required
                rows={4}
                value={uxProposal}
                onChange={(e) => setUxProposal(e.target.value)}
                placeholder="Explain why you prioritized these two issues, what you'd change, and one tradeoff or risk..."
                className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#B8FF3B] focus:outline-none"
              />
            </div>
          </>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-xs text-zinc-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#B8FF3B]" />
            {error}
          </div>
        )}

        <div className="flex items-center justify-end border-t border-zinc-800 pt-4">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B8FF3B] px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-[#c8ff63] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {currentSubmission ? "Update Submission" : "Submit Experiment"}
          </button>
        </div>
      </form>

      {/* Feedback + Reflect */}
      {currentSubmission && (
        <div className="space-y-6 animate-plan-change">
          <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#B8FF3B]" />
                <h3 className="text-base font-bold text-white">
                  Rubric Feedback
                </h3>
              </div>
              <span className="font-mono text-xs text-zinc-400">
                {currentSubmission.evaluatedBy === "gemini"
                  ? "Gemini Structured Rubric"
                  : "Deterministic + Rubric Engine"}
              </span>
            </div>

            {currentSubmission.deterministicScore && (
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {currentSubmission.deterministicScore.details.map((d) => (
                  <div
                    key={d.label}
                    className={`rounded-xl border p-3 text-xs ${
                      d.passed
                        ? "border-[#B8FF3B]/35 bg-[#B8FF3B]/5"
                        : "border-zinc-800 bg-zinc-950"
                    }`}
                  >
                    <div className="font-semibold text-zinc-200">
                      {d.label}
                    </div>
                    <div className="mt-1 font-mono text-zinc-300">
                      {d.actual}
                    </div>
                    {!d.passed && (
                      <div className="mt-0.5 text-zinc-400">
                        Expected: {d.expected}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 space-y-3">
              {currentSubmission.feedback.map((item) => (
                <div
                  key={item.criterion}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">
                      {item.criterion}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] uppercase ${
                        item.status === "strong"
                          ? "bg-[#B8FF3B]/15 text-[#B8FF3B]"
                          : item.status === "developing"
                          ? "bg-zinc-800 text-zinc-200"
                          : "bg-zinc-900 text-zinc-500"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-2 rounded-lg bg-[#111114] px-3 py-2 font-mono text-xs text-zinc-400">
                    “{item.evidence_quote}”
                  </p>
                  <p className="mt-2 text-sm text-zinc-300">{item.feedback}</p>
                  <p className="mt-1 text-xs font-medium text-[#B8FF3B]">
                    Next: {item.next_action}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Reflect */}
          <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-[#B8FF3B]" />
              <h3 className="text-base font-bold text-white">
                Step 3 · Did you enjoy this work?
              </h3>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Performance and interest are shown separately.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Enjoyment (1–5)
                </label>
                <div className="mt-2 flex gap-2">
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setEnjoyment(n)}
                      className={`h-9 w-9 rounded-lg border font-mono text-sm font-bold transition ${
                        enjoyment === n
                          ? "border-[#B8FF3B] bg-[#B8FF3B] text-zinc-950"
                          : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Performance</span>
                  <span className="font-mono font-bold text-white">
                    {currentSubmission.performanceScore}/100
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Enjoyment</span>
                  <span className="font-mono font-bold text-[#B8FF3B]">
                    {enjoyment}/5
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                value={enjoyedText}
                onChange={(e) => setEnjoyedText(e.target.value)}
                placeholder="What did you enjoy?"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-[#B8FF3B] focus:outline-none"
              />
              <input
                type="text"
                value={difficultText}
                onChange={(e) => setDifficultText(e.target.value)}
                placeholder="What felt difficult?"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-[#B8FF3B] focus:outline-none"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
              <button
                type="button"
                onClick={handleSaveReflection}
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white"
              >
                {currentReflection ? "Update Reflection" : "Save Reflection"}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleSaveReflection();
                  chooseAsDirection(experimentRole);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#B8FF3B] px-4 py-2.5 text-sm font-bold text-zinc-950 hover:bg-[#c8ff63]"
              >
                Open {ROLES[experimentRole].title} Career Map
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
