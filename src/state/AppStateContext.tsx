import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialState } from '../lib/defaults';
import { appendLog } from '../lib/logger';
import { clearState, loadState, saveState } from '../lib/storage';
import {
  AppState,
  ImportMode,
  Milestone,
  MilestoneMetricType,
  MilestoneStatus,
  Project,
  ReminderConfig,
  Settings,
  StepStatus,
  WeeklyStep
} from '../lib/types';
import { defaultWeekFromNow, importJson } from '../lib/exporters';
import { newId, normalizeText, nowIso, weekEndFromStart } from '../lib/utils';

interface CreateProjectInput {
  name: string;
  goalText: string;
}

interface CreateMilestoneInput {
  projectId: string;
  title: string;
  metricType: MilestoneMetricType;
  targetValue: number | boolean;
}

interface CreateStepInput {
  projectId: string;
  milestoneId: string;
  weekStart: string;
  title: string;
  definitionOfDone?: string;
  scheduledDate?: string;
  startTime?: string;
  durationMin?: number;
  reminders?: ReminderConfig[];
}

interface AppStateApi {
  state: AppState;
  currentWeekStart: string;
  setCurrentWeekStart: (weekStart: string) => void;
  createProject: (input: CreateProjectInput) => void;
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  setPrimaryProject: (projectId: string) => void;
  createMilestone: (input: CreateMilestoneInput) => void;
  activateMilestone: (projectId: string, milestoneId: string) => void;
  updateMilestone: (milestoneId: string, patch: Partial<Milestone>) => void;
  completeMilestone: (milestoneId: string) => void;
  createStep: (input: CreateStepInput) => void;
  updateStep: (stepId: string, patch: Partial<WeeklyStep>) => void;
  deleteStep: (stepId: string) => void;
  setStepStatus: (stepId: string, status: StepStatus) => void;
  ensureWeekPlan: (weekStart: string) => void;
  archiveWeek: (weekStart: string, notes?: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAllData: () => void;
  importState: (incoming: AppState, mode: ImportMode) => { conflictCount: number };
  logEvent: (level: 'debug' | 'info' | 'warn' | 'error', event: string, payload?: Record<string, unknown>) => void;
  applyCheckinStatus: (stepId: string, status: 'done' | 'blocked', weekStart?: string) => void;
}

const AppStateContext = createContext<AppStateApi | null>(null);

const withTouch = <T extends { updatedAt: string }>(entity: T): T => ({
  ...entity,
  updatedAt: nowIso()
});

const sanitizeGoal = (value: string): string => normalizeText(value).slice(0, 1000);

const initState = (): AppState => {
  const seeded = createInitialState();
  const loaded = loadState();

  if (!loaded) {
    return appendLog(seeded, 'info', 'APP_INIT', {
      schemaVersion: seeded.schemaVersion,
      timezone: seeded.settings.timezone
    });
  }

  const state = appendLog(loaded, 'info', 'STATE_LOADED', {
    projects: loaded.projects.length,
    milestones: loaded.milestones.length,
    weekPlans: loaded.weekPlans.length,
    steps: loaded.steps.length
  });

  return state;
};

export const AppStateProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<AppState>(initState);
  const [currentWeekStart, setCurrentWeekStart] = useState<string>(defaultWeekFromNow);
  const saveLogGuardRef = useRef(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('e2eReset') === 'true') {
      clearState();
      setState(createInitialState());
    }
  }, []);

  useEffect(() => {
    if (saveLogGuardRef.current) {
      saveLogGuardRef.current = false;
      saveState(state);
      return;
    }

    const nextState = appendLog(state, 'info', 'STATE_SAVED', {
      projects: state.projects.length,
      milestones: state.milestones.length,
      weekPlans: state.weekPlans.length,
      steps: state.steps.length,
      bytes: new Blob([JSON.stringify(state)]).size
    });

    if (nextState !== state) {
      saveLogGuardRef.current = true;
      setState(nextState);
      return;
    }

    saveState(state);
  }, [state]);

  useEffect(() => {
    const uncaught = (event: ErrorEvent) => {
      setState((prev) =>
        appendLog(prev, 'error', 'ERROR_UNCAUGHT', {
          message: event.message,
          source: event.filename,
          line: event.lineno
        })
      );
    };
    window.addEventListener('error', uncaught);
    return () => window.removeEventListener('error', uncaught);
  }, []);

  const api = useMemo<AppStateApi>(() => ({
    state,
    currentWeekStart,
    setCurrentWeekStart,
    createProject: (input) => {
      const normalizedName = normalizeText(input.name);
      if (!normalizedName) return;
      const t = nowIso();
      const project: Project = {
        id: newId(),
        createdAt: t,
        updatedAt: t,
        name: normalizedName,
        goalText: sanitizeGoal(input.goalText),
        isPrimary: state.projects.length === 0,
        activeMilestoneId: null
      };
      setState((prev) => appendLog({ ...prev, projects: [...prev.projects, project] }, 'info', 'PROJECT_CREATED', { projectId: project.id }));
    },
    updateProject: (projectId, patch) => {
      setState((prev) => {
        const projects = prev.projects.map((project) => {
          if (project.id !== projectId) return project;
          return withTouch({ ...project, ...patch, goalText: patch.goalText ? sanitizeGoal(patch.goalText) : project.goalText });
        });
        return appendLog({ ...prev, projects }, 'info', 'PROJECT_UPDATED', { projectId });
      });
    },
    deleteProject: (projectId) => {
      setState((prev) => {
        const nextProjects = prev.projects.filter((p) => p.id !== projectId);
        if (!nextProjects.some((p) => p.isPrimary) && nextProjects.length > 0) {
          nextProjects[0] = { ...nextProjects[0], isPrimary: true, updatedAt: nowIso() };
        }
        return appendLog(
          {
            ...prev,
            projects: nextProjects,
            milestones: prev.milestones.filter((m) => m.projectId !== projectId),
            steps: prev.steps.filter((s) => s.projectId !== projectId)
          },
          'warn',
          'PROJECT_DELETED',
          { projectId }
        );
      });
    },
    setPrimaryProject: (projectId) => {
      setState((prev) => {
        const projects = prev.projects.map((p) => withTouch({ ...p, isPrimary: p.id === projectId }));
        return appendLog({ ...prev, projects }, 'info', 'PROJECT_UPDATED', { projectId, field: 'isPrimary' });
      });
    },
    createMilestone: (input) => {
      const t = nowIso();
      const project = state.projects.find((p) => p.id === input.projectId);
      if (!project) return;

      const shouldActivate = !project.activeMilestoneId;
      const milestone: Milestone = {
        id: newId(),
        createdAt: t,
        updatedAt: t,
        projectId: input.projectId,
        title: normalizeText(input.title),
        metricType: input.metricType,
        targetValue: input.targetValue,
        currentValue: input.metricType === 'boolean' ? false : 0,
        status: shouldActivate ? 'active' : 'planned'
      };

      setState((prev) => {
        const milestones = [...prev.milestones, milestone];
        const projects = shouldActivate
          ? prev.projects.map((p) => (p.id === input.projectId ? withTouch({ ...p, activeMilestoneId: milestone.id }) : p))
          : prev.projects;

        return appendLog({ ...prev, milestones, projects }, 'info', 'MILESTONE_CREATED', { milestoneId: milestone.id, projectId: input.projectId });
      });
    },
    activateMilestone: (projectId, milestoneId) => {
      setState((prev) => {
        const milestones: Milestone[] = prev.milestones.map((m) => {
          if (m.projectId !== projectId) return m;
          const nextStatus: MilestoneStatus = m.id === milestoneId ? 'active' : m.status === 'completed' ? 'completed' : 'planned';
          return withTouch({ ...m, status: nextStatus });
        });
        const projects = prev.projects.map((p) => (p.id === projectId ? withTouch({ ...p, activeMilestoneId: milestoneId }) : p));
        return appendLog({ ...prev, milestones, projects }, 'info', 'MILESTONE_ACTIVATED', { projectId, milestoneId });
      });
    },
    updateMilestone: (milestoneId, patch) => {
      setState((prev) => {
        const milestones: Milestone[] = prev.milestones.map((m) => (m.id === milestoneId ? withTouch({ ...m, ...patch }) : m));
        return appendLog({ ...prev, milestones }, 'info', 'MILESTONE_UPDATED', { milestoneId });
      });
    },
    completeMilestone: (milestoneId) => {
      setState((prev) => {
        const milestone = prev.milestones.find((m) => m.id === milestoneId);
        if (!milestone) return prev;
        const milestones: Milestone[] = prev.milestones.map((m) =>
          m.id === milestoneId ? withTouch({ ...m, status: 'completed' as MilestoneStatus }) : m
        );
        const projects = prev.projects.map((p) =>
          p.id === milestone.projectId && p.activeMilestoneId === milestoneId ? withTouch({ ...p, activeMilestoneId: null }) : p
        );
        return appendLog({ ...prev, milestones, projects }, 'info', 'MILESTONE_COMPLETED', { milestoneId });
      });
    },
    createStep: (input) => {
      const t = nowIso();
      const milestone = state.milestones.find((m) => m.id === input.milestoneId && m.projectId === input.projectId);
      if (!milestone) return;
      const step: WeeklyStep = {
        id: newId(),
        createdAt: t,
        updatedAt: t,
        projectId: input.projectId,
        milestoneId: input.milestoneId,
        weekStart: input.weekStart,
        title: normalizeText(input.title),
        definitionOfDone: input.definitionOfDone,
        status: 'todo',
        scheduledDate: input.scheduledDate,
        startTime: input.startTime,
        durationMin: input.durationMin,
        reminders: input.reminders
      };
      setState((prev) => appendLog({ ...prev, steps: [...prev.steps, step] }, 'info', 'STEP_CREATED', { stepId: step.id, projectId: step.projectId }));
    },
    updateStep: (stepId, patch) => {
      setState((prev) => {
        const steps = prev.steps.map((s) => (s.id === stepId ? withTouch({ ...s, ...patch }) : s));
        return appendLog({ ...prev, steps }, 'info', 'STEP_UPDATED', { stepId });
      });
    },
    deleteStep: (stepId) => {
      setState((prev) => appendLog({ ...prev, steps: prev.steps.filter((s) => s.id !== stepId) }, 'warn', 'STEP_DELETED', { stepId }));
    },
    setStepStatus: (stepId, status) => {
      setState((prev) => {
        const steps = prev.steps.map((s) => (s.id === stepId ? withTouch({ ...s, status }) : s));
        return appendLog({ ...prev, steps }, 'info', 'STEP_STATUS_CHANGED', { stepId, status });
      });
    },
    ensureWeekPlan: (weekStart) => {
      setState((prev) => {
        if (prev.weekPlans.some((w) => w.weekStart === weekStart)) return prev;
        const t = nowIso();
        return appendLog(
          {
            ...prev,
            weekPlans: [
              ...prev.weekPlans,
              {
                id: newId(),
                createdAt: t,
                updatedAt: t,
                weekStart,
                weekEnd: weekEndFromStart(weekStart)
              }
            ]
          },
          'info',
          'WEEKPLAN_CREATED',
          { weekStart }
        );
      });
    },
    archiveWeek: (weekStart, notes) => {
      setState((prev) => {
        const weekPlans = prev.weekPlans.map((w) => (w.weekStart === weekStart ? withTouch({ ...w, notes }) : w));
        return appendLog({ ...prev, weekPlans }, 'info', 'WEEKPLAN_ARCHIVED', { weekStart });
      });
    },
    updateSettings: (patch) => {
      setState((prev) => appendLog({ ...prev, settings: { ...prev.settings, ...patch } }, 'info', 'SETTINGS_UPDATED', { keys: Object.keys(patch) }));
    },
    resetAllData: () => {
      clearState();
      setState(appendLog(createInitialState(), 'warn', 'STATE_RESET', {}));
    },
    importState: (incoming, mode) => {
      let conflictCount = 0;
      setState((prev) => {
        const withStart = appendLog(prev, 'info', 'IMPORT_JSON_START', {
          mode,
          incomingProjects: incoming.projects.length,
          incomingMilestones: incoming.milestones.length,
          incomingSteps: incoming.steps.length
        });
        const res = importJson(withStart, incoming, mode);
        conflictCount = res.conflictIds.length;
        let next = res.state;
        if (res.conflictIds.length > 0) {
          console.warn('IMPORT_JSON_CONFLICT', res.conflictIds);
          next = appendLog(next, 'warn', 'IMPORT_JSON_CONFLICT', { conflictCount: res.conflictIds.length, ids: res.conflictIds });
        }
        return appendLog(next, 'info', 'IMPORT_JSON_END', { mode, conflictCount: res.conflictIds.length });
      });
      return { conflictCount };
    },
    logEvent: (level, event, payload) => {
      setState((prev) => appendLog(prev, level, event, payload));
    },
    applyCheckinStatus: (stepId, status, weekStart) => {
      setState((prev) => {
        const steps = prev.steps.map((s) => (s.id === stepId ? withTouch({ ...s, status }) : s));
        const withStatus = appendLog({ ...prev, steps }, 'info', 'STEP_STATUS_CHANGED', { stepId, status });
        return appendLog(withStatus, 'info', 'ROUTE_CHECKIN_APPLIED', { stepId, status, weekStart });
      });
    }
  }), [state, currentWeekStart]);

  return <AppStateContext.Provider value={api}>{children}</AppStateContext.Provider>;
};

export const useAppState = (): AppStateApi => {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
};
