import { Link } from 'react-router-dom';
import { AppState, Project } from '../lib/types';
import { activeMilestoneTitle, projectStepsForWeek, velocityFromSteps } from '../lib/selectors';

export const ProjectCard = ({ state, project, weekStart }: { state: AppState; project: Project; weekStart: string }) => {
  const steps = projectStepsForWeek(state, project.id, weekStart);
  const velocity = velocityFromSteps(steps);
  const activeMilestone = project.activeMilestoneId ? state.milestones.find((m) => m.id === project.activeMilestoneId) : null;
  const progress = activeMilestone && typeof activeMilestone.targetValue === 'number' && typeof activeMilestone.currentValue === 'number' && activeMilestone.targetValue > 0
    ? Math.min(100, Math.round((activeMilestone.currentValue / activeMilestone.targetValue) * 100))
    : activeMilestone?.status === 'completed' ? 100 : 0;

  return (
    <Link
      to={`/project/${project.id}`}
      data-testid={`open-project-${project.id}`}
      className="project-card-link has-tooltip"
      title="Open this project workspace to edit goals, milestones, and weekly steps."
      data-tooltip="Open project workspace"
    >
      <article className="card project-card" data-testid={`project-card-${project.id}`}>
        <div className="card-row">
          <h3>{project.name}</h3>
        </div>
        <p className="muted">{project.goalText || 'No goal set'}</p>
        <p><strong>Active milestone:</strong> {activeMilestoneTitle(state, project)}</p>
        <div className="progress-track" aria-label="milestone-progress">
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <p><strong>This week:</strong> {velocity.completed}/{velocity.planned} done</p>
      </article>
    </Link>
  );
};
