import { Page } from '@playwright/test';

export const resetAndOpenDashboard = async (page: Page) => {
  await page.goto('/?e2eReset=true#/');
};

export const createProject = async (page: Page, name: string, goal: string) => {
  await page.getByTestId('nav-create-project').click();
  await page.getByTestId('project-name-input').fill(name);
  await page.getByTestId('project-goal-input').fill(goal);
  await page.getByTestId('create-project-btn').click();
};

export const downloadToString = async (page: Page, trigger: () => Promise<void>): Promise<string> => {
  const downloadPromise = page.waitForEvent('download');
  await trigger();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  if (!stream) throw new Error('Unable to read download stream');

  let data = '';
  for await (const chunk of stream) {
    data += chunk.toString();
  }
  return data;
};

export const firstByPrefix = (page: Page, prefix: string, tag = 'input') => page.locator(`${tag}[data-testid^="${prefix}"]`).first();
