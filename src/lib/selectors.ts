import { AppState, Project, Velocity, WeeklyStep } from './types';

export const stepsForWeek = (state: AppState, weekStart: string): WeeklyStep[] => state.steps.filter((s) => s.weekStart === weekStart);

export const projectStepsForWeek = (state: AppState, projectId: string, weekStart: string): WeeklyStep[] =>
  state.steps.filter((s) => s.projectId === projectId && s.weekStart === weekStart);

export const velocityFromSteps = (steps: WeeklyStep[]): Velocity => ({
  completed: steps.filter((s) => s.status === 'done').length,
  planned: steps.length
});

export const activeMilestoneTitle = (state: AppState, project: Project): string => {
  if (!project.activeMilestoneId) return 'No active milestone';
  return state.milestones.find((m) => m.id === project.activeMilestoneId)?.title || 'No active milestone';
};
