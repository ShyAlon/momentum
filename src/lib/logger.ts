import { AppState, LogEntry, LogLevel } from './types';
import { clampLogSize, nowIso } from './utils';

const order: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

export const shouldLog = (current: LogLevel, level: LogLevel): boolean => order[level] >= order[current];

export const appendLog = (
  state: AppState,
  level: LogLevel,
  event: string,
  payload?: Record<string, unknown>,
  context?: LogEntry['context']
): AppState => {
  if (!shouldLog(state.settings.loggingLevel, level)) return state;
  const entry: LogEntry = {
    timestamp: nowIso(),
    level,
    event,
    payload,
    context
  };
  return {
    ...state,
    logs: clampLogSize([...state.logs, entry])
  };
};
