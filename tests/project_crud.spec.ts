import { test, expect } from '@playwright/test';
import { createProject, resetAndOpenDashboard } from './helpers';

test('create 2 projects and set one primary', async ({ page }) => {
  await resetAndOpenDashboard(page);
  await createProject(page, 'Writing', 'Ship a finished draft this year');
  await createProject(page, 'Career', 'Land 3 interviews');

  await expect(page.getByText('Primary Project')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Writing' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Career' })).toBeVisible();

  await page.getByRole('link', { name: 'Open project' }).nth(1).click();
  await page.getByTestId('set-primary-toggle').check();
  await page.getByTestId('nav-dashboard').click();

  await expect(page.getByTestId('primary-project-section')).toContainText('Career');
});
