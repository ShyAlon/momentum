import { test, expect } from '@playwright/test';
import { createProject, resetAndOpenDashboard } from './helpers';

test('milestone create activate update complete', async ({ page }) => {
  await resetAndOpenDashboard(page);
  await createProject(page, 'Writing', 'Goal');
  await page.getByTestId(/^open-project-/).click();

  await page.getByTestId('tab-milestones').click();
  await page.getByTestId('milestone-title-input').fill('Send 30 queries');
  await page.getByTestId('milestone-target-input').fill('30');
  await page.getByTestId('create-milestone-btn').click();

  await expect(page.getByText('Send 30 queries')).toBeVisible();
  await page.getByRole('button', { name: /Update progress/i }).click();
  await expect(page.getByText('1 / 30')).toBeVisible();
  await page.getByRole('button', { name: /Mark complete/i }).click();
  await expect(page.getByText('completed')).toBeVisible();
});
