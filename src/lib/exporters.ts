import { AppState, Milestone, Project, ReminderConfig, WeeklyStep } from './types';
import { validateAppStateSchema } from './schemaValidation';
import { formatDateTimeForIcsUtc, nowIso } from './utils';

const escapeIcs = (value: string): string => value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

const renderAlarm = (reminder: ReminderConfig): string[] => {
  const lines = ['BEGIN:VALARM', `TRIGGER:-PT${Math.max(1, reminder.minutesBefore)}M`];
  if (reminder.type === 'EMAIL') {
    lines.push('ACTION:EMAIL', 'SUMMARY:Momentum OS Reminder', 'DESCRIPTION:Momentum OS step reminder');
  } else {
    lines.push('ACTION:DISPLAY', 'DESCRIPTION:Momentum OS step reminder');
  }
  lines.push('END:VALARM');
  return lines;
};

const stepDateTimes = (step: WeeklyStep): { start: Date; end: Date } | null => {
  if (!step.scheduledDate || !step.startTime || !step.durationMin) return null;
  const start = new Date(`${step.scheduledDate}T${step.startTime}:00`);
  const end = new Date(start);
  end.setMinutes(end.getMinutes() + step.durationMin);
  return { start, end };
};

const runtimeAppBaseUrl = (fallback: string): string => {
  if (typeof window === 'undefined' || !window.location) return fallback;
  const { origin, pathname } = window.location;
  return `${origin}${pathname}`;
};

const buildStepDescription = (state: AppState, step: WeeklyStep, project?: Project, milestone?: Milestone): string => {
  const deepLinkBase = runtimeAppBaseUrl(state.settings.calendarExport.appBaseUrl);
  const deepLinks = state.settings.calendarExport.includeDeepLinks
    ? `\nMark Done: ${deepLinkBase}#/checkin?week=${step.weekStart}&stepId=${step.id}&status=done\nMark Blocked: ${deepLinkBase}#/checkin?week=${step.weekStart}&stepId=${step.id}&status=blocked`
    : '';
  return [
    `Goal: ${project?.goalText || 'N/A'}`,
    `Milestone: ${milestone?.title || 'N/A'}`,
    `Definition of done: ${step.definitionOfDone || 'N/A'}`,
    deepLinks.trim()
  ].filter(Boolean).join('\n');
};

export const exportIcs = (state: AppState, steps: WeeklyStep[]): { filename: string; content: string; exportedCount: number; skippedCount: number } => {
  const dtstamp = formatDateTimeForIcsUtc(new Date());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Momentum OS//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  let exportedCount = 0;
  let skippedCount = 0;

  for (const step of steps) {
    const timing = stepDateTimes(step);
    if (!timing) {
      skippedCount += 1;
      continue;
    }

    const project = state.projects.find((p) => p.id === step.projectId);
    const milestone = state.milestones.find((m) => m.id === step.milestoneId);
    const reminders = step.reminders && step.reminders.length > 0
      ? step.reminders
      : [state.settings.defaultReminder1, state.settings.defaultReminder2].filter(Boolean) as ReminderConfig[];

    const description = buildStepDescription(state, step, project, milestone);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${step.id}@momentum-os`);
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART:${formatDateTimeForIcsUtc(timing.start)}`);
    lines.push(`DTEND:${formatDateTimeForIcsUtc(timing.end)}`);
    lines.push(`SUMMARY:${escapeIcs(`[${project?.name || 'Project'}] ${step.title}`)}`);
    lines.push(`DESCRIPTION:${escapeIcs(description)}`);
    for (const reminder of reminders) {
      lines.push(...renderAlarm(reminder));
    }
    lines.push('END:VEVENT');
    exportedCount += 1;
  }

  lines.push('END:VCALENDAR');
  return {
    filename: `momentum-os-calendar-${new Date().toISOString().slice(0, 10)}.ics`,
    content: lines.join('\r\n'),
    exportedCount,
    skippedCount
  };
};

const toGoogleReminderMethod = (type: ReminderConfig['type']): 'popup' | 'email' => (type === 'EMAIL' ? 'email' : 'popup');

const localDateTime = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}:00`;
};

export const createGoogleCalendarEvents = async (
  state: AppState,
  steps: WeeklyStep[],
  accessToken: string
): Promise<{ createdCount: number; skippedCount: number; failedCount: number; errors: string[] }> => {
  let createdCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  for (const step of steps) {
    const timing = stepDateTimes(step);
    if (!timing) {
      skippedCount += 1;
      continue;
    }

    const project = state.projects.find((p) => p.id === step.projectId);
    const milestone = state.milestones.find((m) => m.id === step.milestoneId);
    const reminders = step.reminders && step.reminders.length > 0
      ? step.reminders
      : [state.settings.defaultReminder1, state.settings.defaultReminder2].filter(Boolean) as ReminderConfig[];

    const payload = {
      summary: `[${project?.name || 'Project'}] ${step.title}`,
      description: buildStepDescription(state, step, project, milestone),
      start: {
        dateTime: localDateTime(timing.start),
        timeZone: state.settings.timezone
      },
      end: {
        dateTime: localDateTime(timing.end),
        timeZone: state.settings.timezone
      },
      reminders: {
        useDefault: false,
        overrides: reminders.map((r) => ({ method: toGoogleReminderMethod(r.type), minutes: Math.max(1, r.minutesBefore) }))
      }
    };

    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      failedCount += 1;
      const text = await res.text();
      errors.push(`step:${step.id} status:${res.status} ${text.slice(0, 240)}`);
      continue;
    }
    createdCount += 1;
  }

  return { createdCount, skippedCount, failedCount, errors };
};

const csvEscape = (value: unknown): string => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const toCsv = (rows: Array<Record<string, unknown>>): string => {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => csvEscape(row[h])).join(','));
  }
  return lines.join('\n');
};

export const exportCsvTables = (state: AppState): { filename: string; content: string } => {
  const projectsRows = state.projects.map((p: Project) => ({
    id: p.id,
    name: p.name,
    isPrimary: p.isPrimary,
    goalText: p.goalText,
    activeMilestoneId: p.activeMilestoneId,
    updatedAt: p.updatedAt
  }));

  const milestonesRows = state.milestones.map((m: Milestone) => ({
    id: m.id,
    projectId: m.projectId,
    title: m.title,
    metricType: m.metricType,
    targetValue: m.targetValue,
    currentValue: m.currentValue,
    status: m.status,
    updatedAt: m.updatedAt
  }));

  const stepsRows = state.steps.map((s: WeeklyStep) => ({
    id: s.id,
    projectId: s.projectId,
    milestoneId: s.milestoneId,
    weekStart: s.weekStart,
    title: s.title,
    status: s.status,
    scheduledDate: s.scheduledDate,
    startTime: s.startTime,
    durationMin: s.durationMin,
    updatedAt: s.updatedAt
  }));

  const content = [
    '# Projects',
    toCsv(projectsRows),
    '',
    '# Milestones',
    toCsv(milestonesRows),
    '',
    '# WeeklySteps',
    toCsv(stepsRows)
  ].join('\n');

  return {
    filename: `momentum-os-export-${new Date().toISOString().slice(0, 10)}.csv`,
    content
  };
};

export const exportJson = (state: AppState): { filename: string; content: string; bytes: number } => {
  const content = JSON.stringify(state, null, 2);
  return {
    filename: `momentum-os-export-${new Date().toISOString().slice(0, 10)}.json`,
    content,
    bytes: new Blob([content]).size
  };
};

export const downloadTextFile = (filename: string, content: string): void => {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const parseImportedJson = async (file: File): Promise<AppState> => {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const validation = validateAppStateSchema(parsed);
  if (!validation.ok) {
    const first = validation.errors[0];
    throw new Error(`Schema validation failed at ${first.path}: ${first.message}`);
  }
  return validation.data;
};

export const pickLatestByUpdatedAt = <T extends { id: string; updatedAt: string }>(
  current: T[],
  incoming: T[]
): { merged: T[]; conflictIds: string[] } => {
  const byId = new Map<string, T>();
  const conflictIds: string[] = [];

  for (const item of current) byId.set(item.id, item);

  for (const incomingItem of incoming) {
    const existing = byId.get(incomingItem.id);
    if (!existing) {
      byId.set(incomingItem.id, incomingItem);
      continue;
    }
    const existingMs = new Date(existing.updatedAt).getTime();
    const incomingMs = new Date(incomingItem.updatedAt).getTime();
    if (existingMs !== incomingMs) {
      byId.set(incomingItem.id, incomingMs > existingMs ? incomingItem : existing);
      conflictIds.push(incomingItem.id);
    }
  }

  return { merged: [...byId.values()], conflictIds };
};

export const importJson = (
  current: AppState,
  incoming: AppState,
  mode: 'replace' | 'merge'
): { state: AppState; conflictIds: string[] } => {
  if (mode === 'replace') {
    return {
      state: {
        ...incoming,
        logs: current.logs
      },
      conflictIds: []
    };
  }

  const projects = pickLatestByUpdatedAt(current.projects, incoming.projects);
  const milestones = pickLatestByUpdatedAt(current.milestones, incoming.milestones);
  const weekPlans = pickLatestByUpdatedAt(current.weekPlans, incoming.weekPlans);
  const steps = pickLatestByUpdatedAt(current.steps, incoming.steps);

  return {
    state: {
      ...current,
      settings: {
        ...current.settings,
        ...incoming.settings
      },
      projects: projects.merged,
      milestones: milestones.merged,
      weekPlans: weekPlans.merged,
      steps: steps.merged
    },
    conflictIds: [...projects.conflictIds, ...milestones.conflictIds, ...weekPlans.conflictIds, ...steps.conflictIds]
  };
};

export const defaultWeekFromNow = (): string => {
  const d = new Date(nowIso());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
};
