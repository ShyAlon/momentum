import { test, expect } from '@playwright/test';

test('buttons have sufficient spacing and 3D depth styling', async ({ page }) => {
  await page.goto('/?e2eReset=true#/');

  const metrics = await page.evaluate(() => {
    const elements = Array.from(document.querySelectorAll('button, .file-btn, .inline-link')) as HTMLElement[];
    return elements.map((el) => {
      const s = window.getComputedStyle(el);
      return {
        text: (el.textContent || '').trim(),
        paddingTop: parseFloat(s.paddingTop),
        paddingRight: parseFloat(s.paddingRight),
        paddingBottom: parseFloat(s.paddingBottom),
        paddingLeft: parseFloat(s.paddingLeft),
        marginTop: parseFloat(s.marginTop),
        marginRight: parseFloat(s.marginRight),
        marginBottom: parseFloat(s.marginBottom),
        marginLeft: parseFloat(s.marginLeft),
        boxShadow: s.boxShadow
      };
    });
  });

  expect(metrics.length).toBeGreaterThan(0);

  for (const m of metrics) {
    expect(m.paddingTop, `${m.text} top padding`).toBeGreaterThanOrEqual(10);
    expect(m.paddingBottom, `${m.text} bottom padding`).toBeGreaterThanOrEqual(10);
    expect(m.paddingLeft, `${m.text} left padding`).toBeGreaterThanOrEqual(14);
    expect(m.paddingRight, `${m.text} right padding`).toBeGreaterThanOrEqual(14);
    expect(m.marginTop + m.marginRight + m.marginBottom + m.marginLeft, `${m.text} margin total`).toBeGreaterThanOrEqual(8);
    expect(m.boxShadow, `${m.text} box-shadow`).not.toBe('none');
  }
});
