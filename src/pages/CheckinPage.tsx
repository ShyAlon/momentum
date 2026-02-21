import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppState } from '../state/AppStateContext';

export const CheckinPage = () => {
  const [params] = useSearchParams();
  const { applyCheckinStatus } = useAppState();

  useEffect(() => {
    const stepId = params.get('stepId');
    const status = params.get('status');
    const weekStart = params.get('week') || undefined;
    if (!stepId || !status) return;
    if (status !== 'done' && status !== 'blocked') return;
    applyCheckinStatus(stepId, status, weekStart);
  }, [params, applyCheckinStatus]);

  return (
    <section data-testid="checkin-page">
      <h1>Step Check-in</h1>
      <p>The step status was updated. You can close this tab.</p>
    </section>
  );
};
