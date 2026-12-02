import type {
  CareerStage,
  LearningActivity,
  OpportunityItem,
  RoleId,
  SkillDefinition,
} from './types';

export const CAREER_STAGES: {
  id: CareerStage;
  label: string;
  shortLabel: string;
  subtitle: string;
  guidanceNote: string;
}[] = [
  {
    id: 'class_10',
    label: 'Class 10',
    shortLabel: 'Class 10',
    subtitle: 'Early curiosity & stream discovery',
    guidanceNote: 'Focus on short 5-minute work tastes and curiosity signals with zero pressure.',
  },
  {
    id: 'intermediate',
    label: 'Intermediate (11–12)',
    shortLabel: 'Intermediate',
    subtitle: 'Pre-college direction & core habits',
    guidanceNote: 'Test real day-in-the-life tasks before committing to a college major or degree track.',
  },
  {
    id: 'college',
    label: 'College',
    shortLabel: 'College',
    subtitle: 'Build verified proof alongside classes',
    guidanceNote: 'Balance semester workload with verifiable mini-projects and cross-role exploration.',
  },
  {
    id: 'internship',
    label: 'Internship Ready',
    shortLabel: 'Internship',
    subtitle: 'Close selection gaps & ship portfolio proof',
    guidanceNote: 'Prioritize core skills, portfolio artifacts, and selection interview prep.',
  },
  {
    id: 'dream_job',
    label: 'Dream Job Launch',
    shortLabel: 'Dream Job',
    subtitle: 'Targeted role readiness & interview defense',
    guidanceNote: 'Translate verified work into crisp case studies and role-ready talking points.',
  },
];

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
  software_engineer: {
    id: 'software_engineer',
    title: 'Software Engineer',
    shortTitle: 'Software Eng',
    tagline: 'Debug failing API flows, preserve user state on retries, and harden mobile payloads.',
    experimentTitle: 'Fix the Broken CampusFest RSVP Backend & Form State',
    experimentDuration: '8 min',
  },
  product_manager: {
    id: 'product_manager',
    title: 'Product Manager',
    shortTitle: 'Product Mgr',
    tagline: 'Align data, UX, and engineering tradeoffs to ship the highest-impact fix on time.',
    experimentTitle: 'Lead the 48-Hour CampusFest Turnaround Plan',
    experimentDuration: '8 min',
  },
};

export const SKILLS: SkillDefinition[] = [
  {
    id: 'problem_framing',
    name: 'Evidence-based problem framing',
    roles: ['data_analyst', 'ux_designer', 'software_engineer', 'product_manager'],
    summary: 'Connecting observed user behavior to a clear, testable problem statement.',
    transferableNote: 'Carries directly across Data, UX, Engineering, and Product.',
    defaultNextGap: 'Quantifying impact before jumping to solutions',
  },
  {
    id: 'tradeoff_communication',
    name: 'Prioritization & trade-offs',
    roles: ['data_analyst', 'ux_designer', 'software_engineer', 'product_manager'],
    summary: 'Weighing engineering cost, data limits, or user friction when choosing next steps.',
    transferableNote: 'Carries directly across Data, UX, Engineering, and Product.',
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
    roles: ['data_analyst', 'product_manager'],
    summary: 'Explaining what funnel and cohort numbers imply about real user behavior.',
    transferableNote: 'Shared between Data Analysis and Product Management.',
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
    roles: ['ux_designer', 'product_manager'],
    summary: 'Tracing where mandatory gates or misplaced steps interrupt user momentum.',
    transferableNote: 'Shared between UX Design and Product Management.',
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
  {
    id: 'api_debugging',
    name: 'API & payload debugging',
    roles: ['software_engineer'],
    summary: 'Tracing HTTP error codes, schema mismatches, and slow mobile network timeouts.',
    defaultNextGap: 'Returning structured field-level validation errors instead of generic 402s',
  },
  {
    id: 'form_state_resilience',
    name: 'Resilient client state & retries',
    roles: ['software_engineer'],
    summary: 'Preserving user input on failed requests and preventing duplicate submissions.',
    defaultNextGap: 'Persisting draft RSVP state locally and using idempotency keys on submit',
  },
  {
    id: 'validation_testing',
    name: 'Automated integration testing',
    roles: ['software_engineer'],
    summary: 'Writing edge-case tests for mobile viewports, slow 3G retries, and partial payloads.',
    defaultNextGap: 'Adding automated tests for validation failures and token expiry',
  },
  {
    id: 'sprint_prioritization',
    name: 'Sprint scoping & sequencing',
    roles: ['product_manager'],
    summary: 'Cutting non-critical scope to ship measurable conversion fixes under tight deadlines.',
    defaultNextGap: 'Separating Day-1 quick wins from Sprint-2 architectural changes',
  },
  {
    id: 'metric_definition',
    name: 'Success & guardrail metrics',
    roles: ['product_manager'],
    summary: 'Pairing a primary conversion target with anti-abuse and quality guardrails.',
    defaultNextGap: 'Defining duplicate-RSVP guardrails alongside completion rate lift',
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
    resources: [
      {
        title: 'Simpson’s Paradox & Confounding in Product Funnels',
        provider: 'Khan Academy / StatQuest',
        url: 'https://www.khanacademy.org/math/statistics-probability',
        cost: 'free',
        duration: '25 min',
      },
      {
        title: 'Cohort & Segmentation Analysis Guide',
        provider: 'Mode Analytics SQL School',
        url: 'https://mode.com/sql-tutorial/',
        cost: 'free',
        duration: '35 min',
      },
    ],
    knowledgeCheck: {
      prompt:
        'Instagram converts at 8.8% while Email converts at 22.1%. 92% of Instagram clicks are on Mobile (which converts at 9.0% overall). What is the soundest analyst conclusion?',
      options: [
        'Pause Instagram promotion immediately because Instagram users are uninterested.',
        'Segment conversion by Device x Channel first—mobile friction likely drives most of Instagram’s low rate.',
        'Switch all Instagram links to QR posters because QR converts higher.',
      ],
      correctIndex: 1,
      explanation:
        'Because 92% of Instagram traffic is mobile, device type confounds channel performance. You must cross-tabulate before blaming the channel.',
    },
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
    resources: [
      {
        title: 'SQLBolt Interactive Select & Aggregation Lessons',
        provider: 'SQLBolt',
        url: 'https://sqlbolt.com/',
        cost: 'free',
        duration: '1.5 hrs',
      },
      {
        title: 'PGExercises: Aggregation & Conditional Counts',
        provider: 'PGExercises',
        url: 'https://pgexercises.com/',
        cost: 'free',
        duration: '1 hr',
      },
    ],
    knowledgeCheck: {
      prompt:
        'Which SQL pattern counts unique students who reached Step 3 vs. Step 5 inside a single GROUP BY device query?',
      options: [
        'COUNT(DISTINCT CASE WHEN step = 3 THEN user_id END)',
        'SUM(step = 3) / COUNT(*)',
        'WHERE step = 3 AND step = 5',
      ],
      correctIndex: 0,
      explanation:
        'Conditional COUNT(DISTINCT CASE WHEN ...) avoids double-counting retries and handles multi-step funnels cleanly in one pass.',
    },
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
    isShowcaseProject: true,
    description: 'Translate your funnel findings into a measurable hypothesis for the Student Activities Office.',
    deliverable: '1-page decision memo with baseline metrics',
    resources: [
      {
        title: 'How to Structure a One-Page Analytics Decision Memo',
        provider: 'Locally Optimistic',
        url: 'https://locallyoptimistic.com/',
        cost: 'free',
        duration: '20 min',
      },
    ],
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
    isShowcaseProject: true,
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
    resources: [
      {
        title: 'Gradual Engagement & Deferred Sign-Up Patterns',
        provider: 'Nielsen Norman Group',
        url: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
        cost: 'free',
        duration: '25 min',
      },
    ],
    knowledgeCheck: {
      prompt:
        'Why does moving account creation AFTER seat confirmation reduce drop-off on mobile?',
      options: [
        'It eliminates the password field from the database entirely.',
        'It demonstrates event value first and lowers perceived effort before asking for commitment.',
        'It makes the screen visually darker.',
      ],
      correctIndex: 1,
      explanation:
        'Gradual engagement lets users verify the event time/seats and build momentum before facing authentication friction.',
    },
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
    isShowcaseProject: true,
    description: 'Cut optional fields, size touch targets to 44px+, and rewrite vague validation errors.',
    deliverable: 'Annotated 2-screen mobile registration mockup',
    resources: [
      {
        title: 'WCAG Mobile Touch Target & Form Error Guidelines',
        provider: 'W3C WAI',
        url: 'https://www.w3.org/WAI/tutorials/forms/',
        cost: 'free',
        duration: '30 min',
      },
    ],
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
    knowledgeCheck: {
      prompt:
        'If engineering only has 4 hours before Friday, which design tradeoff is strongest?',
      options: [
        'Demand a full custom SSO rewrite and delay launch two weeks.',
        'Ship inline error preservation + 3-field simplification immediately, and schedule SSO deferral for Sprint 2.',
        'Remove all form labels to save vertical space.',
      ],
      correctIndex: 1,
      explanation:
        'Tiering quick high-ROI fixes ahead of heavier auth changes delivers measurable lift without missing the event window.',
    },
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
    isShowcaseProject: true,
    description: 'Observe 3 classmates completing your redesigned registration screen on their phones.',
    deliverable: '3-session observation log & revision notes',
  },

  // Software Engineer Path
  {
    id: 'swe_experiment_debug',
    title: 'Debug CampusFest RSVP API & State Loss',
    roleId: 'software_engineer',
    skillId: 'api_debugging',
    estimatedHours: 1,
    prerequisites: [],
    type: 'experiment',
    isCore: true,
    description: 'Inspect the failing registration handler, identify why mobile retries wipe state, and propose a clean fix.',
    deliverable: 'Root-cause diagnosis + API & client state plan',
  },
  {
    id: 'swe_state_resilience',
    title: 'Implement Optimistic Draft Persistence & Idempotency',
    roleId: 'software_engineer',
    skillId: 'form_state_resilience',
    estimatedHours: 2,
    prerequisites: ['swe_experiment_debug'],
    type: 'practice',
    isCore: true,
    description: 'Ensure mobile 3G timeouts never erase form inputs or create duplicate registrations on retry.',
    deliverable: 'Draft recovery + idempotency key flow',
    resources: [
      {
        title: 'MDN: Client-side Form Validation & Recovery',
        provider: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Learn/Forms/Form_validation',
        cost: 'free',
        duration: '30 min',
      },
    ],
    knowledgeCheck: {
      prompt:
        'A student taps "Submit RSVP" twice on spotty campus Wi-Fi. Which server pattern prevents duplicate seat bookings?',
      options: [
        'Disable JavaScript on the page.',
        'Require a client-generated idempotency key per RSVP attempt and enforce a unique (eventId, email) constraint.',
        'Return HTTP 200 before checking the database.',
      ],
      correctIndex: 1,
      explanation:
        'Combining an idempotency key with a database uniqueness constraint safely handles retries without duplicate records.',
    },
  },
  {
    id: 'swe_api_refactor',
    title: 'Refactor Registration Endpoint with Structured Field Errors',
    roleId: 'software_engineer',
    skillId: 'validation_testing',
    estimatedHours: 3,
    prerequisites: ['swe_state_resilience'],
    type: 'project',
    isCore: true,
    isShowcaseProject: true,
    description: 'Replace generic 402 errors with HTTP 422 field-level JSON errors and integration tests.',
    deliverable: 'Typed validation schema + 4 passing edge-case tests',
    resources: [
      {
        title: 'HTTP Status Codes & REST Validation Best Practices',
        provider: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/422',
        cost: 'free',
        duration: '20 min',
      },
    ],
  },
  {
    id: 'swe_framing_rfc',
    title: 'Write a Short Technical RFC for Guest-to-SSO Linking',
    roleId: 'software_engineer',
    skillId: 'problem_framing',
    estimatedHours: 2,
    prerequisites: ['swe_experiment_debug'],
    type: 'practice',
    isCore: true,
    description: 'Document how guest RSVPs map cleanly to university NetIDs after ticket confirmation.',
    deliverable: '1-page engineering RFC with edge-case table',
    knowledgeCheck: {
      prompt:
        'Why should a guest RSVP still verify email ownership asynchronously?',
      options: [
        'To block mistyped emails from reserving scarce seats and link later to campus SSO.',
        'Because JSON cannot store email strings.',
        'To force users to download a native app.',
      ],
      correctIndex: 0,
      explanation:
        'Magic-link or post-RSVP verification prevents typos/spam from locking seats while keeping the initial signup frictionless.',
    },
  },
  {
    id: 'swe_perf_audit',
    title: 'Ship a Mobile 3G Latency & Touch-Target PR',
    roleId: 'software_engineer',
    skillId: 'tradeoff_communication',
    estimatedHours: 3,
    prerequisites: ['swe_api_refactor'],
    type: 'project',
    isCore: false,
    isShowcaseProject: true,
    description: 'Trim blocking bundle scripts, verify 44px form controls, and document rollout tradeoffs.',
    deliverable: 'Before/after Lighthouse & payload PR summary',
  },

  // Product Manager Path
  {
    id: 'pm_experiment_turnaround',
    title: 'Lead the 48-Hour CampusFest Turnaround Plan',
    roleId: 'product_manager',
    skillId: 'sprint_prioritization',
    estimatedHours: 1,
    prerequisites: [],
    type: 'experiment',
    isCore: true,
    description: 'Synthesize funnel drop-offs and UI friction to scope what ships before Friday.',
    deliverable: 'Prioritized sprint plan + success & guardrail metrics',
  },
  {
    id: 'pm_metric_tree',
    title: 'Define North-Star & Guardrail Metrics for RSVP v2',
    roleId: 'product_manager',
    skillId: 'metric_definition',
    estimatedHours: 2,
    prerequisites: ['pm_experiment_turnaround'],
    type: 'practice',
    isCore: true,
    description: 'Pair mobile completion rate with duplicate-RSVP rate and advisor-info recovery rate.',
    deliverable: 'KPI & guardrail metric tree',
    resources: [
      {
        title: 'Choosing Guardrail Metrics for Product Experiments',
        provider: 'Lenny’s Podcast / Reforge Notes',
        url: 'https://www.lennysnewsletter.com/',
        cost: 'free',
        duration: '25 min',
      },
    ],
    knowledgeCheck: {
      prompt:
        'If your primary goal is raising Mobile RSVP Completion from 9% to 22%, what is the best guardrail metric?',
      options: [
        'Total Instagram story views.',
        'Duplicate/invalid email RSVP rate and actual event check-in show-up rate.',
        'Number of CSS lines written.',
      ],
      correctIndex: 1,
      explanation:
        'Removing gates makes signing up easier, so you must guard against fake/duplicate RSVPs hurting real attendance quality.',
    },
  },
  {
    id: 'pm_flow_spec',
    title: 'Write a Crisp PRD for Guest-First Mobile RSVP',
    roleId: 'product_manager',
    skillId: 'user_flow_mapping',
    estimatedHours: 2,
    prerequisites: ['pm_experiment_turnaround'],
    type: 'practice',
    isCore: true,
    description: 'Align UX and Engineering around acceptance criteria, error states, and deferred fields.',
    deliverable: '1-page PRD with user flow & edge cases',
    knowledgeCheck: {
      prompt:
        'Which acceptance criterion belongs in a high-clarity PRD for mobile form errors?',
      options: [
        '"Make errors look nicer."',
        '"On HTTP 422, preserve all valid input values, scroll to the first invalid field, and show inline guidance."',
        '"Add 5 extra required club questions."',
      ],
      correctIndex: 1,
      explanation:
        'Concrete, testable acceptance criteria eliminate ambiguity between design intent and engineering implementation.',
    },
  },
  {
    id: 'pm_stakeholder_brief',
    title: 'Present the Cross-Functional Launch Brief',
    roleId: 'product_manager',
    skillId: 'problem_framing',
    estimatedHours: 3,
    prerequisites: ['pm_metric_tree', 'pm_flow_spec'],
    type: 'project',
    isCore: true,
    isShowcaseProject: true,
    description: 'Combine funnel baselines, UX fixes, and dev effort estimates into an executive launch brief.',
    deliverable: 'Launch brief + 2-sprint roadmap',
  },
  {
    id: 'pm_postlaunch_review',
    title: 'Run a Simulated Post-Launch Experiment Readout',
    roleId: 'product_manager',
    skillId: 'data_interpretation',
    estimatedHours: 3,
    prerequisites: ['pm_stakeholder_brief'],
    type: 'project',
    isCore: false,
    isShowcaseProject: true,
    description: 'Interpret 7-day post-fix cohort numbers and decide whether to iterate or roll out campus-wide.',
    deliverable: 'Post-launch decision readout',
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

export const SWE_SCENARIO_ISSUES = [
  {
    id: 'generic_402',
    label: 'Backend returns HTTP 402 with generic text instead of HTTP 422 field-level validation JSON',
  },
  {
    id: 'state_wiped',
    label: 'Client handler calls form.reset() inside catch(err), erasing all 9 fields on any validation failure',
  },
  {
    id: 'no_idempotency',
    label: 'No idempotency key or disable-on-flight guard—double-taps on slow mobile 3G create duplicate failures',
  },
  {
    id: 'blocking_sso',
    label: 'Synchronous blocking SSO check runs before seat availability is even fetched',
  },
];

export const SWE_CODE_SNIPPET = `// POST /api/campusfest/rsvp (current buggy implementation)
app.post('/api/campusfest/rsvp', async (req, res) => {
  const ssoUser = await verifyUniversitySSO(req.headers.cookie); // 1.4s blocking call
  if (!ssoUser) return res.status(402).json({ error: 'Err 402' });

  const { name, studentId, major, advisorEmail, phone, dietary, club, essay } = req.body;
  if (!name || !studentId || !advisorEmail || !phone || !essay) {
    return res.status(402).json({ error: 'Invalid submission (Err 402)' });
  }
  await db.insert('rsvps', req.body); // No uniqueness check or idempotency key
  res.json({ ok: true });
});

// Client submit handler
async function submitRsvp(values) {
  try {
    await fetch('/api/campusfest/rsvp', { method: 'POST', body: JSON.stringify(values) });
  } catch (err) {
    form.reset(); // Wipes every field when request fails!
    showBanner('Invalid submission (Err 402). Please re-enter all fields.');
  }
}`;

export const PM_INITIATIVES = [
  {
    id: 'remove_sso_gate',
    label: 'Defer SSO to post-RSVP email confirmation (Est: 1.5 days eng)',
  },
  {
    id: 'trim_to_3_fields',
    label: 'Cut form from 9 required fields to Name, Campus Email & Dietary (Est: 3 hrs eng)',
  },
  {
    id: 'preserve_form_errors',
    label: 'Preserve form inputs + show inline field errors instead of Err 402 (Est: 4 hrs eng)',
  },
  {
    id: 'show_schedule_above_fold',
    label: 'Surface date, pavilion location & seats left above the fold (Est: 2 hrs eng)',
  },
  {
    id: 'custom_native_app',
    label: 'Build a native iOS/Android CampusFest check-in app (Est: 3 weeks eng)',
  },
];

export const OPPORTUNITIES: OpportunityItem[] = [
  // #5 Opportunities (Participate: Hackathons, Clinics, Sprints, Open Simulations)
  {
    id: 'opp_forage_data',
    title: 'Product & Funnel Analytics Open Simulation',
    organization: 'Forage Open Access',
    roleId: 'data_analyst',
    category: 'participation',
    listingType: 'External Resource',
    locationOrFormat: 'Remote · Self-paced',
    timeCommitment: '3–4 hrs total',
    weeklyHoursNeeded: 2,
    url: 'https://www.theforage.com/simulations?careers=data',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['funnel_calculation', 'data_interpretation', 'problem_framing'],
    summary: 'Practice diagnosing user drop-off and presenting findings to product leads in an open virtual brief.',
  },
  {
    id: 'opp_campus_ux_clinic',
    title: 'Weekend Campus Usability Audit Sprint',
    organization: 'Student Design Collective',
    roleId: 'ux_designer',
    category: 'participation',
    listingType: 'Hackathon / Sprint',
    locationOrFormat: 'On-campus Studio · Hybrid',
    timeCommitment: '4 hrs/week · 4 Weeks',
    weeklyHoursNeeded: 4,
    url: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['interface_evaluation', 'user_flow_mapping', 'accessible_mobile_ui'],
    summary: 'Partner with campus clubs to audit event registration, room booking, and mobile orientation tools.',
  },
  {
    id: 'opp_oss_bug_sprint',
    title: 'Campus Open-Source Form Resilience Sprint',
    organization: 'University Dev Guild',
    roleId: 'software_engineer',
    category: 'participation',
    listingType: 'Hackathon / Sprint',
    locationOrFormat: 'GitHub · Remote / Campus',
    timeCommitment: '3 hrs/week · Weekend',
    weeklyHoursNeeded: 3,
    url: 'https://roadmap.sh/backend',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['api_debugging', 'form_state_resilience', 'validation_testing'],
    summary: 'Ship accessible error recovery, idempotent form APIs, and integration tests for student club sites.',
  },
  {
    id: 'opp_pm_case_jam',
    title: '48-Hour Campus Product Teardown Jam',
    organization: 'Product Builders Chapter',
    roleId: 'product_manager',
    category: 'participation',
    listingType: 'Hackathon / Sprint',
    locationOrFormat: 'On-campus · Team of 3',
    timeCommitment: '5 hrs total · Weekend',
    weeklyHoursNeeded: 5,
    url: 'https://www.lennysnewsletter.com/',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['sprint_prioritization', 'metric_definition', 'problem_framing'],
    summary: 'Diagnose a live campus tool, scope a 1-sprint turnaround, and pitch tradeoffs to student engineers.',
  },

  // #7 Internships & Jobs (Selection Readiness & Career Placement)
  {
    id: 'opp_campus_analytics_fellow',
    title: 'Student Affairs Data Analytics Intern',
    organization: 'University Student Union',
    roleId: 'data_analyst',
    category: 'internship_job',
    listingType: 'Campus Fellowship',
    locationOrFormat: 'On-campus · Paid',
    timeCommitment: '8 hrs/week · Spring Term',
    weeklyHoursNeeded: 8,
    url: 'https://www.theforage.com/simulations?careers=data',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['funnel_calculation', 'data_interpretation', 'assumption_checking', 'sql_querying'],
    summary: 'Analyze campus event turnout, dining traffic, and club retention to guide student programming.',
    selectionFocus: 'Expect a live funnel breakdown and a SQL cohort-filtering question avoiding confounding traps.',
  },
  {
    id: 'opp_product_ops_intern',
    title: 'Summer UX & Product Research Intern',
    organization: 'CivicBridge EdTech',
    roleId: 'ux_designer',
    category: 'internship_job',
    listingType: 'Internship / Role',
    locationOrFormat: 'Remote · Paid Internship',
    timeCommitment: '35 hrs/week · Summer',
    weeklyHoursNeeded: 10,
    url: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['problem_framing', 'tradeoff_communication', 'interface_evaluation', 'usability_testing'],
    summary: 'Blend lightweight funnel data with 5-user usability interviews to improve college enrollment tools.',
    selectionFocus: 'Portfolio walkthrough defending what you cut vs. kept under engineering deadlines.',
  },
  {
    id: 'opp_swe_fullstack_intern',
    title: 'Junior Full-Stack Product Engineering Intern',
    organization: 'CampusStack Labs',
    roleId: 'software_engineer',
    category: 'internship_job',
    listingType: 'Internship / Role',
    locationOrFormat: 'Hybrid · Paid Internship',
    timeCommitment: '20 hrs/week · Summer',
    weeklyHoursNeeded: 8,
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/422',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['api_debugging', 'form_state_resilience', 'validation_testing', 'tradeoff_communication'],
    summary: 'Harden student-facing APIs, eliminate silent form failures, and ship automated endpoint tests.',
    selectionFocus: 'Debugging exercise on idempotency, structured validation responses, and retry safety.',
  },
  {
    id: 'opp_apm_intern',
    title: 'Associate Product Manager Intern',
    organization: 'EduFlow Systems',
    roleId: 'product_manager',
    category: 'internship_job',
    listingType: 'Internship / Role',
    locationOrFormat: 'Remote · Paid Internship',
    timeCommitment: '30 hrs/week · Summer',
    weeklyHoursNeeded: 10,
    url: 'https://www.lennysnewsletter.com/',
    linkCheckedAt: 'Dec 2, 2026',
    requiredSkillIds: ['sprint_prioritization', 'metric_definition', 'user_flow_mapping', 'data_interpretation'],
    summary: 'Own mobile onboarding conversion metrics and coordinate weekly UX + engineering ship cycles.',
    selectionFocus: 'Product sense case: defining a primary metric, guardrail metric, and 48-hour scope cut.',
  },
];

export const SKILL_BY_ID: Record<string, SkillDefinition> = Object.fromEntries(
  SKILLS.map((s) => [s.id, s])
);
