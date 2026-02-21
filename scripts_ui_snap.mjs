import { chromium } from '@playwright/test';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto('http://127.0.0.1:4173/?e2eReset=true#/', { waitUntil: 'networkidle' });
await page.screenshot({ path: '/tmp/momentum-dashboard-before.png', fullPage: true });
await page.goto('http://127.0.0.1:4173/#/settings', { waitUntil: 'networkidle' });
await page.screenshot({ path: '/tmp/momentum-settings-before.png', fullPage: true });
await browser.close();
