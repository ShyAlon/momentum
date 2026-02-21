import path from 'node:path';
import { test, expect } from '@playwright/test';
import { resetAndOpenDashboard } from './helpers';

test('import fixture restores projects, milestones, week plans, and steps', async ({ page }) => {
  await resetAndOpenDashboard(page);

  await page.getByTestId('nav-data').click();
  await page.getByTestId('data-import-mode').selectOption('replace');

  const fixturePath = path.join(process.cwd(), 'tests/fixtures/full_state_import_case.json');
  await page.locator('[data-testid="data-import-file"] input[type="file"]').setInputFiles(fixturePath);

  await expect(page.getByTestId('data-import-result')).toContainText('completed successfully');

  await page.getByTestId('nav-dashboard').click();
  await expect(page.getByRole('heading', { name: 'Writing' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Career' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fitness' })).toBeVisible();

  await page.getByTestId('open-project-proj-writing-001').click();
  await page.getByTestId('tab-milestones').click();
  await expect(page.getByTestId('milestones-table')).toBeVisible();
  await expect(page.getByTestId('milestone-row-ms-writing-queries-001')).toContainText('Send 30 high-fit queries');
  await expect(page.getByTestId('milestone-row-ms-writing-queries-001')).toContainText('10 / 30');

  await page.getByTestId('tab-week').click();
  await page.getByTestId('project-week-start-input').fill('2026-02-22');
  await expect(page.getByTestId('step-title-text-step-writing-queries-001')).toContainText('Send 5 high-fit query emails');

  const snapshot = await page.evaluate(() => {
    const raw = localStorage.getItem('momentum_os_v1');
    if (!raw) throw new Error('momentum_os_v1 missing');
    const state = JSON.parse(raw);
    return {
      projects: state.projects.length,
      milestones: state.milestones.length,
      weekPlans: state.weekPlans.length,
      steps: state.steps.length,
      hasWritingMilestone: state.milestones.some((m: { id: string }) => m.id === 'ms-writing-queries-001'),
      hasCareerWeekPlan: state.weekPlans.some((w: { id: string }) => w.id === 'week-2026-02-22-career'),
      hasFitnessStep: state.steps.some((s: { id: string }) => s.id === 'step-fitness-run-001')
    };
  });

  expect(snapshot.projects).toBe(3);
  expect(snapshot.milestones).toBe(3);
  expect(snapshot.weekPlans).toBe(3);
  expect(snapshot.steps).toBe(6);
  expect(snapshot.hasWritingMilestone).toBe(true);
  expect(snapshot.hasCareerWeekPlan).toBe(true);
  expect(snapshot.hasFitnessStep).toBe(true);
});
