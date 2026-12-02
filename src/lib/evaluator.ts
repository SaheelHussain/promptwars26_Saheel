import { ANALYST_GROUND_TRUTH, UX_FRICTION_POINTS } from "@/data/catalogue";
import {
  ExperimentSubmission,
  RoleId,
  RubricFeedbackItem,
  SkillEvidence,
} from "@/lib/types";

export function checkAnalystNumbers(answers: Record<string, string>) {
  const dropStep = (answers.largestDropStep || "").trim();
  const convRaw = (answers.overallConversionPct || "")
    .replace("%", "")
    .trim();
  const convNum = Number.parseFloat(convRaw);
  const device = (answers.steeperDeviceAtLogin || "").trim();

  const stepPassed =
    dropStep === ANALYST_GROUND_TRUTH.largestDropStep ||
    dropStep.toLowerCase().includes("login");
  const convPassed = !Number.isNaN(convNum) && Math.abs(convNum - 18) <= 0.5;
  const devicePassed =
    device.toLowerCase() ===
    ANALYST_GROUND_TRUTH.steeperDeviceAtLogin.toLowerCase();

  const details = [
    {
      label: "Largest absolute drop-off step",
      expected: "3. Account Login Required (-1,300 users)",
      actual: dropStep || "(blank)",
      passed: stepPassed,
    },
    {
      label: "Overall end-to-end conversion rate",
      expected: "18.0% (540 / 3,000)",
      actual: answers.overallConversionPct || "(blank)",
      passed: convPassed,
    },
    {
      label: "Steeper drop-off device at Login",
      expected: "Mobile (69.0% drop vs 28.6% Desktop)",
      actual: device || "(blank)",
      passed: devicePassed,
    },
  ];

  const correct = details.filter((d) => d.passed).length;
  return { correct, total: details.length, details };
}

function firstSentenceOrQuote(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "(No written explanation provided.)";
  return trimmed.length > 140 ? `${trimmed.slice(0, 137)}...` : trimmed;
}

export function buildDeterministicAnalystFeedback(
  answers: Record<string, string>,
  det: ReturnType<typeof checkAnalystNumbers>
): { feedback: RubricFeedbackItem[]; performanceScore: number } {
  const explanation = (answers.explanation || "").trim();
  const lower = explanation.toLowerCase();
  const quote = firstSentenceOrQuote(explanation);

  const mentionsLogin =
    lower.includes("login") ||
    lower.includes("account") ||
    lower.includes("step 3");
  const mentionsMobile = lower.includes("mobile") || lower.includes("phone");
  const mentionsCausationCaveat =
    lower.includes("prove") ||
    lower.includes("caus") ||
    lower.includes("assume") ||
    lower.includes("missing") ||
    lower.includes("check") ||
    lower.includes("survey") ||
    lower.includes("error") ||
    lower.includes("why");

  const feedback: RubricFeedbackItem[] = [
    {
      criterion: "Calculations & Funnel Math",
      status:
        det.correct === 3
          ? "strong"
          : det.correct >= 1
          ? "developing"
          : "missing",
      evidence_quote: `${det.correct}/${det.total} numerical checks passed (${det.details
        .map((d) => `${d.label}: ${d.actual}`)
        .join("; ")})`,
      feedback:
        det.correct === 3
          ? "All three funnel metrics match the registration dataset."
          : "Some funnel calculations did not match the dataset. Double-check absolute drop (2,500 → 1,200) and overall rate (540 / 3,000).",
      next_action:
        det.correct === 3
          ? "Segment conversion rates by event type next."
          : "Recompute step-by-step drop-offs using total users at Step 1 (3,000) as the denominator.",
    },
    {
      criterion: "Data Interpretation",
      status:
        mentionsLogin && mentionsMobile
          ? "strong"
          : mentionsLogin || mentionsMobile
          ? "developing"
          : "missing",
      evidence_quote: quote,
      feedback:
        mentionsLogin && mentionsMobile
          ? "You correctly connected the login gate to the steeper mobile abandonment."
          : "Your explanation should explicitly link the Account Login step to the sharper mobile drop-off (69% vs. 29% on desktop).",
      next_action:
        "Quantify both absolute user loss (-1,300) and relative segment drop-off in your summary.",
    },
    {
      criterion: "Unsupported Assumptions & Next Check",
      status:
        mentionsCausationCaveat && explanation.length > 40
          ? "strong"
          : explanation.length > 20
          ? "developing"
          : "missing",
      evidence_quote: quote,
      feedback:
        mentionsCausationCaveat
          ? "Good discipline separating what the funnel numbers show from why users actually left."
          : "The dataset shows where users drop off, not why. Avoid assuming a single cause without naming a follow-up check (e.g., error logs or session recordings).",
      next_action:
        "Name one specific follow-up check (login error rate, password reset clicks, or mobile viewport logs) to test your hypothesis.",
    },
  ];

  const rubricPoints = feedback.reduce(
    (acc, item) =>
      acc + (item.status === "strong" ? 33 : item.status === "developing" ? 18 : 5),
    0
  );
  const performanceScore = Math.min(100, Math.max(10, rubricPoints));
  return { feedback, performanceScore };
}

export function buildDeterministicUxFeedback(
  answers: Record<string, string>
): { feedback: RubricFeedbackItem[]; performanceScore: number } {
  const selectedIds = (answers.selectedFrictionIds || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const proposal = (answers.proposal || "").trim();
  const lower = proposal.toLowerCase();
  const quote = firstSentenceOrQuote(proposal);

  const highImpactCount = selectedIds.filter(
    (id) =>
      UX_FRICTION_POINTS.find((p) => p.id === id)?.severity === "High"
  ).length;

  const mentionsTradeoff =
    lower.includes("tradeoff") ||
    lower.includes("risk") ||
    lower.includes("however") ||
    lower.includes("cost") ||
    lower.includes("spam") ||
    lower.includes("security") ||
    lower.includes("verify") ||
    lower.includes("downside");

  const mentionsConcreteFix =
    lower.includes("guest") ||
    lower.includes("sso") ||
    lower.includes(".edu") ||
    lower.includes("inline") ||
    lower.includes("field") ||
    lower.includes("progressive") ||
    lower.includes("button") ||
    lower.includes("step");

  const feedback: RubricFeedbackItem[] = [
    {
      criterion: "Prioritization of Friction Points",
      status:
        highImpactCount === 2
          ? "strong"
          : highImpactCount === 1
          ? "developing"
          : "missing",
      evidence_quote:
        selectedIds.length > 0
          ? `Prioritized: ${selectedIds
              .map(
                (id) =>
                  UX_FRICTION_POINTS.find((p) => p.id === id)?.label ?? id
              )
              .join(" | ")}`
          : "(No friction points selected)",
      feedback:
        highImpactCount === 2
          ? "You prioritized both high-severity blockers (forced 12-field account wall and vague error feedback)."
          : "Consider tackling the high-severity blockers first: the forced 12-field account wall and vague error messages block completion most directly.",
      next_action:
        "Rank interface fixes by user drop-off impact before visual polish.",
    },
    {
      criterion: "Usability Reasoning & Proposed Fix",
      status:
        mentionsConcreteFix && proposal.length > 40
          ? "strong"
          : proposal.length > 20
          ? "developing"
          : "missing",
      evidence_quote: quote,
      feedback:
        mentionsConcreteFix
          ? "Your proposal describes a concrete interaction change (such as guest/.edu checkout or inline field validation)."
          : "Specify the exact UI change a developer can build (e.g., 'Allow 1-click .edu email confirmation before account setup').",
      next_action:
        "Sketch the revised 2-step flow and check tap-target spacing on mobile.",
    },
    {
      criterion: "Tradeoffs & Constraints",
      status: mentionsTradeoff ? "strong" : "developing",
      evidence_quote: quote,
      feedback:
        mentionsTradeoff
          ? "You acknowledged a real constraint or tradeoff of simplifying the form."
          : "Every UX simplification has a tradeoff (e.g., guest registration may reduce verified student profile data or increase duplicate sign-ups).",
      next_action:
        "Name one organizer requirement you still need to protect when removing friction.",
    },
  ];

  const rubricPoints = feedback.reduce(
    (acc, item) =>
      acc + (item.status === "strong" ? 33 : item.status === "developing" ? 18 : 5),
    0
  );
  const performanceScore = Math.min(100, Math.max(10, rubricPoints));
  return { feedback, performanceScore };
}

export function deriveSkillEvidenceFromSubmission(
  submission: ExperimentSubmission
): Record<string, SkillEvidence> {
  const now = submission.submittedAt;
  const out: Record<string, SkillEvidence> = {};

  if (submission.roleId === "data-analyst") {
    const detPassed = submission.deterministicScore?.correct ?? 0;
    const interp = submission.feedback.find((f) =>
      f.criterion.toLowerCase().includes("interpretation")
    );
    const assum = submission.feedback.find((f) =>
      f.criterion.toLowerCase().includes("assumption")
    );

    out["funnel-metrics"] = {
      skillId: "funnel-metrics",
      level: detPassed >= 2 ? "assessed" : "practised",
      summary: `Scored ${detPassed}/${
        submission.deterministicScore?.total ?? 3
      } on funnel drop-off and conversion math.`,
      sourceExperimentId: "data-analyst",
      submittedExcerpt: submission.deterministicScore?.details
        .map((d) => `${d.label}: ${d.actual}`)
        .join(" • "),
      feedbackQuote: submission.feedback[0]?.feedback,
      nextGap:
        submission.feedback[0]?.next_action ??
        "Segment conversion by device cohort.",
      updatedAt: now,
    };

    out["data-interpretation"] = {
      skillId: "data-interpretation",
      level: interp?.status === "strong" ? "assessed" : "practised",
      summary:
        interp?.status === "strong"
          ? "Correctly identified the largest drop-off and mobile skew."
          : "Practised interpreting funnel drop-offs from registration data.",
      sourceExperimentId: "data-analyst",
      submittedExcerpt: interp?.evidence_quote,
      feedbackQuote: interp?.feedback,
      nextGap:
        assum?.next_action ??
        "Distinguish correlation from causation in drop-off explanations.",
      updatedAt: now,
    };

    out["problem-framing"] = {
      skillId: "problem-framing",
      level: "assessed",
      summary: "Framed the event-registration abandonment problem using funnel evidence.",
      sourceExperimentId: "data-analyst",
      submittedExcerpt: interp?.evidence_quote,
      feedbackQuote: assum?.feedback,
      nextGap: "Pair quantitative drop-off with qualitative user checks.",
      updatedAt: now,
    };

    out["user-journey-analysis"] = {
      skillId: "user-journey-analysis",
      level: "assessed",
      summary: "Traced student abandonment across the 5-step registration journey.",
      sourceExperimentId: "data-analyst",
      submittedExcerpt: submission.answers.largestDropStep,
      feedbackQuote: interp?.feedback,
      nextGap: "Compare mobile vs. desktop step times.",
      updatedAt: now,
    };
  } else {
    const prio = submission.feedback[0];
    const reason = submission.feedback[1];
    const trade = submission.feedback[2];

    out["interface-evaluation"] = {
      skillId: "interface-evaluation",
      level: prio?.status === "strong" ? "assessed" : "practised",
      summary: "Audited the college event-registration screen for usability blockers.",
      sourceExperimentId: "ux-designer",
      submittedExcerpt: prio?.evidence_quote,
      feedbackQuote: prio?.feedback,
      nextGap:
        prio?.next_action ?? "Audit error states and mobile tap targets.",
      updatedAt: now,
    };

    out["usability-prioritization"] = {
      skillId: "usability-prioritization",
      level:
        reason?.status === "strong" || trade?.status === "strong"
          ? "assessed"
          : "practised",
      summary: "Proposed prioritized registration fixes with explicit tradeoffs.",
      sourceExperimentId: "ux-designer",
      submittedExcerpt: reason?.evidence_quote,
      feedbackQuote: trade?.feedback,
      nextGap:
        trade?.next_action ??
        "Balance friction reduction against organizer verification needs.",
      updatedAt: now,
    };

    out["problem-framing"] = {
      skillId: "problem-framing",
      level: "assessed",
      summary: "Framed the event-registration abandonment problem from UI friction.",
      sourceExperimentId: "ux-designer",
      submittedExcerpt: reason?.evidence_quote,
      feedbackQuote: reason?.feedback,
      nextGap: "Validate qualitative UI hypotheses with funnel metrics.",
      updatedAt: now,
    };

    out["user-journey-analysis"] = {
      skillId: "user-journey-analysis",
      level: "assessed",
      summary: "Identified where students abandon the registration screen flow.",
      sourceExperimentId: "ux-designer",
      submittedExcerpt: prio?.evidence_quote,
      feedbackQuote: prio?.feedback,
      nextGap: "Map the revised 2-step mobile registration flow.",
      updatedAt: now,
    };
  }

  return out;
}

export function validateRubricItems(raw: unknown): RubricFeedbackItem[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const cleaned: RubricFeedbackItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const rec = item as Record<string, unknown>;
    if (
      typeof rec.criterion !== "string" ||
      typeof rec.evidence_quote !== "string" ||
      typeof rec.feedback !== "string" ||
      typeof rec.next_action !== "string"
    ) {
      return null;
    }
    const status =
      rec.status === "strong" ||
      rec.status === "developing" ||
      rec.status === "missing"
        ? rec.status
        : "developing";
    cleaned.push({
      criterion: rec.criterion,
      status,
      evidence_quote: rec.evidence_quote,
      feedback: rec.feedback,
      next_action: rec.next_action,
    });
  }
  return cleaned;
}

export function isValidRole(role: string): role is RoleId {
  return role === "data-analyst" || role === "ux-designer";
}
