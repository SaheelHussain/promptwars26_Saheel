import type { LearningActivity, OpportunityItem, RoleId, SkillDefinition } from './types';

export const ROLES: Record<
  RoleId,
  {
    id: RoleId;
    title: string;
    shortTitle: string;
    tagline: string;
    experimentTitle: string;
    experimentDuration: string;
  }
> = {
  data_analyst: {
    id: 'data_analyst',
    title: 'Data Analyst',
    shortTitle: 'Data Analyst',
    tagline: 'Turn messy user behavior logs into clear diagnoses and measurable decisions.',
    experimentTitle: 'Diagnose the CampusFest Registration Funnel',
    experimentDuration: '7 min',
  },
  ux_designer: {
    id: 'ux_designer',
    title: 'UX Designer',
    shortTitle: 'UX Designer',
    tagline: 'Spot user friction in real interfaces and design clear, prioritized fixes.',
    experimentTitle: 'Redesign the CampusFest Registration Flow',
    experimentDuration: '8 min',
  },
};

export const SKILLS: SkillDefinition[] = [
  {
    id: 'problem_framing',
    name: 'Evidence-based problem framing',
    roles: ['data_analyst', 'ux_designer'],
    summary: 'Connecting observed user behavior to a clear, testable problem statement.',
    transferableNote: 'Carries directly between Data Analysis and UX Design.',
    defaultNextGap: 'Quantifying impact before jumping to solutions',
  },
  {
    id: 'tradeoff_communication',
    name: 'Prioritization & trade-offs',
    roles: ['data_analyst', 'ux_designer'],
    summary: 'Weighing engineering cost, data limits, or user friction when choosing next steps.',
    transferableNote: 'Carries directly between Data Analysis and UX Design.',
    defaultNextGap: 'Stating explicit risks of what you chose not to fix first',
  },
  {
    id: 'funnel_calculation',
    name: 'Funnel & conversion calculation',
    roles: ['data_analyst'],
    summary: 'Computing stage-to-stage drop-off rates and end-to-end conversion accurately.',
    defaultNextGap: 'Segmenting conversion rates across device cohorts',
  },
  {
    id: 'data_interpretation',
    name: 'Data interpretation',
    roles: ['data_analyst'],
    summary: 'Explaining what funnel and cohort numbers imply about real user behavior.',
    defaultNextGap: 'Distinguishing correlation from causation across channels',
  },
  {
    id: 'assumption_checking',
    name: 'Unsupported assumption checking',
    roles: ['data_analyst'],
    summary: 'Identifying confounding variables instead of over-claiming from surface metrics.',
    defaultNextGap: 'Proposing a controlled follow-up check to isolate device vs. channel effects',
  },
  {
    id: 'sql_querying',
    name: 'SQL funnel querying',
    roles: ['data_analyst'],
    summary: 'Writing grouped aggregations and cohort filters on event tables.',
    defaultNextGap: 'Filtering event timestamps into ordered funnel steps with SQL CTEs',
  },
  {
    id: 'interface_evaluation',
    name: 'Interface evaluation',
    roles: ['ux_designer'],
    summary: 'Auditing real screens for clarity, hierarchy, error recovery, and cognitive load.',
    defaultNextGap: 'Evaluating form error recovery and microcopy clarity',
  },
  {
    id: 'user_flow_mapping',
    name: 'User flow & friction mapping',
    roles: ['ux_designer'],
    summary: 'Tracing where mandatory gates or misplaced steps interrupt user momentum.',
    defaultNextGap: 'Restructuring authentication timing around user value',
  },
  {
    id: 'accessible_mobile_ui',
    name: 'Accessible mobile form design',
    roles: ['ux_designer'],
    summary: 'Designing touch-friendly targets, clear labels, and low-friction mobile layouts.',
    defaultNextGap: 'Meeting 44px touch targets and single-column mobile hierarchy',
  },
  {
    id: 'usability_testing',
    name: '5-user usability validation',
    roles: ['ux_designer'],
    summary: 'Running short task-based tests with peers to verify a redesign actually works.',
    defaultNextGap: 'Writing non-leading usability test tasks for student volunteers',
  },
];

export const ACTIVITIES: LearningActivity[] = [
  // Data Analyst Path
  {
    id: 'da_experiment_funnel',
    title: 'Complete CampusFest Funnel Diagnosis',
    roleId: 'data_analyst',
    skillId: 'funnel_calculation',
    estimatedHours: 1,
    prerequisites: [],
    type: 'experiment',
    isCore: true,
    description: 'Compute stage drop-offs, overall conversion, and mobile gap on the college registration dataset.',
    deliverable: 'Verified funnel math + written root-cause explanation',
  },
  {
    id: 'da_interpretation_drill',
    title: 'Separate Device Confounders from Channel Quality',
    roleId: 'data_analyst',
    skillId: 'assumption_checking',
    estimatedHours: 2,
    prerequisites: ['da_experiment_funnel'],
    type: 'practice',
    isCore: true,
    description: 'Cross-tabulate Instagram vs. Email traffic by device type to avoid false channel conclusions.',
    deliverable: 'Short 2x2 cohort comparison memo',
  },
  {
    id: 'da_sql_cohort',
    title: 'Introduction to SQL Funnel Filtering',
    roleId: 'data_analyst',
    skillId: 'sql_querying',
    estimatedHours: 4,
    prerequisites: ['da_experiment_funnel'],
    type: 'practice',
    isCore: true,
    description: 'Query raw event logs using WHERE, GROUP BY, and CASE statements to reproduce the funnel.',
    deliverable: '3 working SQL queries on sample event logs',
  },
  {
    id: 'da_framing_memo',
    title: 'Write a 1-Page Stakeholder Recommendation Brief',
    roleId: 'data_analyst',
    skillId: 'problem_framing',
    estimatedHours: 2,
    prerequisites: ['da_interpretation_drill'],
    type: 'project',
    isCore: true,
    description: 'Translate your funnel findings into a measurable hypothesis for the Student Activities Office.',
    deliverable: '1-page decision memo with baseline metrics',
  },
  {
    id: 'da_tradeoff_ab',
    title: 'Design a Low-Cost Registration Fix Test',
    roleId: 'data_analyst',
    skillId: 'tradeoff_communication',
    estimatedHours: 3,
    prerequisites: ['da_framing_memo', 'da_sql_cohort'],
    type: 'project',
    isCore: false,
    description: 'Define success metrics, guardrails, and sample size tradeoffs for testing guest checkout.',
    deliverable: 'Experiment scorecard & tradeoff table',
  },

  // UX Designer Path
  {
    id: 'ux_experiment_audit',
    title: 'Complete CampusFest Registration Screen Audit',
    roleId: 'ux_designer',
    skillId: 'interface_evaluation',
    estimatedHours: 1,
    prerequisites: [],
    type: 'experiment',
    isCore: true,
    description: 'Inspect the live registration prototype, identify friction points, and propose prioritized changes.',
    deliverable: 'Prioritized UX issue audit + tradeoff rationale',
  },
  {
    id: 'ux_flow_restructure',
    title: 'Map the Guest-First Registration Flow',
    roleId: 'ux_designer',
    skillId: 'user_flow_mapping',
    estimatedHours: 2,
    prerequisites: ['ux_experiment_audit'],
    type: 'practice',
    isCore: true,
    description: 'Reorder steps so students see seat availability and claim a spot before creating an account.',
    deliverable: 'Before/after user flow diagram',
  },
  {
    id: 'ux_mobile_wireframe',
    title: 'Redesign Mobile Form Inputs & Error States',
    roleId: 'ux_designer',
    skillId: 'accessible_mobile_ui',
    estimatedHours: 3,
    prerequisites: ['ux_flow_restructure'],
    type: 'project',
    isCore: true,
    description: 'Cut optional fields, size touch targets to 44px+, and rewrite vague validation errors.',
    deliverable: 'Annotated 2-screen mobile registration mockup',
  },
  {
    id: 'ux_framing_pitch',
    title: 'Frame Design Tradeoffs for Campus Developers',
    roleId: 'ux_designer',
    skillId: 'tradeoff_communication',
    estimatedHours: 2,
    prerequisites: ['ux_experiment_audit'],
    type: 'practice',
    isCore: true,
    description: 'Document what can ship in week one (copy + field removal) vs. sprint two (SSO deferral).',
    deliverable: '2-tier implementation scope brief',
  },
  {
    id: 'ux_peer_test',
    title: 'Run 3 Quick Corridor Usability Checks',
    roleId: 'ux_designer',
    skillId: 'usability_testing',
    estimatedHours: 3,
    prerequisites: ['ux_mobile_wireframe'],
    type: 'project',
    isCore: false,
    description: 'Observe 3 classmates completing your redesigned registration screen on their phones.',
    deliverable: '3-session observation log & revision notes',
  },
];

export const ANALYST_SCENARIO_DATA = {
  title: 'CampusFest Fall Mixer — 7-Day Registration Funnel',
  dateRange: 'Oct 14 – Oct 20',
  context:
    'Students click event links from campus Instagram stories, the weekly newsletter, or dining hall QR posters. Out of 2,400 landing-page visits this week, only 342 students completed registration.',
  funnelStages: [
    {
      stage: '1. Landing Page Viewed',
      users: 2400,
      lostFromPrev: 0,
      stepDropPct: 0,
      cumulativePct: 100.0,
    },
    {
      stage: '2. Event Details Expanded',
      users: 1800,
      lostFromPrev: 600,
      stepDropPct: 25.0,
      cumulativePct: 75.0,
    },
    {
      stage: '3. Mandatory Account Gate',
      users: 1180,
      lostFromPrev: 620,
      stepDropPct: 34.4,
      cumulativePct: 49.2,
    },
    {
      stage: '4. Dietary & Club Info Form',
      users: 496,
      lostFromPrev: 684,
      stepDropPct: 58.0,
      cumulativePct: 20.7,
    },
    {
      stage: '5. Confirmation Submitted',
      users: 342,
      lostFromPrev: 154,
      stepDropPct: 31.0,
      cumulativePct: 14.25,
    },
  ],
  deviceBreakdown: [
    { device: 'Mobile', landingUsers: 1580, completedUsers: 142, completionPct: 9.0 },
    { device: 'Desktop', landingUsers: 820, completedUsers: 200, completionPct: 24.4 },
  ],
  channelBreakdown: [
    {
      channel: 'Instagram Story Link',
      landingUsers: 1120,
      completedUsers: 98,
      completionPct: 8.8,
      mobileSharePct: 92,
    },
    {
      channel: 'Campus Email Newsletter',
      landingUsers: 780,
      completedUsers: 172,
      completionPct: 22.1,
      mobileSharePct: 26,
    },
    {
      channel: 'Dining Hall QR Poster',
      landingUsers: 500,
      completedUsers: 72,
      completionPct: 14.4,
      mobileSharePct: 100,
    },
  ],
};

export const UX_FRICTION_POINTS = [
  {
    id: 'forced_sso',
    label: 'Forced university SSO & password reset before showing ticket availability or schedule',
  },
  {
    id: 'nine_fields',
    label: '9 required form fields (including Student ID, advisor name, and emergency phone) on one screen',
  },
  {
    id: 'tiny_mobile_targets',
    label: 'Cramped 28px mobile buttons and horizontal two-column inputs that clip on phones',
  },
  {
    id: 'vague_errors',
    label: 'Generic "Invalid submission (Err 402)" banner that clears filled fields on retry',
  },
  {
    id: 'buried_details',
    label: 'Event date, location, and remaining spots hidden behind a collapsed "Read More" link',
  },
];

export const OPPORTUNITIES: OpportunityItem[] = [
  {
    id: 'opp_campus_analytics_fellow',
    title: 'Student Affairs Data Analytics Fellow',
    organization: 'University Student Union (Demo Campus Role)',
    roleId: 'data_analyst',
    listingType: 'Demo Listing',
    locationOrFormat: 'On-campus · Hybrid',
    timeCommitment: '6 hrs/week · Spring Term',
    url: 'https://forage.com',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['funnel_calculation', 'data_interpretation', 'assumption_checking', 'sql_querying'],
    summary: 'Analyze campus event turnout, dining traffic, and club retention to guide student programming.',
  },
  {
    id: 'opp_civic_ux_clinic',
    title: 'Campus Digital Services UX Clinic',
    organization: 'Student Design Collective (Demo Campus Role)',
    roleId: 'ux_designer',
    listingType: 'Demo Listing',
    locationOrFormat: 'On-campus Studio',
    timeCommitment: '5 hrs/week · 10 Weeks',
    url: 'https://roadmap.sh/ux-design',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['interface_evaluation', 'user_flow_mapping', 'accessible_mobile_ui', 'tradeoff_communication'],
    summary: 'Partner with campus clubs to audit event registration, room booking, and mobile orientation tools.',
  },
  {
    id: 'opp_forage_data',
    title: 'Intro to Product & Funnel Analytics Simulation',
    organization: 'Forage Open Access Simulations',
    roleId: 'data_analyst',
    listingType: 'External Resource',
    locationOrFormat: 'Remote · Self-paced',
    timeCommitment: '3–4 hrs total',
    url: 'https://www.theforage.com/simulations?careers=data',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['funnel_calculation', 'data_interpretation', 'problem_framing'],
    summary: 'Practice diagnosing user drop-off and presenting findings to product leads in an open virtual brief.',
  },
  {
    id: 'opp_ux_heuristics',
    title: 'Nielsen Norman 10 Usability Heuristics Workbook',
    organization: 'Nielsen Norman Group',
    roleId: 'ux_designer',
    listingType: 'External Resource',
    locationOrFormat: 'Online Guide · Free',
    timeCommitment: '2 hrs reading + audit',
    url: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['interface_evaluation', 'problem_framing', 'usability_testing'],
    summary: 'Reference guide for sharpening screen audits, error prevention, and recognition-over-recall critiques.',
  },
  {
    id: 'opp_product_ops_intern',
    title: 'Summer Product Operations & Research Intern',
    organization: 'CivicBridge EdTech (Demo Listing)',
    roleId: 'ux_designer',
    listingType: 'Demo Listing',
    locationOrFormat: 'Remote · Paid Internship',
    timeCommitment: '35 hrs/week · Summer',
    url: 'https://www.theforage.com',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['problem_framing', 'tradeoff_communication', 'interface_evaluation', 'usability_testing'],
    summary: 'Blend lightweight funnel data with 5-user usability interviews to improve college enrollment tools.',
  },
];

export const SKILL_BY_ID: Record<string, SkillDefinition> = Object.fromEntries(
  SKILLS.map((s) => [s.id, s])
);
