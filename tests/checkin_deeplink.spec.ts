import { test, expect } from '@playwright/test';
import { createProject, resetAndOpenDashboard } from './helpers';

test('checkin route updates step status to done', async ({ page }) => {
  await resetAndOpenDashboard(page);
  await createProject(page, 'Writing', 'Goal');
  await page.getByTestId(/^open-project-/).click();
  await page.getByTestId('tab-milestones').click();
  await page.getByTestId('milestone-title-input').fill('Queries milestone');
  await page.getByTestId('milestone-target-input').fill('10');
  await page.getByTestId('create-milestone-btn').click();

  const params = await page.evaluate(() => {
    const raw = localStorage.getItem('momentum_os_v1');
    if (!raw) throw new Error('missing state');
    const parsed = JSON.parse(raw);
    const project = parsed.projects[0];
    let milestone = parsed.milestones[0];
    if (!milestone) {
      const nowMs = new Date().toISOString();
      milestone = {
        id: 'e2e-ms-1',
        createdAt: nowMs,
        updatedAt: nowMs,
        projectId: project.id,
        title: 'Queries milestone',
        metricType: 'count',
        targetValue: 10,
        currentValue: 0,
        status: 'active'
      };
      parsed.milestones.push(milestone);
      parsed.projects[0].activeMilestoneId = milestone.id;
    }
    const now = new Date().toISOString();
    const step = {
      id: 'e2e-step-1',
      createdAt: now,
      updatedAt: now,
      projectId: project.id,
      milestoneId: milestone.id,
      weekStart: '2026-02-22',
      title: 'Send one query',
      status: 'todo'
    };
    parsed.steps.push(step);
    localStorage.setItem('momentum_os_v1', JSON.stringify(parsed));
    return { stepId: step.id as string, weekStart: step.weekStart as string, projectId: project.id as string };
  });

  await page.goto(`/#/checkin?week=${params.weekStart}&stepId=${params.stepId}&status=done`);
  await expect(page.getByTestId('checkin-page')).toBeVisible();

  const status = await page.evaluate((stepId) => {
    const raw = localStorage.getItem('momentum_os_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const step = parsed.steps.find((s: { id: string }) => s.id === stepId);
    return step?.status ?? null;
  }, params.stepId);
  expect(status).toBe('done');
});
