import {
  LearningActivity,
  OpportunityItem,
  RoleId,
  SkillDefinition,
} from "@/lib/types";

export const ROLES: Record<
  RoleId,
  {
    id: RoleId;
    title: string;
    tagline: string;
    experimentTitle: string;
    experimentDuration: string;
    requiredSkillIds: string[];
  }
> = {
  "data-analyst": {
    id: "data-analyst",
    title: "Data Analyst",
    tagline: "Turn messy behavioural data into clear, testable decisions.",
    experimentTitle: "Diagnose the Registration Drop-Off Dataset",
    experimentDuration: "6–8 min",
    requiredSkillIds: [
      "problem-framing",
      "user-journey-analysis",
      "funnel-metrics",
      "data-interpretation",
      "sql-querying",
      "experiment-design",
      "stakeholder-communication",
    ],
  },
  "ux-designer": {
    id: "ux-designer",
    title: "UX Designer",
    tagline: "Spot friction in real flows and design simpler, usable paths.",
    experimentTitle: "Audit & Redesign the Registration Screen",
    experimentDuration: "6–8 min",
    requiredSkillIds: [
      "problem-framing",
      "user-journey-analysis",
      "interface-evaluation",
      "usability-prioritization",
      "wireframing-flows",
      "stakeholder-communication",
    ],
  },
};

export const SKILLS: SkillDefinition[] = [
  {
    id: "problem-framing",
    name: "Evidence-based problem framing",
    category: "shared",
    description:
      "Defining a user or business problem from observed behaviour rather than guesswork.",
    nextGapDefault:
      "Practice stating a falsifiable hypothesis before proposing a fix.",
  },
  {
    id: "user-journey-analysis",
    name: "User drop-off & journey reasoning",
    category: "shared",
    description:
      "Tracing where people abandon a multi-step flow and identifying likely friction.",
    nextGapDefault:
      "Compare desktop vs. mobile journeys to isolate device-specific friction.",
  },
  {
    id: "stakeholder-communication",
    name: "Concise recommendation writing",
    category: "shared",
    description:
      "Summarizing findings, tradeoffs, and next steps clearly for a team.",
    nextGapDefault:
      "Include one concrete metric or success signal for every recommendation.",
  },
  {
    id: "funnel-metrics",
    name: "Funnel & conversion math",
    category: "data-analyst",
    description:
      "Computing step-by-step drop-off counts, rates, and overall conversion accurately.",
    nextGapDefault:
      "Segment conversion rates by device and cohort rather than overall averages.",
  },
  {
    id: "data-interpretation",
    name: "Data interpretation",
    category: "data-analyst",
    description:
      "Explaining what a dataset shows without overclaiming causation.",
    nextGapDefault:
      "Distinguish correlation from causation by naming what data is still missing.",
  },
  {
    id: "sql-querying",
    name: "SQL querying & filtering",
    category: "data-analyst",
    description:
      "Writing SELECT, WHERE, GROUP BY, and JOIN queries to extract funnel cohorts.",
    nextGapDefault:
      "Write a grouped query to compare completion rates across event categories.",
  },
  {
    id: "experiment-design",
    name: "A/B & hypothesis testing",
    category: "data-analyst",
    description:
      "Designing a controlled test to verify whether a product fix improves conversion.",
    nextGapDefault:
      "Define primary metric, guardrail metric, and minimum sample size.",
  },
  {
    id: "interface-evaluation",
    name: "Interface evaluation & heuristics",
    category: "ux-designer",
    description:
      "Spotting usability violations, unclear feedback, and unnecessary cognitive load.",
    nextGapDefault:
      "Audit error states and accessibility contrast alongside layout.",
  },
  {
    id: "usability-prioritization",
    name: "Usability prioritization & tradeoffs",
    category: "ux-designer",
    description:
      "Ranking fixes by user impact vs. implementation effort and naming tradeoffs.",
    nextGapDefault:
      "Explicitly weigh security/data-collection needs against friction reduction.",
  },
  {
    id: "wireframing-flows",
    name: "Registration flow redesign",
    category: "ux-designer",
    description:
      "Structuring a multi-step flow with progressive disclosure and clear defaults.",
    nextGapDefault:
      "Sketch a 2-step mobile-first checkout/registration prototype.",
  },
];

export const ACTIVITIES: LearningActivity[] = [
  {
    id: "act-problem-framing",
    title: "Problem Framing from User Evidence",
    role: "shared",
    skillIds: ["problem-framing", "user-journey-analysis"],
    hours: 2,
    prerequisites: [],
    resourceTitle: "Defining Measurable Product Problems",
    resourceProvider: "FORK Micro-Guide",
    resourceCost: "Free",
    description:
      "Learn how to separate observed symptoms from root causes before jumping to solutions.",
  },
  {
    id: "act-funnel-math",
    title: "Funnel Metrics & Cohort Segmentation",
    role: "data-analyst",
    skillIds: ["funnel-metrics", "data-interpretation"],
    hours: 3,
    prerequisites: ["act-problem-framing"],
    resourceTitle: "Practical Funnel Analysis for Web Products",
    resourceProvider: "Mode Analytics Guide",
    resourceCost: "Free",
    description:
      "Calculate step-level conversion, isolate mobile vs. desktop drop-off, and avoid Simpson's paradox.",
  },
  {
    id: "act-sql-basics",
    title: "SQL for Event & Funnel Queries",
    role: "data-analyst",
    skillIds: ["sql-querying"],
    hours: 5,
    prerequisites: ["act-funnel-math"],
    resourceTitle: "SQLBolt Interactive Lessons 1–12",
    resourceProvider: "SQLBolt",
    resourceCost: "Free",
    description:
      "Query registration logs with GROUP BY, CASE, and LEFT JOIN to build funnel tables yourself.",
  },
  {
    id: "act-ab-testing",
    title: "Hypothesis & A/B Test Design",
    role: "data-analyst",
    skillIds: ["experiment-design", "stakeholder-communication"],
    hours: 3,
    prerequisites: ["act-sql-basics"],
    resourceTitle: "Designing Reliable Product Experiments",
    resourceProvider: "FORK Case Lab",
    resourceCost: "Free",
    description:
      "Turn an observed drop-off into a testable A/B experiment with clear success and guardrail metrics.",
  },
  {
    id: "act-heuristics",
    title: "Interface Evaluation & Heuristic Audit",
    role: "ux-designer",
    skillIds: ["interface-evaluation"],
    hours: 3,
    prerequisites: ["act-problem-framing"],
    resourceTitle: "Nielsen's 10 Usability Heuristics in Practice",
    resourceProvider: "NN/g Summary",
    resourceCost: "Free",
    description:
      "Systematically evaluate forms, error messages, and visual hierarchy on real student apps.",
  },
  {
    id: "act-prioritization",
    title: "Prioritizing Fixes & Design Tradeoffs",
    role: "ux-designer",
    skillIds: ["usability-prioritization", "stakeholder-communication"],
    hours: 2,
    prerequisites: ["act-heuristics"],
    resourceTitle: "Impact vs. Effort for UX Teams",
    resourceProvider: "FORK Case Lab",
    resourceCost: "Free",
    description:
      "Balance student convenience against club organizer requirements (like verified .edu emails).",
  },
  {
    id: "act-wireframing",
    title: "Redesigning the Registration Flow",
    role: "ux-designer",
    skillIds: ["wireframing-flows"],
    hours: 4,
    prerequisites: ["act-prioritization"],
    resourceTitle: "Progressive Disclosure in Forms (Figma Free)",
    resourceProvider: "Figma Learn",
    resourceCost: "Free",
    description:
      "Build a clickable 3-screen mobile registration flow that removes forced account creation.",
  },
];

export const SHARED_SCENARIO =
  "Students keep abandoning your college’s event-registration website.";

export const ANALYST_DATASET = [
  {
    step: "1. Landing Page",
    desktopUsers: 1200,
    mobileUsers: 1800,
    totalUsers: 3000,
    avgTimeSec: 18,
  },
  {
    step: "2. Event Details",
    desktopUsers: 1050,
    mobileUsers: 1450,
    totalUsers: 2500,
    avgTimeSec: 42,
  },
  {
    step: "3. Account Login Required",
    desktopUsers: 750,
    mobileUsers: 450,
    totalUsers: 1200,
    avgTimeSec: 95,
  },
  {
    step: "4. Ticket & Confirm",
    desktopUsers: 600,
    mobileUsers: 300,
    totalUsers: 900,
    avgTimeSec: 38,
  },
  {
    step: "5. Registered (Done)",
    desktopUsers: 420,
    mobileUsers: 120,
    totalUsers: 540,
    avgTimeSec: 12,
  },
];

// Ground truth for deterministic checks:
// Largest absolute drop-off: Step 2 -> Step 3 ("Account Login Required"), losing 2500 - 1200 = 1300 users.
// Overall end-to-end conversion rate: 540 / 3000 = 18.0%
// Steeper drop-off device at Login step: Mobile (1450 -> 450 = 69.0% drop vs Desktop 1050 -> 750 = 28.6% drop)
export const ANALYST_GROUND_TRUTH = {
  largestDropStep: "3. Account Login Required",
  overallConversionPct: 18,
  steeperDeviceAtLogin: "Mobile",
};

export const UX_FRICTION_POINTS = [
  {
    id: "forced-account",
    label: "Forced 12-field account creation before viewing ticket availability",
    severity: "High",
  },
  {
    id: "vague-errors",
    label: 'Generic "Invalid input" error banner with no field-level guidance',
    severity: "High",
  },
  {
    id: "competing-buttons",
    label: 'Destructive "Reset Form" button styled next to "Continue"',
    severity: "Medium",
  },
  {
    id: "hidden-details",
    label: "Event time, venue, and fee are hidden behind an expandable link",
    severity: "Medium",
  },
];

export const OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "opp-campus-analytics",
    title: "Student Affairs Funnel & Survey Analyst (Part-Time)",
    organization: "Campus Student Union (Demo Data)",
    role: "data-analyst",
    type: "Campus Project",
    isDemoData: true,
    lastChecked: "2026-12-02",
    url: "https://example.org/campus-analytics-demo",
    requiredSkillIds: [
      "problem-framing",
      "funnel-metrics",
      "data-interpretation",
      "stakeholder-communication",
    ],
    estimatedHoursPerWeek: 4,
    summary:
      "Analyze student event sign-ups and survey drop-offs to help campus clubs improve attendance.",
  },
  {
    id: "opp-sql-intern",
    title: "Junior Product Data Analyst Intern",
    organization: "CivicEvents Nonprofit (Demo Data)",
    role: "data-analyst",
    type: "Entry-level Internship",
    isDemoData: true,
    lastChecked: "2026-12-02",
    url: "https://example.org/civicevents-intern-demo",
    requiredSkillIds: [
      "funnel-metrics",
      "data-interpretation",
      "sql-querying",
      "experiment-design",
    ],
    estimatedHoursPerWeek: 10,
    summary:
      "Write SQL funnel queries and support A/B tests for community event registration pages.",
  },
  {
    id: "opp-ux-campus",
    title: "Campus Portal UX Audit Volunteer",
    organization: "University Web Team (Demo Data)",
    role: "ux-designer",
    type: "Campus Project",
    isDemoData: true,
    lastChecked: "2026-12-02",
    url: "https://example.org/campus-ux-demo",
    requiredSkillIds: [
      "problem-framing",
      "user-journey-analysis",
      "interface-evaluation",
      "usability-prioritization",
    ],
    estimatedHoursPerWeek: 4,
    summary:
      "Conduct heuristic evaluations of student-facing registration and advising forms.",
  },
  {
    id: "opp-ux-micro",
    title: "Product Design Micro-Internship (Forms & Onboarding)",
    organization: "OpenCampus Tools (Demo Data)",
    role: "ux-designer",
    type: "Micro-internship",
    isDemoData: true,
    lastChecked: "2026-12-02",
    url: "https://example.org/opencampus-ux-demo",
    requiredSkillIds: [
      "interface-evaluation",
      "usability-prioritization",
      "wireframing-flows",
      "stakeholder-communication",
    ],
    estimatedHoursPerWeek: 6,
    summary:
      "Redesign a 3-step student onboarding flow and present tradeoffs to engineering leads.",
  },
];
