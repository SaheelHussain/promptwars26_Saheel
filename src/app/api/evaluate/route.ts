import { NextRequest, NextResponse } from "next/server";
import {
  buildDeterministicAnalystFeedback,
  buildDeterministicUxFeedback,
  checkAnalystNumbers,
  isValidRole,
  validateRubricItems,
} from "@/lib/evaluator";
import { ExperimentSubmission, RubricFeedbackItem } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      roleId?: string;
      answers?: Record<string, string>;
    };

    if (!body.roleId || !isValidRole(body.roleId)) {
      return NextResponse.json(
        { error: "Invalid roleId. Expected 'data-analyst' or 'ux-designer'." },
        { status: 400 }
      );
    }

    const answers = body.answers ?? {};
    const roleId = body.roleId;

    const deterministicScore =
      roleId === "data-analyst" ? checkAnalystNumbers(answers) : undefined;

    const fallback =
      roleId === "data-analyst"
        ? buildDeterministicAnalystFeedback(answers, deterministicScore!)
        : buildDeterministicUxFeedback(answers);

    let feedback: RubricFeedbackItem[] = fallback.feedback;
    let evaluatedBy: "gemini" | "rubric-engine" = "rubric-engine";

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const prompt =
          roleId === "data-analyst"
            ? `You are reviewing a college student's Data Analyst career test drive.
Scenario: Students keep abandoning the college's event-registration website.
Deterministic number checks: ${JSON.stringify(deterministicScore?.details)}
Student's written explanation: """${answers.explanation || ""}"""
Return a JSON array of 3 rubric items covering:
1) Calculations & Funnel Math
2) Data Interpretation
3) Unsupported Assumptions & Next Check
Each item must quote the student's actual answer in evidence_quote.`
            : `You are reviewing a college student's UX Designer career test drive.
Scenario: Students keep abandoning the college's event-registration website.
Selected friction point IDs: ${answers.selectedFrictionIds || ""}
Student's written proposal & tradeoffs: """${answers.proposal || ""}"""
Return a JSON array of 3 rubric items covering:
1) Prioritization of Friction Points
2) Usability Reasoning & Proposed Fix
3) Tradeoffs & Constraints
Each item must quote the student's actual answer in evidence_quote.`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                responseSchema: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      criterion: { type: "STRING" },
                      status: {
                        type: "STRING",
                        enum: ["strong", "developing", "missing"],
                      },
                      evidence_quote: { type: "STRING" },
                      feedback: { type: "STRING" },
                      next_action: { type: "STRING" },
                    },
                    required: [
                      "criterion",
                      "status",
                      "evidence_quote",
                      "feedback",
                      "next_action",
                    ],
                  },
                },
              },
            }),
          }
        );

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          const rawText =
            data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
          const parsed = JSON.parse(rawText);
          const validated = validateRubricItems(parsed);
          if (validated) {
            feedback = validated;
            evaluatedBy = "gemini";
          }
        }
      } catch {
        // Fallback to deterministic rubric engine if Gemini call or validation fails
      }
    }

    const submission: ExperimentSubmission = {
      roleId,
      answers,
      deterministicScore,
      feedback,
      performanceScore: fallback.performanceScore,
      evaluatedBy,
      submittedAt: new Date().toISOString(),
    };

    return NextResponse.json(submission);
  } catch {
    return NextResponse.json(
      { error: "Failed to evaluate submission." },
      { status: 500 }
    );
  }
}
