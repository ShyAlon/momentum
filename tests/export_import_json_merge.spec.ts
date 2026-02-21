import { test, expect } from '@playwright/test';
import { createProject, resetAndOpenDashboard } from './helpers';

test('json merge import via pasted text resolves conflicts by latest updatedAt', async ({ page }) => {
  await resetAndOpenDashboard(page);
  await createProject(page, 'Writing', 'Local old goal');

  const payload = await page.evaluate(() => {
    const raw = localStorage.getItem('momentum_os_v1');
    if (!raw) throw new Error('Missing local state');
    const local = JSON.parse(raw);
    if (!local.projects?.[0]?.id) throw new Error('Project missing required fields before merge test');

    const incoming = JSON.parse(JSON.stringify(local));
    incoming.projects[0].goalText = 'Incoming newer goal';
    incoming.projects[0].updatedAt = '2099-01-01T00:00:00.000Z';

    return JSON.stringify(incoming, null, 2);
  });

  await page.getByTestId('nav-data').click();
  await page.getByTestId('data-import-mode').selectOption('merge');
  await page.getByTestId('data-import-json-text').fill(payload);
  await page.getByTestId('data-validate-import').click();
  await expect(page.getByTestId('data-import-result')).toContainText('conflict');

  await page.getByTestId('nav-dashboard').click();
  await page.getByTestId(/^open-project-/).first().click();
  await expect(page.getByTestId('goal-textarea')).toHaveValue('Incoming newer goal');
});
