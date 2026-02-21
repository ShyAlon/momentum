import { useState } from 'react';
import { FieldHint } from '../components/FieldHint';
import { TooltipButton } from '../components/TooltipButton';
import { useAppState } from '../state/AppStateContext';

export const SettingsPage = () => {
  const { state, updateSettings, resetAllData } = useAppState();
  const [appBaseUrl, setAppBaseUrl] = useState(state.settings.calendarExport.appBaseUrl);

  return (
    <section data-testid="settings-page">
      <h1>Settings</h1>

      <article className="card">
        <h2>Default Reminder</h2>
        <div className="form-row">
          <label>
            Minutes Before
            <input
              type="number"
              value={state.settings.defaultReminder1.minutesBefore}
              onChange={(e) => updateSettings({ defaultReminder1: { ...state.settings.defaultReminder1, minutesBefore: Number(e.target.value) } })}
              data-testid="settings-reminder1-minutes"
            />
          </label>
          <FieldHint>Hint: 10-60 minutes works well for focused work blocks.</FieldHint>
          <label>
            Type
            <select
              value={state.settings.defaultReminder1.type}
              onChange={(e) => updateSettings({ defaultReminder1: { ...state.settings.defaultReminder1, type: e.target.value as 'DISPLAY' | 'EMAIL' } })}
              data-testid="settings-reminder1-type"
            >
              <option value="DISPLAY">DISPLAY</option>
              <option value="EMAIL">EMAIL</option>
            </select>
          </label>
        </div>
      </article>

      <article className="card">
        <h2>Calendar Export</h2>
        <label>
          App Base URL
          <input value={appBaseUrl} onChange={(e) => setAppBaseUrl(e.target.value)} data-testid="settings-app-base-url" />
        </label>
        <FieldHint>Hint: Use your deployed app URL so calendar links can mark steps done/blocked quickly.</FieldHint>
        <div className="form-row">
          <label className="inline-input">
            <input
              type="checkbox"
              checked={state.settings.calendarExport.includeDeepLinks}
              onChange={(e) => updateSettings({ calendarExport: { ...state.settings.calendarExport, includeDeepLinks: e.target.checked } })}
              data-testid="settings-include-deeplinks"
            />
            Include deep links in ICS description
          </label>
        </div>
        <div className="action-row">
          <TooltipButton
            onClick={() => updateSettings({ calendarExport: { ...state.settings.calendarExport, appBaseUrl } })}
            data-testid="settings-save-calendar"
            tooltip="Save calendar export behavior, including deep-link base URL used in ICS event descriptions."
          >
            Save calendar settings
          </TooltipButton>
        </div>
      </article>

      <article className="card">
        <h2>Developer</h2>
        <TooltipButton
          onClick={resetAllData}
          data-testid="reset-local-data-btn"
          tooltip="Clear all locally stored state for this app in the current browser profile."
        >
          Reset local data
        </TooltipButton>
      </article>
    </section>
  );
};
