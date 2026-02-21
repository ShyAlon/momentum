import { useMemo, useState } from 'react';
import { FieldHint } from '../components/FieldHint';
import { TooltipButton } from '../components/TooltipButton';
import { createGoogleCalendarEvents, downloadTextFile, exportCsvTables, exportIcs, exportJson } from '../lib/exporters';
import { ImportMode } from '../lib/types';
import { validateAppStateSchema } from '../lib/schemaValidation';
import { useAppState } from '../state/AppStateContext';
import { useGoogleAuth } from '../state/GoogleAuthContext';

export const DataPage = () => {
  const { state, currentWeekStart, importState, logEvent } = useAppState();
  const { isLoggedIn, accessToken, requestCalendarAccess } = useGoogleAuth();
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [jsonText, setJsonText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [resultMessage, setResultMessage] = useState('');

  const previewStats = useMemo(() => ({
    projects: state.projects.length,
    milestones: state.milestones.length,
    weekPlans: state.weekPlans.length,
    steps: state.steps.length,
    logs: state.logs.length
  }), [state]);

  const importParsed = (candidate: unknown) => {
    const normalizedCandidate = (() => {
      if (typeof candidate !== 'object' || candidate === null) return candidate;
      const root = candidate as Record<string, unknown>;
      if (!Array.isArray(root.steps) || !Array.isArray(root.projects) || !Array.isArray(root.milestones)) return candidate;

      const projects = root.projects as Array<Record<string, unknown>>;
      const milestones = root.milestones as Array<Record<string, unknown>>;
      const steps = root.steps as Array<Record<string, unknown>>;

      const firstMilestoneByProject = new Map<string, string>();
      milestones.forEach((m) => {
        const pid = typeof m.projectId === 'string' ? m.projectId : '';
        const mid = typeof m.id === 'string' ? m.id : '';
        if (pid && mid && !firstMilestoneByProject.has(pid)) firstMilestoneByProject.set(pid, mid);
      });

      const activeMilestoneByProject = new Map<string, string>();
      projects.forEach((p) => {
        const pid = typeof p.id === 'string' ? p.id : '';
        const active = typeof p.activeMilestoneId === 'string' ? p.activeMilestoneId : '';
        if (pid && active) activeMilestoneByProject.set(pid, active);
      });

      const patchedSteps = steps.map((s) => {
        if (typeof s.milestoneId === 'string' && s.milestoneId) return s;
        const pid = typeof s.projectId === 'string' ? s.projectId : '';
        const fallback = activeMilestoneByProject.get(pid) || firstMilestoneByProject.get(pid);
        if (!fallback) return s;
        return { ...s, milestoneId: fallback };
      });

      return { ...root, steps: patchedSteps };
    })();

    const validation = validateAppStateSchema(normalizedCandidate);
    if (!validation.ok) {
      setErrors(validation.errors.map((e) => `${e.path}: ${e.message}`));
      setResultMessage('Import rejected: schema validation failed.');
      return;
    }

    const { conflictCount } = importState(validation.data, importMode);
    setErrors([]);
    setResultMessage(conflictCount > 0 ? `Import completed with ${conflictCount} conflict(s) resolved by latest updatedAt.` : 'Import completed successfully.');
  };

  const onImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      importParsed(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown parse error';
      setErrors([`$root: Invalid JSON syntax (${message})`]);
      setResultMessage('Import rejected: invalid JSON syntax.');
    }
  };

  const onImportPasted = () => {
    try {
      const parsed = JSON.parse(jsonText);
      importParsed(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown parse error';
      setErrors([`$root: Invalid JSON syntax (${message})`]);
      setResultMessage('Import rejected: invalid JSON syntax.');
    }
  };

  const onExportJson = () => {
    logEvent('info', 'EXPORT_JSON_START');
    const res = exportJson(state);
    downloadTextFile(res.filename, res.content);
    logEvent('info', 'EXPORT_JSON_END', { bytes: res.bytes });
  };

  const onExportCsv = () => {
    const res = exportCsvTables(state);
    downloadTextFile(res.filename, res.content);
  };

  const onExportIcs = async () => {
    const weekSteps = state.steps.filter((s) => s.weekStart === currentWeekStart);
    logEvent('info', 'EXPORT_ICS_START', { scope: 'all-projects-week', weekStart: currentWeekStart });
    if (isLoggedIn) {
      const token = accessToken || await requestCalendarAccess();
      if (token) {
        const res = await createGoogleCalendarEvents(state, weekSteps, token);
        logEvent('info', 'EXPORT_ICS_END', { eventsCount: res.createdCount, skippedCount: res.skippedCount, mode: 'google-calendar' });
        if (res.skippedCount > 0) logEvent('warn', 'EXPORT_ICS_SKIPPED_STEP', { skippedCount: res.skippedCount });
        if (res.failedCount > 0) logEvent('error', 'ERROR_UNCAUGHT', { source: 'google-calendar-create', failedCount: res.failedCount });
        setResultMessage(`Google Calendar: created ${res.createdCount} event(s), skipped ${res.skippedCount}, failed ${res.failedCount}.`);
        if (res.failedCount > 0) setErrors(res.errors);
        return;
      }
    }

    const res = exportIcs(state, weekSteps);
    downloadTextFile(res.filename, res.content);
    logEvent('info', 'EXPORT_ICS_END', { eventsCount: res.exportedCount, skippedCount: res.skippedCount, mode: 'ics-download' });
    if (res.skippedCount > 0) logEvent('warn', 'EXPORT_ICS_SKIPPED_STEP', { skippedCount: res.skippedCount });
    setResultMessage(`Downloaded ICS: ${res.exportedCount} event(s), skipped ${res.skippedCount}.`);
  };

  return (
    <section data-testid="data-page">
      <h1>Data Import / Export</h1>
      <p className="muted" data-testid="data-preview-stats">
        Current state: {previewStats.projects} projects, {previewStats.milestones} milestones, {previewStats.weekPlans} week plans, {previewStats.steps} steps.
      </p>

      <article className="card">
        <h2>Export</h2>
        <div className="action-row">
          <TooltipButton data-testid="data-export-json" onClick={onExportJson} tooltip="Download a complete JSON backup of app state for transfer or restore.">
            Export JSON
          </TooltipButton>
          <TooltipButton data-testid="data-export-csv" onClick={onExportCsv} tooltip="Download CSV tables for Projects, Milestones, and WeeklySteps.">
            Export CSV
          </TooltipButton>
          <TooltipButton data-testid="data-export-ics" onClick={onExportIcs} tooltip="If signed in, create events in Google Calendar directly; otherwise download an ICS file.">
            {isLoggedIn ? 'Send to Google Calendar' : 'Export Calendar (.ics)'}
          </TooltipButton>
        </div>
      </article>

      <article className="card">
        <h2>Import</h2>
        <label className="inline-input">
          Import Mode
          <select value={importMode} onChange={(e) => setImportMode(e.target.value as ImportMode)} data-testid="data-import-mode">
            <option value="merge">Merge</option>
            <option value="replace">Replace everything</option>
          </select>
        </label>
        <FieldHint>Hint: Merge keeps newer entities by `updatedAt`; Replace fully overwrites local projects/milestones/steps.</FieldHint>

        <div className="action-row">
          <label className="file-btn has-tooltip" data-testid="data-import-file" title="Upload a full JSON export file to import." data-tooltip="Upload JSON file for import validation and apply.">
            Upload JSON File
            <input
              type="file"
              accept="application/json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                await onImportFile(file);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>

        <label htmlFor="json-paste">Paste JSON</label>
        <textarea
          id="json-paste"
          data-testid="data-import-json-text"
          placeholder="Paste full Momentum OS export JSON here..."
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
        />
        <div className="action-row">
          <TooltipButton
            data-testid="data-validate-import"
            onClick={onImportPasted}
            tooltip="Validate pasted JSON against Momentum OS schema and import if valid."
          >
            Validate & Import Pasted JSON
          </TooltipButton>
        </div>

        {resultMessage && <p data-testid="data-import-result">{resultMessage}</p>}

        {errors.length > 0 && (
          <div className="error-box" data-testid="data-import-errors">
            <h3>Validation errors ({errors.length})</h3>
            <ul>
              {errors.map((err, idx) => (
                <li key={`${err}-${idx}`}>{err}</li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </section>
  );
};
