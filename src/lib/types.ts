export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type ReminderType = 'DISPLAY' | 'EMAIL';
export type MilestoneMetricType = 'count' | 'numeric' | 'boolean';
export type MilestoneStatus = 'planned' | 'active' | 'completed';
export type StepStatus = 'todo' | 'doing' | 'done' | 'blocked';

export interface EntityBase {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderConfig {
  minutesBefore: number;
  type: ReminderType;
}

export interface Settings {
  timezone: string;
  defaultStepDurationMin: number;
  defaultReminder1: ReminderConfig;
  defaultReminder2?: ReminderConfig;
  calendarExport: {
    includeDeepLinks: boolean;
    appBaseUrl: string;
  };
  loggingLevel: LogLevel;
}

export interface Project extends EntityBase {
  name: string;
  goalText: string;
  isPrimary: boolean;
  activeMilestoneId: string | null;
}

export interface Milestone extends EntityBase {
  projectId: string;
  title: string;
  metricType: MilestoneMetricType;
  targetValue: number | boolean;
  currentValue: number | boolean;
  status: MilestoneStatus;
}

export interface WeekPlan extends EntityBase {
  weekStart: string;
  weekEnd: string;
  notes?: string;
}

export interface WeeklyStep extends EntityBase {
  projectId: string;
  milestoneId: string;
  weekStart: string;
  title: string;
  definitionOfDone?: string;
  status: StepStatus;
  scheduledDate?: string;
  startTime?: string;
  durationMin?: number;
  reminders?: ReminderConfig[];
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  event: string;
  payload?: Record<string, unknown>;
  context?: {
    screen?: string;
    projectId?: string;
    weekStart?: string;
  };
}

export interface AppState {
  schemaVersion: 1;
  settings: Settings;
  projects: Project[];
  milestones: Milestone[];
  weekPlans: WeekPlan[];
  steps: WeeklyStep[];
  logs: LogEntry[];
}

export interface Velocity {
  completed: number;
  planned: number;
}

export type ImportMode = 'replace' | 'merge';
