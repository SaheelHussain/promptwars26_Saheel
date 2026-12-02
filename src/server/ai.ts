import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { ANALYST_SCENARIO_DATA, UX_FRICTION_POINTS } from '../lib/catalog.ts';
import type {
  AnalystSubmissionInput,
  DeterministicAnalystResult,
  DiscoverProfile,
  RoleId,
  StructuredFeedbackItem,
  UxSubmissionInput,
} from '../lib/types';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractReadableAiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) return String(parsed.error.message);
  } catch {
    // not JSON
  }
  return raw;
}

async function generateWithResilience(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const modelsToTry = ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
  let lastError: unknown;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      const config =
        model === 'gemini-3.1-flash-lite' && params.config
          ? {
              ...params.config,
              thinkingConfig: undefined,
            }
          : params.config;

      return await ai.models.generateContent({
        ...params,
        model,
        config,
      });
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (!isTransient || i === modelsToTry.length - 1) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (i + 1)));
    }
  }

  throw new Error(extractReadableAiError(lastError));
}

function validateRubricArray(raw: unknown): StructuredFeedbackItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('AI returned an invalid rubric structure.');
  }
  return raw.map((item) => {
    if (
      typeof item !== 'object' ||
      item === null ||
      typeof (item as Record<string, unknown>).criterion !== 'string' ||
      typeof (item as Record<string, unknown>).evidence_quote !== 'string' ||
      typeof (item as Record<string, unknown>).feedback !== 'string' ||
      typeof (item as Record<string, unknown>).next_action !== 'string'
    ) {
      throw new Error('AI rubric item is missing required structured fields.');
    }
    const r = item as Record<string, string>;
    return {
      criterion: r.criterion.trim(),
      evidence_quote: r.evidence_quote.trim(),
      feedback: r.feedback.trim(),
      next_action: r.next_action.trim(),
    };
  });
}

export async function generateDiscoverReasons(profile: DiscoverProfile): Promise<
  {
    roleId: RoleId;
    reason: string;
    firstSignalToWatch: string;
  }[]
> {
  const ai = getAiClient();
  const prompt = `A college student shared their background on FORK:
- Interests: ${profile.interests.join(', ') || 'General exploration'}
- Experience level: ${profile.experienceLevel}
- Weekly availability: ${profile.weeklyHours} hours/week
- Monthly learning budget: ${profile.monthlyBudget}
- Goal / curiosity note: "${profile.goalStatement || 'Not sure yet, want to test practical work'}"

Recommend why they should try BOTH short career experiments ("data_analyst" and "ux_designer") on the shared campus event-registration problem.
Do NOT declare an ideal career. Frame each as a low-stakes 7-8 minute experiment to test what kind of thinking feels energizing and clear.`;

  const response = await generateWithResilience(ai, {
    contents: prompt,
    config: {
      systemInstruction:
        'You are a concise, grounded career mentor for college students. Never claim a student has one ideal career from a profile form. Give practical, specific reasons to test both Data Analyst and UX Designer.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            roleId: {
              type: Type.STRING,
              description: 'Must be either data_analyst or ux_designer',
            },
            reason: {
              type: Type.STRING,
              description: '1-2 concise sentences tailored to their interests, hours, and experience.',
            },
            firstSignalToWatch: {
              type: Type.STRING,
              description: 'One concrete thing to pay attention to during the 7-8 minute test drive.',
            },
          },
          required: ['roleId', 'reason', 'firstSignalToWatch'],
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '[]').trim());
  if (!Array.isArray(parsed) || parsed.length < 2) {
    throw new Error('AI returned incomplete Discover recommendations.');
  }

  return parsed
    .filter((item) => item.roleId === 'data_analyst' || item.roleId === 'ux_designer')
    .map((item) => ({
      roleId: item.roleId as RoleId,
      reason: String(item.reason).trim(),
      firstSignalToWatch: String(item.firstSignalToWatch).trim(),
    }));
}

export async function evaluateAnalystSubmissionWithAI(
  input: AnalystSubmissionInput,
  deterministic: DeterministicAnalystResult
): Promise<{
  summary: string;
  rubricFeedback: StructuredFeedbackItem[];
  dataInterpretationHeadline: string;
  dataInterpretationNextGap: string;
  assumptionNextGap: string;
  framingHeadline: string;
}> {
  const ai = getAiClient();

  const checkSummary = deterministic.checks
    .map((c) => `- ${c.label}: ${c.passed ? 'PASSED' : 'NEEDS CORRECTION'} (student wrote "${c.submitted}", truth: ${c.expected})`)
    .join('\n');

  const prompt = `Evaluate a college student's Data Analyst experiment submission on the CampusFest Registration Funnel.

DATASET FACTS:
${ANALYST_SCENARIO_DATA.funnelStages.map((s) => `${s.stage}: ${s.users} users (${s.stepDropPct}% step drop)`).join('\n')}
Device split: Mobile 1,580 -> 142 (9.0%), Desktop 820 -> 200 (24.4%).
Channel split: Instagram 1,120 -> 98 (8.8%, 92% mobile); Email 780 -> 172 (22.1%, 26% mobile); QR Poster 500 -> 72 (14.4%, 100% mobile).

DETERMINISTIC MATH CHECK RESULTS (already verified by code — do not contradict these):
${checkSummary}

STUDENT'S SUBMITTED WRITTEN EXPLANATION:
"""
${input.explanation}
"""

Provide:
1. A 2-sentence summary pointing directly to what they got right or missed in their numbers and explanation.
2. Exactly 3 rubric feedback items for: "Funnel interpretation", "Unsupported assumptions & confounding", and "Actionable problem framing". Each item MUST quote a short exact snippet from the student's written explanation (or state "(No mention in explanation)" if omitted) in evidence_quote, give grounded feedback, and name one concrete next_action.
3. Short skill evidence lines: dataInterpretationHeadline, dataInterpretationNextGap, assumptionNextGap, framingHeadline.`;

  const response = await generateWithResilience(ai, {
    contents: prompt,
    config: {
      systemInstruction:
        'You are a rigorous yet encouraging senior Data Analyst mentor. Quote the student’s actual words accurately, watch closely for correlation-vs-causation errors (like blaming Instagram instead of mobile friction), and never invent facts they did not write.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          rubricFeedback: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                criterion: { type: Type.STRING },
                evidence_quote: { type: Type.STRING },
                feedback: { type: Type.STRING },
                next_action: { type: Type.STRING },
              },
              required: ['criterion', 'evidence_quote', 'feedback', 'next_action'],
            },
          },
          dataInterpretationHeadline: { type: Type.STRING },
          dataInterpretationNextGap: { type: Type.STRING },
          assumptionNextGap: { type: Type.STRING },
          framingHeadline: { type: Type.STRING },
        },
        required: [
          'summary',
          'rubricFeedback',
          'dataInterpretationHeadline',
          'dataInterpretationNextGap',
          'assumptionNextGap',
          'framingHeadline',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const rubricFeedback = validateRubricArray(parsed.rubricFeedback);

  return {
    summary: String(parsed.summary ?? '').trim(),
    rubricFeedback,
    dataInterpretationHeadline: String(parsed.dataInterpretationHeadline ?? '').trim(),
    dataInterpretationNextGap: String(parsed.dataInterpretationNextGap ?? '').trim(),
    assumptionNextGap: String(parsed.assumptionNextGap ?? '').trim(),
    framingHeadline: String(parsed.framingHeadline ?? '').trim(),
  };
}

export async function evaluateUxSubmissionWithAI(input: UxSubmissionInput): Promise<{
  summary: string;
  rubricFeedback: StructuredFeedbackItem[];
  interfaceEvalHeadline: string;
  interfaceEvalNextGap: string;
  tradeoffHeadline: string;
  framingHeadline: string;
}> {
  const ai = getAiClient();

  const selectedLabels = UX_FRICTION_POINTS.filter((p) => input.topIssues.includes(p.id)).map(
    (p) => `- ${p.label}`
  );

  const prompt = `Evaluate a college student's UX Designer experiment submission on the CampusFest Registration Screen.

ACTUAL SCREEN ISSUES PRESENT IN THE PROTOTYPE:
${UX_FRICTION_POINTS.map((p) => `- ${p.label}`).join('\n')}

STUDENT'S SELECTED TOP ISSUES:
${selectedLabels.join('\n') || '(None selected)'}

STUDENT'S #1 PRIORITIZED CHANGE:
"""
${input.prioritizedChange}
"""

STUDENT'S USABILITY REASONING:
"""
${input.usabilityReasoning}
"""

STUDENT'S TRADEOFF ANALYSIS (what could go wrong or be sacrificed):
"""
${input.tradeoffAnalysis}
"""

Provide:
1. A 2-sentence summary grounded in their actual proposals.
2. Exactly 3 rubric feedback items for: "Usability reasoning", "Prioritization", and "Tradeoff thinking". Each item MUST quote a short exact phrase from the student's writing in evidence_quote, give specific critique, and provide a concrete next_action.
3. Short skill evidence lines: interfaceEvalHeadline, interfaceEvalNextGap, tradeoffHeadline, framingHeadline.`;

  const response = await generateWithResilience(ai, {
    contents: prompt,
    config: {
      systemInstruction:
        'You are a pragmatic Senior Product Designer mentoring a college student. Quote the student’s actual text, reward clear prioritization and realistic tradeoffs (such as engineering constraints or data loss risks when removing fields), and stay concise.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          rubricFeedback: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                criterion: { type: Type.STRING },
                evidence_quote: { type: Type.STRING },
                feedback: { type: Type.STRING },
                next_action: { type: Type.STRING },
              },
              required: ['criterion', 'evidence_quote', 'feedback', 'next_action'],
            },
          },
          interfaceEvalHeadline: { type: Type.STRING },
          interfaceEvalNextGap: { type: Type.STRING },
          tradeoffHeadline: { type: Type.STRING },
          framingHeadline: { type: Type.STRING },
        },
        required: [
          'summary',
          'rubricFeedback',
          'interfaceEvalHeadline',
          'interfaceEvalNextGap',
          'tradeoffHeadline',
          'framingHeadline',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const rubricFeedback = validateRubricArray(parsed.rubricFeedback);

  return {
    summary: String(parsed.summary ?? '').trim(),
    rubricFeedback,
    interfaceEvalHeadline: String(parsed.interfaceEvalHeadline ?? '').trim(),
    interfaceEvalNextGap: String(parsed.interfaceEvalNextGap ?? '').trim(),
    tradeoffHeadline: String(parsed.tradeoffHeadline ?? '').trim(),
    framingHeadline: String(parsed.framingHeadline ?? '').trim(),
  };
}
