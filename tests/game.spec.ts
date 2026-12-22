import { test, expect } from '@playwright/test';

test('Orbit Hop loads, launches, and has zero errors', async ({ page }) => {
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __ORBIT_HOP__?: { state: string } }).__ORBIT_HOP__?.state === 'MENU', { timeout: 12_000 });
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height * 0.58);
  await page.waitForFunction(() => (window as unknown as { __ORBIT_HOP__?: { state: string } }).__ORBIT_HOP__?.state === 'PLAYING');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  expect(errs).toEqual([]);
});
