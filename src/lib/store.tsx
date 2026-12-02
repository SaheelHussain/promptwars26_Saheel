"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { deriveSkillEvidenceFromSubmission } from "@/lib/evaluator";
import {
  DiscoveryProfile,
  ExperimentReflection,
  ExperimentSubmission,
  RoleId,
  SkillEvidence,
} from "@/lib/types";

export type AppTab =
  | "map"
  | "discover"
  | "experiment"
  | "showcase"
  | "opportunities";

interface ForkState {
  discovery: DiscoveryProfile;
  activeRole: RoleId;
  submissions: Partial<Record<RoleId, ExperimentSubmission>>;
  reflections: Partial<Record<RoleId, ExperimentReflection>>;
  evidenceBySkill: Record<string, SkillEvidence>;
  startedActivityIds: string[];
  activeTab: AppTab;
  experimentRole: RoleId;
}

const DEFAULT_STATE: ForkState = {
  discovery: {
    name: "Alex",
    interests: ["Understanding user behaviour", "Solving campus problems"],
    experienceLevel: "some-classes",
    weeklyHours: 6,
    budget: "free-only",
    completed: false,
  },
  activeRole: "data-analyst",
  submissions: {},
  reflections: {},
  evidenceBySkill: {},
  startedActivityIds: [],
  activeTab: "map",
  experimentRole: "data-analyst",
};

const STORAGE_KEY = "fork-career-os-v1";

interface ForkContextValue extends ForkState {
  setActiveTab: (tab: AppTab) => void;
  setExperimentRole: (role: RoleId) => void;
  updateDiscovery: (patch: Partial<DiscoveryProfile>) => void;
  setActiveRole: (role: RoleId) => void;
  saveSubmission: (submission: ExperimentSubmission) => void;
  saveReflection: (reflection: ExperimentReflection) => void;
  toggleStartedActivity: (activityId: string) => void;
  loadDemoState: () => void;
  resetAll: () => void;
}

const ForkContext = createContext<ForkContextValue | null>(null);

export function ForkProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ForkState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ForkState>;
        setState((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const setActiveTab = (activeTab: AppTab) =>
    setState((prev) => ({ ...prev, activeTab }));

  const setExperimentRole = (experimentRole: RoleId) =>
    setState((prev) => ({ ...prev, experimentRole }));

  const updateDiscovery = (patch: Partial<DiscoveryProfile>) =>
    setState((prev) => ({
      ...prev,
      discovery: { ...prev.discovery, ...patch },
    }));

  const setActiveRole = (activeRole: RoleId) =>
    setState((prev) => ({ ...prev, activeRole }));

  const saveSubmission = (submission: ExperimentSubmission) => {
    const derived = deriveSkillEvidenceFromSubmission(submission);
    setState((prev) => ({
      ...prev,
      submissions: {
        ...prev.submissions,
        [submission.roleId]: submission,
      },
      evidenceBySkill: {
        ...prev.evidenceBySkill,
        ...derived,
      },
    }));
  };

  const saveReflection = (reflection: ExperimentReflection) => {
    setState((prev) => ({
      ...prev,
      reflections: {
        ...prev.reflections,
        [reflection.roleId]: reflection,
      },
    }));
  };

  const toggleStartedActivity = (activityId: string) => {
    setState((prev) => {
      const exists = prev.startedActivityIds.includes(activityId);
      return {
        ...prev,
        startedActivityIds: exists
          ? prev.startedActivityIds.filter((id) => id !== activityId)
          : [...prev.startedActivityIds, activityId],
      };
    });
  };

  const loadDemoState = () => {
    const now = new Date().toISOString();
    const demoSubmission: ExperimentSubmission = {
      roleId: "data-analyst",
      answers: {
        largestDropStep: "3. Account Login Required",
        overallConversionPct: "18",
        steeperDeviceAtLogin: "Mobile",
        explanation:
          "The biggest drop-off happens at Step 3 (Account Login Required), losing 1,300 students, and mobile drops 69% vs 29% on desktop. However, this dataset does not prove the login form itself is broken without checking error logs or password-reset rates.",
      },
      deterministicScore: {
        correct: 3,
        total: 3,
        details: [
          {
            label: "Largest absolute drop-off step",
            expected: "3. Account Login Required (-1,300 users)",
            actual: "3. Account Login Required",
            passed: true,
          },
          {
            label: "Overall end-to-end conversion rate",
            expected: "18.0% (540 / 3,000)",
            actual: "18",
            passed: true,
          },
          {
            label: "Steeper drop-off device at Login",
            expected: "Mobile (69.0% drop vs 28.6% Desktop)",
            actual: "Mobile",
            passed: true,
          },
        ],
      },
      feedback: [
        {
          criterion: "Calculations & Funnel Math",
          status: "strong",
          evidence_quote: "3/3 numerical checks passed",
          feedback: "All three funnel metrics match the registration dataset.",
          next_action: "Segment conversion rates by event type next.",
        },
        {
          criterion: "Data Interpretation",
          status: "strong",
          evidence_quote:
            "The biggest drop-off happens at Step 3 (Account Login Required), losing 1,300 students...",
          feedback:
            "You correctly connected the login gate to the steeper mobile abandonment.",
          next_action:
            "Quantify both absolute user loss (-1,300) and relative segment drop-off.",
        },
        {
          criterion: "Unsupported Assumptions & Next Check",
          status: "strong",
          evidence_quote:
            "...does not prove the login form itself is broken without checking error logs...",
          feedback:
            "Good discipline separating what the funnel numbers show from why users actually left.",
          next_action:
            "Check mobile login error logs to distinguish UX friction from auth bugs.",
        },
      ],
      performanceScore: 99,
      evaluatedBy: "rubric-engine",
      submittedAt: now,
    };

    const derived = deriveSkillEvidenceFromSubmission(demoSubmission);

    setState({
      discovery: {
        name: "Maya",
        interests: [
          "Understanding user behaviour",
          "Visual design & clarity",
          "Solving campus problems",
        ],
        experienceLevel: "some-classes",
        weeklyHours: 6,
        budget: "free-only",
        completed: true,
      },
      activeRole: "data-analyst",
      submissions: { "data-analyst": demoSubmission },
      reflections: {
        "data-analyst": {
          roleId: "data-analyst",
          enjoyment: 3,
          enjoyedText: "Finding the mobile drop-off spike in the table.",
          difficultText:
            "Wanted to fix the login screen myself, not just measure it.",
          completedAt: now,
        },
      },
      evidenceBySkill: {
        ...derived,
        "stakeholder-communication": {
          skillId: "stakeholder-communication",
          level: "self-reported",
          summary: "Self-reported from class group presentations.",
          nextGap:
            "Include one concrete metric or success signal for every recommendation.",
          updatedAt: now,
        },
      },
      startedActivityIds: ["act-sql-basics"],
      activeTab: "map",
      experimentRole: "data-analyst",
    });
  };

  const resetAll = () => {
    setState(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <ForkContext.Provider
      value={{
        ...state,
        setActiveTab,
        setExperimentRole,
        updateDiscovery,
        setActiveRole,
        saveSubmission,
        saveReflection,
        toggleStartedActivity,
        loadDemoState,
        resetAll,
      }}
    >
      {children}
    </ForkContext.Provider>
  );
}

export function useFork() {
  const ctx = useContext(ForkContext);
  if (!ctx) throw new Error("useFork must be used inside ForkProvider");
  return ctx;
}
