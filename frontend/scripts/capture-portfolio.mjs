// Public, unauthenticated UI only. No backend, credentials or learner data required.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const output = fileURLToPath(new URL('../../docs/screenshots/', import.meta.url));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge',
  headless: true,
  args: ['--disable-gpu'],
});
try {
  for (const [name, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    // This page should not need APIs; fail instead of contacting a live backend.
    await page.route('**/api/**', route => route.abort());
    const response = await page.goto('http://127.0.0.1:4179/', { waitUntil: 'networkidle' });
    if (!response?.ok()) throw new Error('Start the compiled frontend preview on port 4179.');
    await page.locator('.landing-hero h1').waitFor();
    await page.evaluate(() => document.fonts.ready);
    // Route navigation focuses the heading for assistive technology. Blur it as
    // a pointer interaction would, so the static capture has no keyboard ring.
    await page.evaluate(() => document.activeElement?.blur());
    await page.screenshot({ path: `${output}landing-${name}.png`, fullPage: false, animations: 'disabled' });
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('Captured public desktop and mobile landing pages.');
