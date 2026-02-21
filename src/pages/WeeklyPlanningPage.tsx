import { useEffect, useMemo, useState } from 'react';
import { FieldHint } from '../components/FieldHint';
import { TooltipButton } from '../components/TooltipButton';
import { createGoogleCalendarEvents, exportIcs, downloadTextFile } from '../lib/exporters';
import { useAppState } from '../state/AppStateContext';
import { useGoogleAuth } from '../state/GoogleAuthContext';

export const WeeklyPlanningPage = () => {
  const { state, currentWeekStart, setCurrentWeekStart, ensureWeekPlan, createStep, logEvent } = useAppState();
  const { isLoggedIn, accessToken, requestCalendarAccess } = useGoogleAuth();
  const [stepTitle, setStepTitle] = useState<Record<string, string>>({});
  const [selectedMilestoneByProject, setSelectedMilestoneByProject] = useState<Record<string, string>>({});
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    if (currentWeekStart < todayIso) {
      setCurrentWeekStart(todayIso);
    }
  }, [currentWeekStart, todayIso, setCurrentWeekStart]);

  const plans = state.projects.map((project) => ({
    project,
    milestones: state.milestones.filter((m) => m.projectId === project.id),
    milestone: state.milestones.find((m) => m.id === project.activeMilestoneId)
  }));

  const addStep = (projectId: string, milestoneId: string) => {
    const title = stepTitle[projectId]?.trim();
    if (!title || !milestoneId) return;
    ensureWeekPlan(currentWeekStart);
    createStep({ projectId, milestoneId, weekStart: currentWeekStart, title });
    setStepTitle((prev) => ({ ...prev, [projectId]: '' }));
  };

  return (
    <section data-testid="weekly-planning-page">
      <h1>Weekly Planning</h1>
      <label className="inline-input">
        Week Start
        <input
          type="date"
          min={todayIso}
          value={currentWeekStart < todayIso ? todayIso : currentWeekStart}
          onChange={(e) => {
            const selected = e.target.value;
            setCurrentWeekStart(selected < todayIso ? todayIso : selected);
          }}
          data-testid="week-start-input"
        />
      </label>
      <FieldHint>Hint: Plan 3-7 steps per project, each scoped to a single clear outcome.</FieldHint>

      <div className="grid">
        {plans.map(({ project, milestone, milestones }) => {
          const selectedMilestoneId = selectedMilestoneByProject[project.id] || project.activeMilestoneId || milestones[0]?.id || '';
          return (
          <article key={project.id} className="card" data-testid={`planning-project-${project.id}`}>
            <h3>{project.name}</h3>
            <p>Active milestone: {milestone?.title || 'None selected'}</p>
            <select
              value={selectedMilestoneId}
              onChange={(e) => setSelectedMilestoneByProject((prev) => ({ ...prev, [project.id]: e.target.value }))}
              data-testid={`planning-milestone-select-${project.id}`}
            >
              <option value="">Select milestone</option>
              {milestones.map((m) => (
                <option key={m.id} value={m.id}>{m.title}</option>
              ))}
            </select>
            <input
              placeholder="Add weekly step"
              value={stepTitle[project.id] || ''}
              onChange={(e) => setStepTitle((prev) => ({ ...prev, [project.id]: e.target.value }))}
              data-testid={`planning-step-input-${project.id}`}
            />
            <TooltipButton
              onClick={() => addStep(project.id, selectedMilestoneId)}
              data-testid={`planning-add-step-${project.id}`}
              tooltip="Add this weekly step into the selected week plan for the active milestone."
              disabled={!selectedMilestoneId}
            >
              Add Step
            </TooltipButton>
            {milestones.length === 0 && <p className="muted">Create a milestone first to add steps.</p>}
          </article>
        )})}
      </div>

      <TooltipButton
        onClick={async () => {
          const weekSteps = state.steps.filter((s) => s.weekStart === currentWeekStart);
          logEvent('info', 'EXPORT_ICS_START', { scope: 'all-projects-week', weekStart: currentWeekStart });
          if (isLoggedIn) {
            const token = accessToken || await requestCalendarAccess();
            if (token) {
              const res = await createGoogleCalendarEvents(state, weekSteps, token);
              logEvent('info', 'EXPORT_ICS_END', { eventsCount: res.createdCount, skippedCount: res.skippedCount, mode: 'google-calendar' });
              if (res.skippedCount > 0) logEvent('warn', 'EXPORT_ICS_SKIPPED_STEP', { skippedCount: res.skippedCount });
              if (res.failedCount > 0) logEvent('error', 'ERROR_UNCAUGHT', { source: 'google-calendar-create', failedCount: res.failedCount });
              window.alert(`Google Calendar: created ${res.createdCount} event(s), skipped ${res.skippedCount}, failed ${res.failedCount}.`);
              return;
            }
          }
          const res = exportIcs(state, weekSteps);
          downloadTextFile(res.filename, res.content);
          logEvent('info', 'EXPORT_ICS_END', { eventsCount: res.exportedCount, skippedCount: res.skippedCount, mode: 'ics-download' });
          if (res.skippedCount > 0) logEvent('warn', 'EXPORT_ICS_SKIPPED_STEP', { skippedCount: res.skippedCount });
        }}
        data-testid="planning-generate-ics"
        tooltip="If signed in, create all scheduled current-week events in Google Calendar directly; otherwise download one ICS file."
      >
        {isLoggedIn ? 'Send Current Week to Google Calendar' : 'Generate Calendar (.ics) for all projects'}
      </TooltipButton>
    </section>
  );
};
