export type RoleId = "data-analyst" | "ux-designer";

export type EvidenceLevel =
  | "not-started"
  | "self-reported"
  | "practised"
  | "assessed";

export interface SkillDefinition {
  id: string;
  name: string;
  category: "shared" | RoleId;
  description: string;
  nextGapDefault: string;
}

export interface LearningActivity {
  id: string;
  title: string;
  role: RoleId | "shared";
  skillIds: string[];
  hours: number;
  prerequisites: string[]; // activity IDs
  resourceTitle: string;
  resourceProvider: string;
  resourceCost: "Free" | "Paid";
  description: string;
}

export interface RubricFeedbackItem {
  criterion: string;
  status: "strong" | "developing" | "missing";
  evidence_quote: string;
  feedback: string;
  next_action: string;
}

export interface SkillEvidence {
  skillId: string;
  level: EvidenceLevel;
  summary: string;
  sourceExperimentId?: RoleId;
  submittedExcerpt?: string;
  feedbackQuote?: string;
  nextGap: string;
  updatedAt: string;
}

export interface ExperimentReflection {
  roleId: RoleId;
  enjoyment: 1 | 2 | 3 | 4 | 5;
  enjoyedText: string;
  difficultText: string;
  completedAt: string;
}

export interface ExperimentSubmission {
  roleId: RoleId;
  answers: Record<string, string>;
  deterministicScore?: {
    correct: number;
    total: number;
    details: { label: string; expected: string; actual: string; passed: boolean }[];
  };
  feedback: RubricFeedbackItem[];
  performanceScore: number; // 0-100, kept strictly separate from enjoyment
  evaluatedBy: "gemini" | "rubric-engine";
  submittedAt: string;
}

export interface DiscoveryProfile {
  name: string;
  interests: string[];
  experienceLevel: "none" | "some-classes" | "built-projects";
  weeklyHours: number;
  budget: "free-only" | "under-50" | "flexible";
  completed: boolean;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  role: RoleId;
  type: "Micro-internship" | "Campus Project" | "Entry-level Internship";
  isDemoData: boolean;
  lastChecked: string;
  url: string;
  requiredSkillIds: string[];
  estimatedHoursPerWeek: number;
  summary: string;
}

export interface PlannedActivity extends LearningActivity {
  status: "completed-via-evidence" | "active" | "paused-on-pivot" | "deferred-by-time";
  startWeek: number;
  endWeek: number;
  reason: string;
}

export interface CareerPlan {
  roleId: RoleId;
  weeklyHours: number;
  totalRemainingHours: number;
  estimatedWeeks: number;
  activities: PlannedActivity[];
  carriedForwardSkills: string[];
  newSkillsRequired: string[];
  pausedActivities: LearningActivity[];
  explanations: string[];
}
