import { AppState } from './types';

const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

export const createInitialState = (): AppState => ({
  schemaVersion: 1,
  settings: {
    timezone,
    defaultStepDurationMin: 60,
    defaultReminder1: {
      minutesBefore: 10,
      type: 'DISPLAY'
    },
    defaultReminder2: {
      minutesBefore: 60,
      type: 'DISPLAY'
    },
    calendarExport: {
      includeDeepLinks: true,
      appBaseUrl: window.location.origin + window.location.pathname
    },
    loggingLevel: 'info'
  },
  projects: [],
  milestones: [],
  weekPlans: [],
  steps: [],
  logs: []
});
