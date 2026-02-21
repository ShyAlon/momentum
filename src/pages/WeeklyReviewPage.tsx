import { Link } from 'react-router-dom';
import { TooltipButton } from '../components/TooltipButton';
import { useAppState } from '../state/AppStateContext';
import { projectStepsForWeek } from '../lib/selectors';

export const WeeklyReviewPage = () => {
  const { state, currentWeekStart, archiveWeek } = useAppState();
  const primary = state.projects.find((p) => p.isPrimary);
  const primaryDone = primary ? projectStepsForWeek(state, primary.id, currentWeekStart).some((s) => s.status === 'done') : false;

  return (
    <section data-testid="weekly-review-page">
      <h1>Weekly Review</h1>
      <ol>
        <li data-testid="review-prompt-primary">Did you complete at least 1 step in the Primary project? <strong>{primaryDone ? 'Yes' : 'No'}</strong></li>
        <li>Biggest blocker this week?</li>
        <li>What changed in milestones?</li>
        <li>Plan next week’s steps</li>
      </ol>

      <div className="action-row">
        <TooltipButton
          onClick={() => archiveWeek(currentWeekStart)}
          data-testid="archive-week-btn"
          tooltip="Finalize this week’s plan state and record the review checkpoint."
        >
          Archive week
        </TooltipButton>
        <Link
          to="/planning"
          data-testid="review-to-planning"
          className="inline-link has-tooltip"
          title="Jump directly into next week planning after this review."
          data-tooltip="Continue into weekly planning"
        >
          Plan next week
        </Link>
      </div>
    </section>
  );
};
