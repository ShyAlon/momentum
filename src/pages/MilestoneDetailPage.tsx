import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TooltipButton } from '../components/TooltipButton';
import { MilestoneMetricType, MilestoneStatus, StepStatus, WeeklyStep } from '../lib/types';
import { useAppState } from '../state/AppStateContext';

export const MilestoneDetailPage = () => {
  const { id, milestoneId } = useParams();
  const { state, activateMilestone, updateMilestone, completeMilestone, updateStep, deleteStep } = useAppState();

  const project = state.projects.find((p) => p.id === id);
  const milestone = state.milestones.find((m) => m.id === milestoneId && m.projectId === id);
  const milestoneSteps = state.steps.filter((s) => s.milestoneId === milestoneId && s.projectId === id);

  const [title, setTitle] = useState('');
  const [metricType, setMetricType] = useState<MilestoneMetricType>('count');
  const [targetValue, setTargetValue] = useState('0');
  const [currentValue, setCurrentValue] = useState('0');
  const [status, setStatus] = useState<MilestoneStatus>('planned');
  const [isEditing, setIsEditing] = useState(false);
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

  useEffect(() => {
    if (!milestone) return;
    setTitle(milestone.title);
    setMetricType(milestone.metricType);
    setTargetValue(String(milestone.targetValue));
    setCurrentValue(String(milestone.currentValue));
    setStatus(milestone.status);
  }, [milestone]);

  if (!project || !milestone) {
    return (
      <section>
        <h1>Milestone not found</h1>
      </section>
    );
  }

  const projectNameShort = project.name.length > 50 ? `${project.name.slice(0, 50)}...` : project.name;

  const parseValue = (value: string): number | boolean => {
    if (metricType === 'boolean') return value === 'true';
    return Number(value || 0);
  };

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

  const resetDraft = () => {
    setTitle(milestone.title);
    setMetricType(milestone.metricType);
    setTargetValue(String(milestone.targetValue));
    setCurrentValue(String(milestone.currentValue));
    setStatus(milestone.status);
  };

  return (
    <section data-testid="milestone-detail-page">
      <h1 className="milestone-title-row">
        <Link
          to={`/project/${project.id}`}
          data-testid="milestone-title-project-link"
          className="text-link has-tooltip"
          title={`Open project: ${project.name}`}
          data-tooltip="Open project page"
        >
          {projectNameShort}
        </Link>
        <span className="milestone-title-sep">/</span>
        <span>{milestone.title}</span>
      </h1>
      <article className="card" data-testid="milestone-detail-card">
        <p className="muted">Milestone details and editing controls</p>

        {!isEditing && (
          <div className="stat-grid" data-testid="milestone-view-mode">
            <div className="stat-card"><p className="muted">Title</p><p>{milestone.title}</p></div>
            <div className="stat-card"><p className="muted">Metric Type</p><p>{milestone.metricType}</p></div>
            <div className="stat-card"><p className="muted">Target Value</p><p>{String(milestone.targetValue)}</p></div>
            <div className="stat-card"><p className="muted">Current Value</p><p>{String(milestone.currentValue)}</p></div>
            <div className="stat-card"><p className="muted">Status</p><p>{milestone.status}</p></div>
          </div>
        )}

        {isEditing && (
          <div className="grid" data-testid="milestone-edit-mode">
            <label>
              Title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="milestone-edit-title"
              />
            </label>

            <label>
              Metric Type
              <select
                value={metricType}
                onChange={(e) => setMetricType(e.target.value as MilestoneMetricType)}
                data-testid="milestone-edit-metric-type"
              >
                <option value="count">count</option>
                <option value="numeric">numeric</option>
                <option value="boolean">boolean</option>
              </select>
            </label>

            <label>
              Target Value
              {metricType === 'boolean' ? (
                <select value={targetValue} onChange={(e) => setTargetValue(e.target.value)} data-testid="milestone-edit-target-value">
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              ) : (
                <input
                  type="number"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  data-testid="milestone-edit-target-value"
                />
              )}
            </label>

            <label>
              Current Value
              {metricType === 'boolean' ? (
                <select value={currentValue} onChange={(e) => setCurrentValue(e.target.value)} data-testid="milestone-edit-current-value">
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              ) : (
                <input
                  type="number"
                  value={currentValue}
                  onChange={(e) => setCurrentValue(e.target.value)}
                  data-testid="milestone-edit-current-value"
                />
              )}
            </label>

            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value as MilestoneStatus)} data-testid="milestone-edit-status">
                <option value="planned">planned</option>
                <option value="active">active</option>
                <option value="completed">completed</option>
              </select>
            </label>
          </div>
        )}

        <div className="action-row actions-right">
          {!isEditing && (
            <TooltipButton
              onClick={() => setIsEditing(true)}
              data-testid="milestone-detail-edit-toggle"
              tooltip="Switch this milestone box into edit mode."
            >
              Edit milestone
            </TooltipButton>
          )}
          {isEditing && (
            <>
              <TooltipButton
                onClick={() => {
                  updateMilestone(milestone.id, {
                    title: title.trim() || milestone.title,
                    metricType,
                    targetValue: parseValue(targetValue),
                    currentValue: parseValue(currentValue),
                    status
                  });
                  setIsEditing(false);
                }}
                data-testid="milestone-detail-save"
                tooltip="Save milestone edits for title, metric, target/current values, and status."
              >
                Save changes
              </TooltipButton>
              <TooltipButton
                onClick={() => {
                  resetDraft();
                  setIsEditing(false);
                }}
                data-testid="milestone-detail-cancel-edit"
                tooltip="Discard unsaved edits and switch back to view mode."
              >
                Cancel edits
              </TooltipButton>
            </>
          )}
          {milestone.status !== 'active' && (
            <TooltipButton
              onClick={() => activateMilestone(project.id, milestone.id)}
              data-testid="milestone-detail-activate"
              tooltip="Activate this milestone for the project."
            >
              Activate
            </TooltipButton>
          )}
          <TooltipButton
            onClick={() => {
              const next = typeof milestone.currentValue === 'number' ? milestone.currentValue + 1 : !milestone.currentValue;
              updateMilestone(milestone.id, { currentValue: next });
            }}
            data-testid="milestone-detail-update-progress"
            tooltip="Update milestone progress by incrementing/toggling the current value."
          >
            Update progress
          </TooltipButton>
          {milestone.status !== 'completed' && (
            <TooltipButton
              onClick={() => completeMilestone(milestone.id)}
              data-testid="milestone-detail-complete"
              tooltip="Mark this milestone completed."
            >
              Mark complete
            </TooltipButton>
          )}
        </div>
      </article>

      <article className="card" data-testid="milestone-steps-card">
        <h2>Steps Under This Milestone</h2>
        {milestoneSteps.length === 0 && <p className="muted">No steps currently linked to this milestone.</p>}
        {milestoneSteps.map((step) => (
          <article key={step.id} className="card sub-card milestone-step-compact" data-testid={`milestone-step-${step.id}`}>
            <div className="milestone-step-compact-head">
              <p className="milestone-step-title" data-testid={`milestone-step-title-text-${step.id}`}>{step.title}</p>
              <span className="pill" data-testid={`milestone-step-status-text-${step.id}`}>{step.status}</span>
            </div>

            <p className="muted compact-meta">
              Week: {step.weekStart} | Schedule: {step.scheduledDate ? `${step.scheduledDate} ${step.startTime || ''}`.trim() : 'Not scheduled'} | Duration: {step.durationMin || state.settings.defaultStepDurationMin} min
            </p>
            <p className="muted compact-dod">DoD: {step.definitionOfDone || 'Not set'}</p>
            <div className="action-row actions-right">
              <TooltipButton
                onClick={() => openStepEditor(step)}
                data-testid={`milestone-step-edit-${step.id}`}
                tooltip="Open an edit dialog for this step."
              >
                Edit step
              </TooltipButton>
              <TooltipButton
                onClick={() => deleteStep(step.id)}
                data-testid={`milestone-step-delete-${step.id}`}
                tooltip="Delete this step from the milestone."
              >
                Delete step
              </TooltipButton>
            </div>
          </article>
        ))}
      </article>

      {editingStepId && (
        <div className="modal-backdrop" data-testid="milestone-step-edit-modal-backdrop">
          <article className="card modal-card" role="dialog" aria-modal="true" data-testid="milestone-step-edit-modal">
            <h2>Edit Step</h2>
            <div className="grid">
              <label>
                Title
                <input
                  value={stepDraft.title}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, title: e.target.value }))}
                  data-testid="milestone-step-edit-title"
                />
              </label>
              <label>
                Status
                <select
                  value={stepDraft.status}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, status: e.target.value as StepStatus }))}
                  data-testid="milestone-step-edit-status"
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
                data-testid="milestone-step-edit-dod"
              />
            </label>

            <div className="form-row">
              <label>
                Date
                <input
                  type="date"
                  value={stepDraft.scheduledDate}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, scheduledDate: e.target.value }))}
                  data-testid="milestone-step-edit-date"
                />
              </label>
              <label>
                Start time
                <input
                  type="time"
                  value={stepDraft.startTime}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, startTime: e.target.value }))}
                  data-testid="milestone-step-edit-time"
                />
              </label>
              <label>
                Duration (min)
                <input
                  type="number"
                  min={1}
                  value={stepDraft.durationMin}
                  onChange={(e) => setStepDraft((prev) => ({ ...prev, durationMin: e.target.value }))}
                  data-testid="milestone-step-edit-duration"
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
                data-testid="milestone-step-edit-save"
                tooltip="Save step edits and close this dialog."
              >
                Save changes
              </TooltipButton>
              <TooltipButton
                onClick={closeStepEditor}
                data-testid="milestone-step-edit-cancel"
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
