import fs from 'fs';
import path from 'path';
import { SKILLS } from '../lib/catalog.ts';
import { buildCareerPlan } from '../lib/planner.ts';
import type { DiscoverProfile, SkillEvidenceRecord, WorkspaceState } from '../lib/types';

const DATA_DIR = process.env.VERCEL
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

export function createInitialWorkspaceState(): WorkspaceState {
  const profile: DiscoverProfile = {
    interests: ['Solving campus problems', 'Understanding human behavior'],
    experienceLevel: 'class_projects',
    weeklyHours: 6,
    monthlyBudget: 'free_only',
    goalStatement: 'Want to see whether I prefer digging into numbers or fixing broken user screens.',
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
    profile,
    targetRole: 'data_analyst',
    weeklyHours: profile.weeklyHours,
    scopeMode: 'full',
    completedActivityIds: [],
    savedPausedActivityIds: [],
    skillEvidence,
    experiments: {},
    currentPlan,
    previousPlan: null,
    lastPlanDiff: null,
  };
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
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (!parsed || !parsed.currentPlan || !parsed.skillEvidence) {
      const initial = createInitialWorkspaceState();
      saveWorkspaceState(workspaceId, initial);
      return initial;
    }
    memoryFallbackStates.set(workspaceId, parsed);
    return parsed;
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
