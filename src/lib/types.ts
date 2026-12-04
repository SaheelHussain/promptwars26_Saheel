export type CareerStage =
  | 'class_10'
  | 'intermediate'
  | 'college'
  | 'internship'
  | 'dream_job';

export type RoleId =
  | 'data_analyst'
  | 'ux_designer'
  | 'software_engineer'
  | 'product_manager';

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

export interface LearningResource {
  title: string;
  provider: string;
  url: string;
  cost: 'free' | 'under_30';
  duration: string;
}

export interface ActivityKnowledgeCheck {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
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
  resources?: LearningResource[];
  knowledgeCheck?: ActivityKnowledgeCheck;
  isShowcaseProject?: boolean;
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

export interface SweSubmissionInput {
  selectedRootCauses: string[];
  apiFixPlan: string;
  statePreservationFix: string;
  tradeoffAnalysis: string;
}

export interface PmSubmissionInput {
  selectedInitiatives: string[];
  sprintDecision: string;
  successMetric: string;
  guardrailAndTradeoff: string;
}

export interface ReflectionInput {
  enjoyed: EnjoymentChoice;
  feltDifficult: string;
  notes: string;
}

export interface ExperimentAssessment {
  roleId: RoleId;
  stage?: CareerStage;
  submittedAt: string;
  rawInput:
    | AnalystSubmissionInput
    | UxSubmissionInput
    | SweSubmissionInput
    | PmSubmissionInput;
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
  stage: CareerStage;
  interests: string[];
  experienceLevel: 'none' | 'class_projects' | 'club_or_internship';
  weeklyHours: number;
  monthlyBudget: 'free_only' | 'under_30' | 'flexible';
  goalStatement: string;
  pathChosen?: boolean;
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
  category: 'participation' | 'internship_job';
  listingType: 'Hackathon / Sprint' | 'External Resource' | 'Campus Fellowship' | 'Internship / Role';
  locationOrFormat: string;
  timeCommitment: string;
  weeklyHoursNeeded: number;
  url: string;
  linkCheckedAt: string;
  requiredSkillIds: string[];
  summary: string;
  selectionFocus?: string;
}

export interface ShowcaseProject {
  id: string;
  activityId: string;
  roleId: RoleId;
  skillId: string;
  title: string;
  artifactUrl?: string;
  summary: string;
  submittedAt: string;
  aiHeadline: string;
  aiFeedback: string;
  strengths: string[];
  nextImprovement: string;
}

export interface IdentityNarrative {
  headline: string;
  bio: string;
  proofBullets: string[];
  generatedAt: string;
}

export interface AgentProposedAction {
  type: 'update_constraints' | 'navigate' | 'start_experiment';
  label: string;
  targetRole?: RoleId;
  weeklyHours?: number;
  scopeMode?: 'full' | 'focused';
  stage?: CareerStage;
  view?: 'discover' | 'experiments' | 'career_map' | 'evidence' | 'opportunities';
}

export interface AgentResponse {
  reply: string;
  crossModuleInsight: string;
  proposedAction?: AgentProposedAction | null;
}

export interface AgentConversationMessage {
  role: 'user' | 'agent';
  text: string;
}

export interface SelectionPrepQuestion {
  question: string;
  whyInterviewersAskThis: string;
  targetGap: string;
}

export interface SelectionPrepCritique {
  summary: string;
  strengths: string[];
  missingEvidenceToHighlight: string;
  improvedAnswerOutline: string;
}

export interface WorkspaceState {
  stage: CareerStage;
  profile: DiscoverProfile;
  targetRole: RoleId;
  weeklyHours: number;
  scopeMode: 'full' | 'focused';
  completedActivityIds: string[];
  savedPausedActivityIds: string[];
  skillEvidence: Record<string, SkillEvidenceRecord>;
  experiments: Partial<Record<RoleId, ExperimentAssessment>>;
  showcaseProjects: ShowcaseProject[];
  identityNarrative: IdentityNarrative | null;
  currentPlan: PlanSnapshot;
  previousPlan: PlanSnapshot | null;
  lastPlanDiff: PlanDiff | null;
}

export type AuthProviderType = 'google' | 'email' | 'persona' | 'guest';

export interface AuthAccount {
  uid: string;
  displayName: string;
  email?: string;
  stage: CareerStage;
  targetRole?: RoleId;
  provider: AuthProviderType;
  subtitle?: string;
}

export interface PersonaPreset {
  id: string;
  displayName: string;
  stage: CareerStage;
  targetRole: RoleId;
  tagline: string;
}

export interface AuthSessionResponse {
  token: string;
  account: AuthAccount;
  workspace: WorkspaceState;
}

