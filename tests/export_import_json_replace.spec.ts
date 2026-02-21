import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { createProject, downloadToString, resetAndOpenDashboard } from './helpers';

test('json export then replace import restores data', async ({ page }, testInfo) => {
  await resetAndOpenDashboard(page);
  await createProject(page, 'Writing', 'Goal A');
  await createProject(page, 'Fitness', 'Goal B');

  await page.getByTestId('nav-data').click();

  const exported = await downloadToString(page, async () => {
    await page.getByTestId('data-export-json').click();
  });

  await page.getByTestId('nav-settings').click();
  await page.getByTestId('reset-local-data-btn').click();
  await page.getByTestId('nav-dashboard').click();
  await expect(page.getByRole('heading', { name: 'Writing' })).toHaveCount(0);

  const filePath = testInfo.outputPath('replace-import.json');
  await writeFile(filePath, exported, 'utf8');

  await page.getByTestId('nav-data').click();
  await page.getByTestId('data-import-mode').selectOption('replace');
  await page.locator('[data-testid="data-import-file"] input[type="file"]').setInputFiles(filePath);

  await page.getByTestId('nav-dashboard').click();
  await expect(page.getByRole('heading', { name: 'Writing' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fitness' })).toBeVisible();
});
