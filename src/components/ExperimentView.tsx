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

  // Analyst form state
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

  // UX form state
  const [selectedFrictionIds, setSelectedFrictionIds] = useState<string[]>(
    submissions["ux-designer"]?.answers.selectedFrictionIds
      ? submissions["ux-designer"]!.answers.selectedFrictionIds.split(",").filter(Boolean)
      : []
  );
  const [uxProposal, setUxProposal] = useState(
    submissions["ux-designer"]?.answers.proposal ?? ""
  );

  // Reflection state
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

      if (!res.ok) {
        throw new Error("Could not evaluate submission.");
      }

      const data = (await res.json()) as ExperimentSubmission;
      saveSubmission(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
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
      {/* Shared scenario + role switcher */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Step 2 · Career Test Drive
          </span>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">
            Scenario: “{SHARED_SCENARIO}”
          </h2>
          <p className="text-xs text-slate-500">
            Same campus problem, two different ways of working. Try one or both.
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1">
          {(["data-analyst", "ux-designer"] as RoleId[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setExperimentRole(r)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                experimentRole === r
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {r === "data-analyst" ? (
                <BarChart3 className="h-3.5 w-3.5" />
              ) : (
                <Layout className="h-3.5 w-3.5" />
              )}
              {ROLES[r].title}
              {submissions[r] && (
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Task Body */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6"
      >
        {experimentRole === "data-analyst" ? (
          <>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. Examine the Event-Registration Funnel Dataset
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Last week, 3,000 students clicked the campus event-registration
                link. Inspect the counts by step and device.
              </p>

              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Funnel Step</th>
                      <th className="px-4 py-2.5 text-right">Desktop</th>
                      <th className="px-4 py-2.5 text-right">Mobile</th>
                      <th className="px-4 py-2.5 text-right">Total Users</th>
                      <th className="px-4 py-2.5 text-right">Avg Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-xs">
                    {ANALYST_DATASET.map((row) => (
                      <tr key={row.step} className="hover:bg-slate-50/60">
                        <td className="px-4 py-2.5 font-sans font-medium text-slate-800">
                          {row.step}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-600">
                          {row.desktopUsers.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-600">
                          {row.mobileUsers.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                          {row.totalUsers.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-500">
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
                <label className="block text-xs font-semibold text-slate-700">
                  Largest drop-off step?
                </label>
                <select
                  required
                  value={largestDropStep}
                  onChange={(e) => setLargestDropStep(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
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
                <label className="block text-xs font-semibold text-slate-700">
                  Overall conversion rate (%)?
                </label>
                <input
                  required
                  type="text"
                  value={overallConversionPct}
                  onChange={(e) => setOverallConversionPct(e.target.value)}
                  placeholder="e.g. 18%"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Steeper drop at Step 3?
                </label>
                <select
                  required
                  value={steeperDeviceAtLogin}
                  onChange={(e) => setSteeperDeviceAtLogin(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Select device...</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Mobile">Mobile</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-900">
                2. Explain what the data shows — and what it does NOT prove
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                In 2–4 sentences, summarize where students drop off, avoid
                unsupported assumptions, and name one follow-up check.
              </p>
              <textarea
                required
                rows={4}
                value={analystExplanation}
                onChange={(e) => setAnalystExplanation(e.target.value)}
                placeholder="Example: The steepest drop happens at Account Login Required (-1,300 users), especially on mobile (69% drop). However, this table doesn't prove whether students dislike creating accounts or if mobile login is throwing an error..."
                className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                1. Inspect the Current Registration Screen
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Students land on this screen on their phones. Review the UI
                below and select the{" "}
                <span className="font-semibold text-slate-800">
                  top 2 highest-impact friction points
                </span>{" "}
                to fix first.
              </p>

              {/* Mockup of broken campus event registration screen */}
              <div className="mt-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4">
                <div className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-800">
                      CAMPUS TECH NIGHT 2026
                    </span>
                    <span className="text-[11px] text-blue-600 underline">
                      Show date, venue & fee ▾
                    </span>
                  </div>

                  <div className="mt-3 rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700">
                    ⚠ Error: Invalid input. Please check your entries.
                  </div>

                  <p className="mt-3 text-xs font-semibold text-slate-800">
                    Step 1 of 3: Create Mandatory Campus Portal Account (12
                    fields required before viewing seats)
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-slate-400">
                    <div className="rounded border border-slate-200 px-2 py-1">
                      Full Legal Name*
                    </div>
                    <div className="rounded border border-slate-200 px-2 py-1">
                      Student ID#*
                    </div>
                    <div className="rounded border border-slate-200 px-2 py-1">
                      Password (14+ chars)*
                    </div>
                    <div className="rounded border border-slate-200 px-2 py-1">
                      Security Question*
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700"
                    >
                      Reset Form
                    </button>
                    <button
                      type="button"
                      className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white"
                    >
                      Continue →
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-900">
                2. Prioritize the top 2 friction points ({selectedFrictionIds.length}/2 selected)
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {UX_FRICTION_POINTS.map((pt) => {
                  const selected = selectedFrictionIds.includes(pt.id);
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => toggleFriction(pt.id)}
                      className={`flex items-start gap-2.5 rounded-lg border p-3 text-left text-xs transition ${
                        selected
                          ? "border-blue-600 bg-blue-50 text-slate-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        readOnly
                        className="mt-0.5 accent-blue-600"
                      />
                      <span>{pt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-900">
                3. Propose your fixes & name one tradeoff
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Explain why you picked those two issues, what you’d change, and
                what tradeoff or risk organizers must accept.
              </p>
              <textarea
                required
                rows={4}
                value={uxProposal}
                onChange={(e) => setUxProposal(e.target.value)}
                placeholder="Example: First, replace the 12-field account wall with 1-step .edu email guest registration so students can claim a seat in 30 seconds. Second, add inline field-level error text. Tradeoff: guest checkout means we collect fewer profile fields upfront..."
                className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-xs text-slate-500">
            Checked against fixed rubric +{" "}
            {experimentRole === "data-analyst"
              ? "deterministic math verification"
              : "usability tradeoff criteria"}
            .
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {currentSubmission ? "Re-submit & Update Evidence" : "Submit Experiment"}
          </button>
        </div>
      </form>

      {/* Evaluation Results & Reflect */}
      {currentSubmission && (
        <div className="space-y-6 animate-plan-change">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" />
                <h3 className="text-base font-semibold text-slate-900">
                  Evidence & Rubric Feedback
                </h3>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                Evaluated via{" "}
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
                    className={`rounded-lg border p-3 text-xs ${
                      d.passed
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-amber-200 bg-amber-50/60"
                    }`}
                  >
                    <div className="font-semibold text-slate-800">
                      {d.label}
                    </div>
                    <div className="mt-1 font-mono text-slate-700">
                      Your answer: {d.actual}
                    </div>
                    {!d.passed && (
                      <div className="mt-0.5 text-amber-800">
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
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.criterion}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                        item.status === "strong"
                          ? "bg-blue-50 text-blue-700"
                          : item.status === "developing"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-2 rounded bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-600">
                    Evidence quote: “{item.evidence_quote}”
                  </p>
                  <p className="mt-2 text-sm text-slate-700">{item.feedback}</p>
                  <p className="mt-1 text-xs font-medium text-blue-700">
                    Next action: {item.next_action}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Step 3: Reflect */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-blue-600" />
              <h3 className="text-base font-semibold text-slate-900">
                Step 3 · Reflect: Did you enjoy this work?
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Performance and interest are tracked separately — being good at a
              task doesn’t mean you have to enjoy it.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Interest / Enjoyment (1 = drained me, 5 = energized me)
                </label>
                <div className="mt-2 flex gap-2">
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setEnjoyment(n)}
                      className={`h-9 w-9 rounded-lg border text-sm font-semibold transition ${
                        enjoyment === n
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Interest vs. Performance
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-slate-600">Demonstrated Performance</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {currentSubmission.performanceScore}/100
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-sm">
                  <span className="text-slate-600">Reported Enjoyment</span>
                  <span className="font-mono font-semibold text-blue-600">
                    {enjoyment}/5
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  What did you enjoy?
                </label>
                <input
                  type="text"
                  value={enjoyedText}
                  onChange={(e) => setEnjoyedText(e.target.value)}
                  placeholder="e.g. Spotting the mobile drop-off spike..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  What felt difficult or tedious?
                </label>
                <input
                  type="text"
                  value={difficultText}
                  onChange={(e) => setDifficultText(e.target.value)}
                  placeholder="e.g. Wanted to redesign the screen itself..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleSaveReflection}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {currentReflection ? "Update Reflection" : "Save Reflection"}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleSaveReflection();
                  chooseAsDirection(experimentRole);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Use {ROLES[experimentRole].title} in my Career Map
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
