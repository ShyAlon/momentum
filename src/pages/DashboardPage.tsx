import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProjectCard } from '../components/ProjectCard';
import { TooltipButton } from '../components/TooltipButton';
import { stepsForWeek, velocityFromSteps } from '../lib/selectors';
import { useAppState } from '../state/AppStateContext';

export const DashboardPage = () => {
  const { state, currentWeekStart } = useAppState();
  const navigate = useNavigate();

  const primary = state.projects.find((p) => p.isPrimary);
  const secondary = state.projects.filter((p) => !p.isPrimary);
  const globalVelocity = velocityFromSteps(stepsForWeek(state, currentWeekStart));

  const actionButtons = useMemo(() => [
    {
      id: 'quick-create-project',
      label: 'Create Project',
      tooltip: 'Open the dedicated project creation screen.',
      action: () => navigate('/projects/new')
    },
    {
      id: 'quick-planning',
      label: 'Weekly Planning',
      tooltip: 'Open the weekly planning workspace to define this week’s concrete steps for each project and milestone.',
      action: () => navigate('/planning')
    },
    {
      id: 'quick-review',
      label: 'Weekly Review',
      tooltip: 'Run the weekly reflection prompts, confirm primary-project momentum, and archive the week when finished.',
      action: () => navigate('/review')
    },
    {
      id: 'quick-data-page',
      label: 'Data Import / Export',
      tooltip: 'Open the dedicated data center for JSON/CSV/ICS export and JSON import from file or pasted text.',
      action: () => navigate('/data')
    }
  ], [navigate]);

  return (
    <section data-testid="dashboard-page">
      <h1>Projects Dashboard</h1>
      <p data-testid="global-velocity">Global weekly velocity: {globalVelocity.completed}/{globalVelocity.planned}</p>

      <div className="action-row fade-in-section">
        {actionButtons.map((btn) => (
          <TooltipButton key={btn.id} onClick={btn.action} data-testid={btn.id} tooltip={btn.tooltip}>
            {btn.label}
          </TooltipButton>
        ))}
      </div>

      {primary && (
        <section data-testid="primary-project-section" className="fade-in-section">
          <h2>Primary Project</h2>
          <ProjectCard state={state} project={primary} weekStart={currentWeekStart} />
        </section>
      )}

      <section data-testid="secondary-projects-section" className="fade-in-section">
        <h2>Secondary Projects</h2>
        <div className="grid">
          {secondary.map((project) => (
            <ProjectCard key={project.id} state={state} project={project} weekStart={currentWeekStart} />
          ))}
          {secondary.length === 0 && <p className="muted">No secondary projects yet.</p>}
        </div>
      </section>
    </section>
  );
};
