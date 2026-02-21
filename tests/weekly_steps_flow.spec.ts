import { test, expect } from '@playwright/test';
import { createProject, resetAndOpenDashboard } from './helpers';

test('weekly steps status and velocity', async ({ page }) => {
  await resetAndOpenDashboard(page);
  await createProject(page, 'Writing', 'Goal');
  await page.getByTestId(/^open-project-/).click();

  await page.getByTestId('tab-milestones').click();
  await page.getByTestId('milestone-title-input').fill('Ship weekly output');
  await page.getByTestId('milestone-target-input').fill('5');
  await page.getByTestId('create-milestone-btn').click();

  await page.getByTestId('tab-week').click();
  await page.getByTestId('step-title-input').fill('Step 1');
  await page.getByTestId('create-step-btn').click();
  await page.getByTestId('step-title-input').fill('Step 2');
  await page.getByTestId('create-step-btn').click();

  await expect(page.getByTestId('project-week-start-input')).toHaveAttribute('type', 'date');

  await page.getByTestId(/^step-edit-/).first().click();
  await page.getByTestId('project-step-edit-status').selectOption('done');
  await page.getByTestId('project-step-edit-save').click();

  await page.getByTestId(/^step-edit-/).nth(1).click();
  await page.getByTestId('project-step-edit-status').selectOption('blocked');
  await page.getByTestId('project-step-edit-save').click();

  await page.goBack();
  await expect(page.getByTestId('global-velocity')).toContainText('1/2');
});
