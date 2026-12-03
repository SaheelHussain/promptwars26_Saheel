import fs from 'fs';
import path from 'path';
import { SKILLS } from '../lib/catalog.ts';
import { buildCareerPlan } from '../lib/planner.ts';
import type { DiscoverProfile, SkillEvidenceRecord, WorkspaceState } from '../lib/types';

const DATA_DIR = process.env.FORK_DATA_DIR
  ? path.resolve(process.env.FORK_DATA_DIR)
  : process.env.VERCEL
    ? path.join('/tmp', 'fork-data')
    : path.resolve(process.cwd(), '.data');
const WORKSPACE_DIR = path.join(DATA_DIR, 'workspaces');
const memoryFallbackStates = new Map<string, WorkspaceState>();

function getWorkspaceFile(workspaceId: string): string {
  const safeId = /^[a-zA-Z0-9_-]{16,128}$/.test(workspaceId)
    ? workspaceId
    : 'invalid';
  return path.join(WORKSPACE_DIR, `${safeId}.json`);
}

export function createInitialSkillEvidence(): Record<string, SkillEvidenceRecord> {
  const entries = SKILLS.map((skill) => [
    skill.id,
    {
      skillId: skill.id,
      level: 'not_evidenced' as const,
      headline: 'Not yet demonstrated in a practical task.',
      evidenceNote: 'Complete the matching experiment or practice activity to attach real work.',
      nextGap: skill.defaultNextGap,
    },
  ]);
  return Object.fromEntries(entries);
}

export function normalizeWorkspaceState(raw: Partial<WorkspaceState>): WorkspaceState {
  const base = createInitialWorkspaceState();
  const mergedEvidence = {
    ...createInitialSkillEvidence(),
    ...(raw.skillEvidence ?? {}),
  };
  const stage = raw.stage ?? raw.profile?.stage ?? base.stage;
  const targetRole = raw.targetRole ?? base.targetRole;
  const weeklyHours = typeof raw.weeklyHours === 'number' ? raw.weeklyHours : base.weeklyHours;
  const scopeMode = raw.scopeMode ?? base.scopeMode;
  const completedActivityIds = Array.isArray(raw.completedActivityIds)
    ? raw.completedActivityIds
    : [];
  const inferredPathChosen =
    typeof raw.profile?.pathChosen === 'boolean'
      ? raw.profile.pathChosen
      : Boolean(raw.targetRole && raw.targetRole !== 'data_analyst');

  return {
    ...base,
    ...raw,
    stage,
    profile: {
      ...base.profile,
      ...(raw.profile ?? {}),
      stage,
      pathChosen: inferredPathChosen,
    },
    targetRole,
    weeklyHours,
    scopeMode,
    completedActivityIds,
    savedPausedActivityIds: Array.isArray(raw.savedPausedActivityIds)
      ? raw.savedPausedActivityIds
      : [],
    skillEvidence: mergedEvidence,
    experiments: raw.experiments ?? {},
    showcaseProjects: Array.isArray(raw.showcaseProjects) ? raw.showcaseProjects : [],
    identityNarrative: raw.identityNarrative ?? null,
    currentPlan:
      raw.currentPlan ??
      buildCareerPlan({
        targetRole,
        weeklyHours,
        scopeMode,
        completedActivityIds,
        skillEvidence: mergedEvidence,
      }),
    previousPlan: raw.previousPlan ?? null,
    lastPlanDiff: raw.lastPlanDiff ?? null,
  };
}

export function createInitialWorkspaceState(): WorkspaceState {
  const profile: DiscoverProfile = {
    stage: 'college',
    interests: ['Solving campus problems', 'Understanding human behavior'],
    experienceLevel: 'class_projects',
    weeklyHours: 6,
    monthlyBudget: 'free_only',
    goalStatement:
      'Want to see whether I prefer digging into numbers, fixing broken screens, debugging APIs, or scoping the turnaround.',
    pathChosen: false,
  };

  const skillEvidence = createInitialSkillEvidence();
  const currentPlan = buildCareerPlan({
    targetRole: 'data_analyst',
    weeklyHours: profile.weeklyHours,
    scopeMode: 'full',
    completedActivityIds: [],
    skillEvidence,
  });

  return {
    stage: 'college',
    profile,
    targetRole: 'data_analyst',
    weeklyHours: profile.weeklyHours,
    scopeMode: 'full',
    completedActivityIds: [],
    savedPausedActivityIds: [],
    skillEvidence,
    experiments: {},
    showcaseProjects: [],
    identityNarrative: null,
    currentPlan,
    previousPlan: null,
    lastPlanDiff: null,
  };
}

export function hasWorkspaceState(workspaceId: string): boolean {
  if (memoryFallbackStates.has(workspaceId)) return true;
  try {
    return fs.existsSync(getWorkspaceFile(workspaceId));
  } catch {
    return false;
  }
}

export function loadWorkspaceState(workspaceId: string): WorkspaceState {
  const stateFile = getWorkspaceFile(workspaceId);
  try {
    if (!fs.existsSync(stateFile)) {
      if (memoryFallbackStates.has(workspaceId)) return memoryFallbackStates.get(workspaceId)!;
      const initial = createInitialWorkspaceState();
      saveWorkspaceState(workspaceId, initial);
      return initial;
    }
    if (memoryFallbackStates.has(workspaceId)) return memoryFallbackStates.get(workspaceId)!;
    const raw = fs.readFileSync(stateFile, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (!parsed || !parsed.currentPlan || !parsed.skillEvidence) {
      const initial = createInitialWorkspaceState();
      saveWorkspaceState(workspaceId, initial);
      return initial;
    }
    const normalized = normalizeWorkspaceState(parsed);
    memoryFallbackStates.set(workspaceId, normalized);
    return normalized;
  } catch {
    if (memoryFallbackStates.has(workspaceId)) return memoryFallbackStates.get(workspaceId)!;
    const initial = createInitialWorkspaceState();
    saveWorkspaceState(workspaceId, initial);
    return initial;
  }
}

export function saveWorkspaceState(workspaceId: string, state: WorkspaceState): void {
  memoryFallbackStates.set(workspaceId, state);
  try {
    if (!fs.existsSync(WORKSPACE_DIR)) {
      fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
    }
    const stateFile = getWorkspaceFile(workspaceId);
    const tempFile = `${stateFile}.${process.pid}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(state), 'utf-8');
    fs.renameSync(tempFile, stateFile);
  } catch {
    // Keep in-memory state if filesystem is unavailable
  }
}

export function resetWorkspaceState(workspaceId: string): WorkspaceState {
  const initial = createInitialWorkspaceState();
  saveWorkspaceState(workspaceId, initial);
  return initial;
}
