export type RoleId = 'data_analyst' | 'ux_designer';

export type EvidenceLevel =
  | 'assessed_in_task'
  | 'practised'
  | 'self_reported'
  | 'not_evidenced';

export type EnjoymentChoice = 'yes' | 'somewhat' | 'no';

export interface SkillDefinition {
  id: string;
  name: string;
  roles: RoleId[];
  summary: string;
  transferableNote?: string;
  defaultNextGap: string;
}

export interface LearningActivity {
  id: string;
  title: string;
  roleId: RoleId;
  skillId: string;
  estimatedHours: number;
  prerequisites: string[];
  type: 'experiment' | 'practice' | 'project' | 'concept';
  isCore: boolean;
  description: string;
  deliverable: string;
}

export interface StructuredFeedbackItem {
  criterion: string;
  evidence_quote: string;
  feedback: string;
  next_action: string;
}

export interface DeterministicCheckItem {
  id: string;
  label: string;
  expected: string;
  submitted: string;
  passed: boolean;
  explanation: string;
}

export interface DeterministicAnalystResult {
  passedCount: number;
  totalCount: number;
  checks: DeterministicCheckItem[];
}

export interface AnalystSubmissionInput {
  largestDropoffStage: string;
  largestDropoffPercent: string;
  overallConversionPercent: string;
  mobileConversionPercent: string;
  explanation: string;
}

export interface UxSubmissionInput {
  topIssues: string[];
  prioritizedChange: string;
  usabilityReasoning: string;
  tradeoffAnalysis: string;
}

export interface ReflectionInput {
  enjoyed: EnjoymentChoice;
  feltDifficult: string;
  notes: string;
}

export interface ExperimentAssessment {
  roleId: RoleId;
  submittedAt: string;
  rawInput: AnalystSubmissionInput | UxSubmissionInput;
  deterministicResult?: DeterministicAnalystResult;
  aiSummary: string;
  rubricFeedback: StructuredFeedbackItem[];
  assessedSkills: {
    skillId: string;
    level: EvidenceLevel;
    headline: string;
    evidenceNote: string;
    nextGap: string;
  }[];
  reflection?: ReflectionInput & { recordedAt: string };
}

export interface SkillEvidenceRecord {
  skillId: string;
  level: EvidenceLevel;
  headline: string;
  evidenceNote: string;
  nextGap: string;
  sourceRole?: RoleId;
  updatedAt?: string;
  supportingQuotes?: StructuredFeedbackItem[];
  deterministicChecks?: DeterministicCheckItem[];
  rawSubmissionSummary?: string;
}

export interface DiscoverProfile {
  interests: string[];
  experienceLevel: 'none' | 'class_projects' | 'club_or_internship';
  weeklyHours: number;
  monthlyBudget: 'free_only' | 'under_30' | 'flexible';
  goalStatement: string;
  recommendations?: {
    roleId: RoleId;
    reason: string;
    firstSignalToWatch: string;
  }[];
  updatedAt?: string;
}

export interface ScheduledActivity extends LearningActivity {
  status: 'completed' | 'active' | 'queued';
  startWeek: number;
  endWeek: number;
  hoursRemaining: number;
}

export interface PlanSnapshot {
  id: string;
  targetRole: RoleId;
  weeklyHours: number;
  scopeMode: 'full' | 'focused';
  createdAt: string;
  totalHoursRemaining: number;
  totalWeeks: number;
  activities: ScheduledActivity[];
  carriedSkillIds: string[];
  requiredSkillIds: string[];
}

export interface PlanDiff {
  original: PlanSnapshot;
  revised: PlanSnapshot;
  carriedForwardSkills: { skillId: string; name: string; level: EvidenceLevel }[];
  newSkillsRequired: { skillId: string; name: string }[];
  savedPausedActivities: { id: string; title: string; skillName: string; roleId: RoleId }[];
  scheduleImpact: string;
  explanationLines: string[];
}

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  roleId: RoleId;
  listingType: 'Demo Listing' | 'External Resource';
  locationOrFormat: string;
  timeCommitment: string;
  url: string;
  linkCheckedAt: string;
  requiredSkillIds: string[];
  summary: string;
}

export interface WorkspaceState {
  profile: DiscoverProfile;
  targetRole: RoleId;
  weeklyHours: number;
  scopeMode: 'full' | 'focused';
  completedActivityIds: string[];
  savedPausedActivityIds: string[];
  skillEvidence: Record<string, SkillEvidenceRecord>;
  experiments: Partial<Record<RoleId, ExperimentAssessment>>;
  currentPlan: PlanSnapshot;
  previousPlan: PlanSnapshot | null;
  lastPlanDiff: PlanDiff | null;
}
