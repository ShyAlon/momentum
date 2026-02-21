import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FieldHint } from '../components/FieldHint';
import { TooltipButton } from '../components/TooltipButton';
import { createGoogleCalendarEvents, downloadTextFile, exportIcs } from '../lib/exporters';
import { useAppState } from '../state/AppStateContext';
import { useGoogleAuth } from '../state/GoogleAuthContext';
import { MilestoneMetricType, StepStatus, WeeklyStep } from '../lib/types';

export const ProjectDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    state,
    currentWeekStart,
    setCurrentWeekStart,
    updateProject,
    setPrimaryProject,
    createMilestone,
    activateMilestone,
    updateMilestone,
    completeMilestone,
    createStep,
    updateStep,
    deleteStep,
    logEvent
  } = useAppState();
  const { isLoggedIn, accessToken, requestCalendarAccess } = useGoogleAuth();
  const [tab, setTab] = useState<'goal' | 'milestones' | 'week'>('goal');
  const [goalDraft, setGoalDraft] = useState('');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [metricType, setMetricType] = useState<MilestoneMetricType>('count');
  const [targetValue, setTargetValue] = useState('1');
  const [stepTitle, setStepTitle] = useState('');
  const [selectedStepMilestoneId, setSelectedStepMilestoneId] = useState('');
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [stepDraft, setStepDraft] = useState<{
    title: string;
    status: StepStatus;
    definitionOfDone: string;
    scheduledDate: string;
    startTime: string;
    durationMin: string;
  }>({
    title: '',
    status: 'todo',
    definitionOfDone: '',
    scheduledDate: '',
    startTime: '',
    durationMin: ''
  });

  const project = state.projects.find((p) => p.id === id);
  const milestones = state.milestones.filter((m) => m.projectId === id);
  const projectSteps = state.steps.filter((s) => s.projectId === id);
  const steps = projectSteps.filter((s) => s.weekStart === currentWeekStart);
  const projectWeekStarts = [...new Set(projectSteps.map((s) => s.weekStart))].sort();
  const stepsByMilestone = milestones.map((m) => ({
    milestone: m,
    steps: steps.filter((s) => s.milestoneId === m.id)
  }));

  useEffect(() => {
    if (project) setGoalDraft(project.goalText);
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const fallback = project.activeMilestoneId || milestones[0]?.id || '';
    setSelectedStepMilestoneId((prev) => prev || fallback);
  }, [project, milestones]);

  const openStepEditor = (step: WeeklyStep) => {
    setEditingStepId(step.id);
    setStepDraft({
      title: step.title,
      status: step.status,
      definitionOfDone: step.definitionOfDone || '',
      scheduledDate: step.scheduledDate || '',
      startTime: step.startTime || '',
      durationMin: step.durationMin ? String(step.durationMin) : ''
    });
  };

  const closeStepEditor = () => {
    setEditingStepId(null);
    setStepDraft({
      title: '',
      status: 'todo',
      definitionOfDone: '',
      scheduledDate: '',
      startTime: '',
      durationMin: ''
    });
  };

  if (!project) return <section><h1>Project not found</h1></section>;

  return (
    <section data-testid="project-detail-page">
      <h1>{project.name}</h1>
      <div className="tabs">
        <TooltipButton onClick={() => setTab('goal')} data-testid="tab-goal" tooltip="View and edit the 6-12 month project goal statement.">Goal</TooltipButton>
        <TooltipButton onClick={() => setTab('milestones')} data-testid="tab-milestones" tooltip="Manage planned, active, and completed milestones for this project.">Milestones</TooltipButton>
        <TooltipButton onClick={() => setTab('week')} data-testid="tab-week" tooltip="Define this week’s execution steps, schedule times, and update statuses.">This Week</TooltipButton>
      </div>

      {tab === 'goal' && (
        <div className="card" data-testid="goal-tab">
          <textarea value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} data-testid="goal-textarea" placeholder="State a directional 6-12 month outcome for this project." />
          <FieldHint>Hint: Strong goals include outcome + timeframe + measurable checkpoint.</FieldHint>
          <div className="action-row">
            <TooltipButton
              onClick={() => updateProject(project.id, { goalText: goalDraft })}
              data-testid="save-goal-btn"
              tooltip="Persist your goal edits to local state and include them in future exports."
            >
              Save goal
            </TooltipButton>
            <label className="inline-input">
              <input
                type="checkbox"
                checked={project.isPrimary}
                onChange={() => setPrimaryProject(project.id)}
                data-testid="set-primary-toggle"
              />
              Set as Primary
            </label>
          </div>
        </div>
      )}

      {tab === 'milestones' && (
        <div className="card" data-testid="milestones-tab">
          <h2>Milestones</h2>
          <div className="form-row">
            <input placeholder="Milestone title" value={milestoneTitle} onChange={(e) => setMilestoneTitle(e.target.value)} data-testid="milestone-title-input" />
            <FieldHint>Hint: Milestones should be measurable and independently completable.</FieldHint>
            <select value={metricType} onChange={(e) => setMetricType(e.target.value as MilestoneMetricType)} data-testid="milestone-metric-input">
              <option value="count">count</option>
              <option value="numeric">numeric</option>
              <option value="boolean">boolean</option>
            </select>
            <input value={targetValue} onChange={(e) => setTargetValue(e.target.value)} data-testid="milestone-target-input" placeholder="Target value (e.g., 30)" />
          </div>
          <div className="action-row">
            <TooltipButton
              onClick={() => {
                createMilestone({
                  projectId: project.id,
                  title: milestoneTitle,
                  metricType,
                  targetValue: metricType === 'boolean' ? targetValue === 'true' : Number(targetValue || 0)
                });
                setMilestoneTitle('');
              }}
              data-testid="create-milestone-btn"
              tooltip="Create a new milestone for this project. If no active milestone exists, this one becomes active automatically."
            >
              Create milestone
            </TooltipButton>
          </div>

          {milestones.length > 0 && (
            <div className="table-wrap">
              <table className="milestones-table" data-testid="milestones-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Progress</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {milestones.map((m) => (
                    <tr
                      key={m.id}
                      data-testid={`milestone-row-${m.id}`}
                      className="clickable-row"
                      onClick={() => navigate(`/project/${project.id}/milestone/${m.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(`/project/${project.id}/milestone/${m.id}`);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Open milestone ${m.title}`}
                    >
                      <td>{m.title}</td>
                      <td>{m.status}</td>
                      <td>{String(m.currentValue)} / {String(m.targetValue)}</td>
                      <td>
                        <div className="action-row">
                          {m.status !== 'active' && (
                            <TooltipButton
                              onClick={(e) => {
                                e.stopPropagation();
                                activateMilestone(project.id, m.id);
                              }}
                              data-testid={`activate-milestone-${m.id}`}
                              tooltip="Set this milestone as the active execution target for upcoming weekly steps."
                            >
                              Activate
                            </TooltipButton>
                          )}
                          <TooltipButton
                            onClick={(e) => {
                              e.stopPropagation();
                              const next = typeof m.currentValue === 'number' ? m.currentValue + 1 : !m.currentValue;
                              updateMilestone(m.id, { currentValue: next });
                            }}
                            data-testid={`milestone-progress-${m.id}`}
                            tooltip="Increment or toggle the milestone progress value to reflect your latest real-world progress."
                          >
                            Update progress
                          </TooltipButton>
                          {m.status !== 'completed' && (
                            <TooltipButton
                              onClick={(e) => {
                                e.stopPropagation();
                                completeMilestone(m.id);
                              }}
                              data-testid={`complete-milestone-${m.id}`}
                              tooltip="Mark this milestone completed and clear it from the active slot on this project."
                            >
                              Mark complete
                            </TooltipButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'week' && (
        <div className="card" data-testid="week-tab">
          <h2>This Week</h2>
          <label className="inline-input">
            Viewing Week Start
            <input
              type="date"
              value={currentWeekStart}
              onChange={(e) => setCurrentWeekStart(e.target.value)}
              data-testid="project-week-start-input"
            />
          </label>
          {steps.length === 0 && projectWeekStarts.length > 0 && !projectWeekStarts.includes(currentWeekStart) && (
            <div className="action-row">
              <p className="muted" data-testid="project-week-empty-hint">
                No steps for this week. This project has steps in: {projectWeekStarts.join(', ')}
              </p>
              <TooltipButton
                onClick={() => setCurrentWeekStart(projectWeekStarts[projectWeekStarts.length - 1])}
                data-testid="project-jump-existing-week-btn"
                tooltip="Jump to the most recent week that has steps for this project."
              >
                Jump to week with steps
              </TooltipButton>
            </div>
          )}
          <div className="form-row">
            <input value={stepTitle} onChange={(e) => setStepTitle(e.target.value)} placeholder="Step title" data-testid="step-title-input" />
            <select
              value={selectedStepMilestoneId}
              onChange={(e) => setSelectedStepMilestoneId(e.target.value)}
              data-testid="step-milestone-select"
            >
              <option value="">Select milestone</option>
              {milestones.map((m) => (
                <option key={m.id} value={m.id}>{m.title}</option>
              ))}
            </select>
          </div>
          <div className="action-row">
            <TooltipButton
              onClick={() => {
                if (!selectedStepMilestoneId) return;
                createStep({
                  projectId: project.id,
                  milestoneId: selectedStepMilestoneId,
                  weekStart: currentWeekStart,
                  title: stepTitle
                });
                setStepTitle('');
              }}
              data-testid="create-step-btn"
              tooltip="Add a new concrete weekly step. You can schedule date/time below for ICS export."
              disabled={!selectedStepMilestoneId}
            >
              Add step
            </TooltipButton>
          </div>
          {milestones.length === 0 && <p className="muted">Create a milestone first to add steps.</p>}

          {stepsByMilestone.map(({ milestone, steps: milestoneSteps }) => (
            <section key={milestone.id} className="card sub-card" data-testid={`steps-group-${milestone.id}`}>
              <h3>{milestone.title}</h3>
              {milestoneSteps.map((s) => (
                <article key={s.id} className="card sub-card milestone-step-compact" data-testid={`step-${s.id}`}>
                  <div className="milestone-step-compact-head">
                    <p className="milestone-step-title" data-testid={`step-title-text-${s.id}`}>{s.title}</p>
                    <span className="pill" data-testid={`step-status-text-${s.id}`}>{s.status}</span>
                  </div>
                  <p className="muted compact-meta">
                    Week: {s.weekStart} | Schedule: {s.scheduledDate ? `${s.scheduledDate} ${s.startTime || ''}`.trim() : 'Not scheduled'} | Duration: {s.durationMin || state.settings.defaultStepDurationMin} min
                  </p>
                  <p className="muted compact-dod">DoD: {s.definitionOfDone || 'Not set'}</p>
                  <div className="action-row actions-right">
                    <TooltipButton
                      onClick={() => openStepEditor(s)}
                      data-testid={`step-edit-${s.id}`}
                      tooltip="Open an edit dialog for this weekly step."
                    >
                      Edit
                    </TooltipButton>
                    <TooltipButton
                      onClick={() => deleteStep(s.id)}
                      data-testid={`delete-step-${s.id}`}
                      tooltip="Delete this weekly step from the current week plan."
                    >
                      Delete
                    </TooltipButton>
                  </div>
                </article>
              ))}
              {milestoneSteps.length === 0 && <p className="muted">No steps yet for this milestone in this week.</p>}
            </section>
          ))}

          <TooltipButton
            onClick={async () => {
              logEvent('info', 'EXPORT_ICS_START', { scope: 'project', projectId: project.id, weekStart: currentWeekStart });
              if (isLoggedIn) {
                const token = accessToken || await requestCalendarAccess();
                if (token) {
                  const res = await createGoogleCalendarEvents(state, steps, token);
                  logEvent('info', 'EXPORT_ICS_END', { eventsCount: res.createdCount, skippedCount: res.skippedCount, projectId: project.id, mode: 'google-calendar' });
                  if (res.skippedCount > 0) logEvent('warn', 'EXPORT_ICS_SKIPPED_STEP', { skippedCount: res.skippedCount, projectId: project.id });
                  if (res.failedCount > 0) logEvent('error', 'ERROR_UNCAUGHT', { source: 'google-calendar-create', failedCount: res.failedCount, projectId: project.id });
                  window.alert(`Google Calendar: created ${res.createdCount} event(s), skipped ${res.skippedCount}, failed ${res.failedCount}.`);
                  return;
                }
              }
              const res = exportIcs(state, steps);
              downloadTextFile(res.filename, res.content);
              logEvent('info', 'EXPORT_ICS_END', { eventsCount: res.exportedCount, skippedCount: res.skippedCount, projectId: project.id, mode: 'ics-download' });
              if (res.skippedCount > 0) logEvent('warn', 'EXPORT_ICS_SKIPPED_STEP', { skippedCount: res.skippedCount, projectId: project.id });
            }}
            data-testid="project-export-ics-btn"
            tooltip="If signed in, create this project’s scheduled steps in Google Calendar directly; otherwise download an ICS file."
          >
            {isLoggedIn ? 'Send this project to Google Calendar' : 'Export this project’s calendar (.ics)'}
          </TooltipButton>
        </div>
      )}

      {editingStepId && (
        <div className="modal-backdrop" data-testid="project-step-edit-modal-backdrop">
          <article className="card modal-card" role="dialog" aria-modal="true" data-testid="project-step-edit-modal">
            <h2>Edit Weekly Step</h2>
            <div className="grid">
              <label>
                Title
                <input
                  value={stepDraft.title}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, title: e.target.value }))}
                  data-testid="project-step-edit-title"
                />
              </label>
              <label>
                Status
                <select
                  value={stepDraft.status}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, status: e.target.value as StepStatus }))}
                  data-testid="project-step-edit-status"
                >
                  <option value="todo">todo</option>
                  <option value="doing">doing</option>
                  <option value="done">done</option>
                  <option value="blocked">blocked</option>
                </select>
              </label>
            </div>

            <label>
              Definition of done
              <textarea
                value={stepDraft.definitionOfDone}
                onChange={(e) => setStepDraft((prev) => ({ ...prev, definitionOfDone: e.target.value }))}
                data-testid="project-step-edit-dod"
              />
            </label>

            <div className="form-row">
              <label>
                Date
                <input
                  type="date"
                  value={stepDraft.scheduledDate}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, scheduledDate: e.target.value }))}
                  data-testid="project-step-edit-date"
                />
              </label>
              <label>
                Start time
                <input
                  type="time"
                  value={stepDraft.startTime}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, startTime: e.target.value }))}
                  data-testid="project-step-edit-time"
                />
              </label>
              <label>
                Duration (min)
                <input
                  type="number"
                  min={1}
                  value={stepDraft.durationMin}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, durationMin: e.target.value }))}
                  data-testid="project-step-edit-duration"
                />
              </label>
            </div>

            <div className="action-row actions-right">
              <TooltipButton
                onClick={() => {
                  updateStep(editingStepId, {
                    title: stepDraft.title.trim() || 'Untitled step',
                    status: stepDraft.status,
                    definitionOfDone: stepDraft.definitionOfDone.trim() || undefined,
                    scheduledDate: stepDraft.scheduledDate || undefined,
                    startTime: stepDraft.startTime || undefined,
                    durationMin: stepDraft.durationMin ? Number(stepDraft.durationMin) : undefined
                  });
                  closeStepEditor();
                }}
                data-testid="project-step-edit-save"
                tooltip="Save weekly step edits and close this dialog."
              >
                Save changes
              </TooltipButton>
              <TooltipButton
                onClick={closeStepEditor}
                data-testid="project-step-edit-cancel"
                tooltip="Close this dialog without saving edits."
              >
                Cancel
              </TooltipButton>
            </div>
          </article>
        </div>
      )}
    </section>
  );
};
