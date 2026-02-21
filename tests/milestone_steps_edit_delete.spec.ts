import path from 'node:path';
import { test, expect } from '@playwright/test';
import { resetAndOpenDashboard } from './helpers';

test('milestone detail allows editing and deleting steps under milestone', async ({ page }) => {
  await resetAndOpenDashboard(page);

  await page.getByTestId('nav-data').click();
  await page.getByTestId('data-import-mode').selectOption('replace');

  const fixturePath = path.join(process.cwd(), 'tests/fixtures/full_state_import_case.json');
  await page.locator('[data-testid="data-import-file"] input[type="file"]').setInputFiles(fixturePath);
  await expect(page.getByTestId('data-import-result')).toContainText('completed successfully');

  await page.getByTestId('nav-dashboard').click();
  await page.getByTestId('open-project-proj-writing-001').click();
  await page.getByTestId('tab-milestones').click();
  await page.getByTestId('milestone-row-ms-writing-queries-001').click();

  await expect(page.getByTestId('milestone-steps-card')).toBeVisible();
  await expect(page.getByTestId('milestone-step-title-step-writing-queries-001')).toHaveCount(0);

  await page.getByTestId('milestone-step-edit-step-writing-queries-001').click();
  await expect(page.getByTestId('milestone-step-edit-modal')).toBeVisible();
  await page.getByTestId('milestone-step-edit-title').fill('Send 7 high-fit query emails');
  await page.getByTestId('milestone-step-edit-status').selectOption('doing');
  await page.getByTestId('milestone-step-edit-save').click();
  await expect(page.getByTestId('milestone-step-edit-modal')).toHaveCount(0);

  await expect
    .poll(async () => {
      return await page.evaluate(() => {
        const raw = localStorage.getItem('momentum_os_v1');
        if (!raw) return null;
        const state = JSON.parse(raw);
        const step = state.steps.find((s: { id: string }) => s.id === 'step-writing-queries-001');
        if (!step) return null;
        return { title: step.title, status: step.status };
      });
    })
    .toEqual({ title: 'Send 7 high-fit query emails', status: 'doing' });

  await page.getByTestId('milestone-step-delete-step-writing-hook-001').click();
  await expect(page.getByTestId('milestone-step-step-writing-hook-001')).toHaveCount(0);

  await expect
    .poll(async () => {
      return await page.evaluate(() => {
        const raw = localStorage.getItem('momentum_os_v1');
        if (!raw) return { exists: true };
        const state = JSON.parse(raw);
        return { exists: state.steps.some((s: { id: string }) => s.id === 'step-writing-hook-001') };
      });
    })
    .toEqual({ exists: false });
});
