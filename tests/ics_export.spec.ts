import { test, expect } from '@playwright/test';
import { createProject, downloadToString, resetAndOpenDashboard } from './helpers';

test('ics export includes only scheduled steps and alarms', async ({ page }) => {
  await resetAndOpenDashboard(page);
  await createProject(page, 'Writing', 'Goal');
  await page.getByTestId(/^open-project-/).click();
  await page.getByTestId('tab-milestones').click();
  await page.getByTestId('milestone-title-input').fill('Query milestone');
  await page.getByTestId('milestone-target-input').fill('30');
  await page.getByTestId('create-milestone-btn').click();

  await page.getByTestId('tab-week').click();
  await page.getByTestId('step-title-input').fill('Scheduled Step A');
  await page.getByTestId('create-step-btn').click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('momentum_os_v1') || '{}').steps?.length || 0)).toBe(1);
  await page.getByTestId('step-title-input').fill('Scheduled Step B');
  await page.getByTestId('create-step-btn').click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('momentum_os_v1') || '{}').steps?.length || 0)).toBe(2);
  await page.getByTestId('step-title-input').fill('Unscheduled Step C');
  await page.getByTestId('create-step-btn').click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('momentum_os_v1') || '{}').steps?.length || 0)).toBe(3);

  const idsAndProject = await page.evaluate(() => {
    const raw = localStorage.getItem('momentum_os_v1');
    if (!raw) throw new Error('missing state');
    const parsed = JSON.parse(raw);
    return { stepIds: parsed.steps.map((s: { id: string }) => s.id), projectId: parsed.projects[0].id as string };
  });
  expect(idsAndProject.stepIds.length).toBe(3);

  await page.evaluate(([firstId, secondId]) => {
    const raw = localStorage.getItem('momentum_os_v1');
    if (!raw) throw new Error('missing state');
    const parsed = JSON.parse(raw);
    const now = new Date().toISOString();
    parsed.steps = parsed.steps.map((s: { id: string; updatedAt: string }) => {
      if (s.id === firstId) {
        return { ...s, scheduledDate: '2026-02-21', startTime: '09:00', durationMin: 60, updatedAt: now };
      }
      if (s.id === secondId) {
        return { ...s, scheduledDate: '2026-02-22', startTime: '10:00', durationMin: 30, updatedAt: now };
      }
      return s;
    });
    localStorage.setItem('momentum_os_v1', JSON.stringify(parsed));
  }, [idsAndProject.stepIds[0], idsAndProject.stepIds[1]]);

  await page.goto(`/#/project/${idsAndProject.projectId}`);
  await page.getByTestId('tab-week').click();

  const scheduledCount = await page.evaluate(() => {
    const raw = localStorage.getItem('momentum_os_v1');
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return parsed.steps.filter((s: { scheduledDate?: string; startTime?: string; durationMin?: number }) => !!s.scheduledDate && !!s.startTime && !!s.durationMin).length;
  });
  expect(scheduledCount).toBeGreaterThanOrEqual(2);

  await page.getByTestId('nav-data').click();
  const ics = await downloadToString(page, async () => {
    await page.getByTestId('data-export-ics').click();
  });

  const eventCount = (ics.match(/BEGIN:VEVENT/g) || []).length;
  expect(eventCount).toBe(2);
  expect(ics).toContain('SUMMARY:[Writing] Scheduled Step A');
  expect(ics).toContain('SUMMARY:[Writing] Scheduled Step B');
  expect(ics).not.toContain('Unscheduled Step C');
  expect(ics).toContain('BEGIN:VALARM');
  expect(ics).toContain('ACTION:DISPLAY');
  expect(ics).not.toContain('your-app-url');
  expect(ics).toContain('http://127.0.0.1:4173/#/checkin?');
});
