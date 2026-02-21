import { test, expect } from '@playwright/test';
import { resetAndOpenDashboard } from './helpers';

test('pasted invalid json schema shows detailed errors', async ({ page }) => {
  await resetAndOpenDashboard(page);
  await page.getByTestId('nav-data').click();

  const invalidPayload = JSON.stringify({
    schemaVersion: 2,
    settings: {},
    projects: 'not-an-array',
    milestones: [],
    weekPlans: [],
    steps: [],
    logs: []
  });

  await page.getByTestId('data-import-json-text').fill(invalidPayload);
  await page.getByTestId('data-validate-import').click();

  await expect(page.getByTestId('data-import-result')).toContainText('rejected');
  await expect(page.getByTestId('data-import-errors')).toContainText('schemaVersion');
  await expect(page.getByTestId('data-import-errors')).toContainText('settings.timezone');
  await expect(page.getByTestId('data-import-errors')).toContainText('projects');
});
