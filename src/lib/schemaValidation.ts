import { AppState, LogLevel, MilestoneMetricType, MilestoneStatus, ReminderType, StepStatus } from './types';

export interface ValidationError {
  path: string;
  message: string;
}

const reminderTypes: ReminderType[] = ['DISPLAY', 'EMAIL'];
const logLevels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
const metricTypes: MilestoneMetricType[] = ['count', 'numeric', 'boolean'];
const milestoneStatuses: MilestoneStatus[] = ['planned', 'active', 'completed'];
const stepStatuses: StepStatus[] = ['todo', 'doing', 'done', 'blocked'];

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

const expect = (cond: boolean, path: string, message: string, errors: ValidationError[]) => {
  if (!cond) errors.push({ path, message });
};

const validateEntityBase = (value: Record<string, unknown>, path: string, errors: ValidationError[]) => {
  expect(isString(value.id), `${path}.id`, 'Expected string id', errors);
  expect(isString(value.createdAt), `${path}.createdAt`, 'Expected ISO string createdAt', errors);
  expect(isString(value.updatedAt), `${path}.updatedAt`, 'Expected ISO string updatedAt', errors);
};

const validateReminder = (value: unknown, path: string, errors: ValidationError[]) => {
  if (!isObj(value)) {
    errors.push({ path, message: 'Expected reminder object' });
    return;
  }
  expect(isNumber(value.minutesBefore), `${path}.minutesBefore`, 'Expected number minutesBefore', errors);
  expect(isString(value.type) && reminderTypes.includes(value.type as ReminderType), `${path}.type`, 'Expected type DISPLAY|EMAIL', errors);
};

export const validateAppStateSchema = (value: unknown): { ok: true; data: AppState } | { ok: false; errors: ValidationError[] } => {
  const errors: ValidationError[] = [];
  if (!isObj(value)) {
    return { ok: false, errors: [{ path: '$', message: 'Top-level JSON must be an object' }] };
  }

  expect(value.schemaVersion === 1, 'schemaVersion', 'Expected schemaVersion to equal 1', errors);

  if (!isObj(value.settings)) {
    errors.push({ path: 'settings', message: 'Expected settings object' });
  } else {
    const settings = value.settings;
    expect(isString(settings.timezone), 'settings.timezone', 'Expected timezone string', errors);
    expect(isNumber(settings.defaultStepDurationMin), 'settings.defaultStepDurationMin', 'Expected number', errors);
    validateReminder(settings.defaultReminder1, 'settings.defaultReminder1', errors);
    if (settings.defaultReminder2 !== undefined) validateReminder(settings.defaultReminder2, 'settings.defaultReminder2', errors);

    if (!isObj(settings.calendarExport)) {
      errors.push({ path: 'settings.calendarExport', message: 'Expected calendarExport object' });
    } else {
      expect(isBoolean(settings.calendarExport.includeDeepLinks), 'settings.calendarExport.includeDeepLinks', 'Expected boolean', errors);
      expect(isString(settings.calendarExport.appBaseUrl), 'settings.calendarExport.appBaseUrl', 'Expected string', errors);
    }

    expect(isString(settings.loggingLevel) && logLevels.includes(settings.loggingLevel as LogLevel), 'settings.loggingLevel', 'Expected debug|info|warn|error', errors);
  }

  const projects = value.projects;
  if (!Array.isArray(projects)) {
    errors.push({ path: 'projects', message: 'Expected array' });
  } else {
    projects.forEach((project, i) => {
      const path = `projects[${i}]`;
      if (!isObj(project)) {
        errors.push({ path, message: 'Expected object' });
        return;
      }
      validateEntityBase(project, path, errors);
      expect(isString(project.name), `${path}.name`, 'Expected string', errors);
      // Allow legacy imports that still include `type`, but do not require it.
      if (project.type !== undefined) expect(isString(project.type), `${path}.type`, 'Expected string if present', errors);
      expect(isString(project.goalText), `${path}.goalText`, 'Expected string', errors);
      expect(isBoolean(project.isPrimary), `${path}.isPrimary`, 'Expected boolean', errors);
      expect(project.activeMilestoneId === null || isString(project.activeMilestoneId), `${path}.activeMilestoneId`, 'Expected string|null', errors);
    });
  }

  const milestones = value.milestones;
  if (!Array.isArray(milestones)) {
    errors.push({ path: 'milestones', message: 'Expected array' });
  } else {
    milestones.forEach((milestone, i) => {
      const path = `milestones[${i}]`;
      if (!isObj(milestone)) {
        errors.push({ path, message: 'Expected object' });
        return;
      }
      validateEntityBase(milestone, path, errors);
      expect(isString(milestone.projectId), `${path}.projectId`, 'Expected string', errors);
      expect(isString(milestone.title), `${path}.title`, 'Expected string', errors);
      expect(isString(milestone.metricType) && metricTypes.includes(milestone.metricType as MilestoneMetricType), `${path}.metricType`, 'Expected count|numeric|boolean', errors);
      expect(isNumber(milestone.targetValue) || isBoolean(milestone.targetValue), `${path}.targetValue`, 'Expected number|boolean', errors);
      expect(isNumber(milestone.currentValue) || isBoolean(milestone.currentValue), `${path}.currentValue`, 'Expected number|boolean', errors);
      expect(isString(milestone.status) && milestoneStatuses.includes(milestone.status as MilestoneStatus), `${path}.status`, 'Expected planned|active|completed', errors);
    });
  }

  const weekPlans = value.weekPlans;
  if (!Array.isArray(weekPlans)) {
    errors.push({ path: 'weekPlans', message: 'Expected array' });
  } else {
    weekPlans.forEach((weekPlan, i) => {
      const path = `weekPlans[${i}]`;
      if (!isObj(weekPlan)) {
        errors.push({ path, message: 'Expected object' });
        return;
      }
      validateEntityBase(weekPlan, path, errors);
      expect(isString(weekPlan.weekStart), `${path}.weekStart`, 'Expected ISO date string', errors);
      expect(isString(weekPlan.weekEnd), `${path}.weekEnd`, 'Expected ISO date string', errors);
      if (weekPlan.notes !== undefined) expect(isString(weekPlan.notes), `${path}.notes`, 'Expected string if present', errors);
    });
  }

  const steps = value.steps;
  if (!Array.isArray(steps)) {
    errors.push({ path: 'steps', message: 'Expected array' });
  } else {
    steps.forEach((step, i) => {
      const path = `steps[${i}]`;
      if (!isObj(step)) {
        errors.push({ path, message: 'Expected object' });
        return;
      }
      validateEntityBase(step, path, errors);
      expect(isString(step.projectId), `${path}.projectId`, 'Expected string', errors);
      expect(isString(step.milestoneId), `${path}.milestoneId`, 'Expected string milestone id', errors);
      expect(isString(step.weekStart), `${path}.weekStart`, 'Expected ISO date string', errors);
      expect(isString(step.title), `${path}.title`, 'Expected string', errors);
      if (step.definitionOfDone !== undefined) expect(isString(step.definitionOfDone), `${path}.definitionOfDone`, 'Expected string if present', errors);
      expect(isString(step.status) && stepStatuses.includes(step.status as StepStatus), `${path}.status`, 'Expected todo|doing|done|blocked', errors);
      if (step.scheduledDate !== undefined) expect(isString(step.scheduledDate), `${path}.scheduledDate`, 'Expected ISO date string if present', errors);
      if (step.startTime !== undefined) expect(isString(step.startTime), `${path}.startTime`, 'Expected HH:mm string if present', errors);
      if (step.durationMin !== undefined) expect(isNumber(step.durationMin), `${path}.durationMin`, 'Expected number if present', errors);

      if (step.reminders !== undefined) {
        if (!Array.isArray(step.reminders)) {
          errors.push({ path: `${path}.reminders`, message: 'Expected array if present' });
        } else {
          step.reminders.forEach((r, rIndex) => validateReminder(r, `${path}.reminders[${rIndex}]`, errors));
        }
      }
    });
  }

  const logs = value.logs;
  if (!Array.isArray(logs)) {
    errors.push({ path: 'logs', message: 'Expected array' });
  } else {
    logs.forEach((log, i) => {
      const path = `logs[${i}]`;
      if (!isObj(log)) {
        errors.push({ path, message: 'Expected object' });
        return;
      }
      expect(isString(log.timestamp), `${path}.timestamp`, 'Expected ISO string', errors);
      expect(isString(log.level) && logLevels.includes(log.level as LogLevel), `${path}.level`, 'Expected debug|info|warn|error', errors);
      expect(isString(log.event), `${path}.event`, 'Expected string', errors);
      if (log.payload !== undefined) expect(isObj(log.payload), `${path}.payload`, 'Expected object if present', errors);
      if (log.context !== undefined) expect(isObj(log.context), `${path}.context`, 'Expected object if present', errors);
    });
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: value as unknown as AppState };
};
