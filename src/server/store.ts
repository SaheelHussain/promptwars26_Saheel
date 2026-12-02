import fs from 'fs';
import path from 'path';
import { SKILLS } from '../lib/catalog.ts';
import { buildCareerPlan } from '../lib/planner.ts';
import type { DiscoverProfile, SkillEvidenceRecord, WorkspaceState } from '../lib/types';

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'fork-data')
  : path.resolve(process.cwd(), '.data');
const STATE_FILE = path.join(DATA_DIR, 'fork-state.json');
let memoryFallbackState: WorkspaceState | null = null;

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

export function loadWorkspaceState(): WorkspaceState {
  try {
    if (!fs.existsSync(STATE_FILE)) {
      if (memoryFallbackState) return memoryFallbackState;
      const initial = createInitialWorkspaceState();
      saveWorkspaceState(initial);
      return initial;
    }
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (!parsed || !parsed.currentPlan || !parsed.skillEvidence) {
      const initial = createInitialWorkspaceState();
      saveWorkspaceState(initial);
      return initial;
    }
    memoryFallbackState = parsed;
    return parsed;
  } catch {
    if (memoryFallbackState) return memoryFallbackState;
    const initial = createInitialWorkspaceState();
    saveWorkspaceState(initial);
    return initial;
  }
}

export function saveWorkspaceState(state: WorkspaceState): void {
  memoryFallbackState = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Keep in-memory state if filesystem is unavailable
  }
}

export function resetWorkspaceState(): WorkspaceState {
  const initial = createInitialWorkspaceState();
  saveWorkspaceState(initial);
  return initial;
}
