/**
 * E2E テスト — フィールド画面のゲーム起動・表示確認
 *
 * Phaser ゲームは Canvas 内で描画されるため、
 * DOM テキスト検証が限定的。Canvas の存在とゲーム起動を確認する。
 */

import { test, expect } from '@playwright/test';

test.describe('Field Navigation E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Phaser のCanvas が生成されるまで待機
    await page.waitForSelector('canvas', { timeout: 15_000 });
  });

  test('ゲーム画面が表示される', async ({ page }) => {
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
  });

  test('Canvas のサイズが正しい (320x288 スケール)', async ({ page }) => {
    const canvas = page.locator('canvas');
    // Phaser は style で拡大するが、内部解像度は 320x288
    const width = await canvas.getAttribute('width');
    const height = await canvas.getAttribute('height');
    expect(Number(width)).toBe(320);
    expect(Number(height)).toBe(288);
  });

  test('操作説明テキストが表示される', async ({ page }) => {
    // page.tsx に配置した操作説明
    await expect(page.locator('text=WASD')).toBeVisible({ timeout: 5000 });
  });

  test('キーボード入力が受け付けられる（エラーなし）', async ({ page }) => {
    const canvas = page.locator('canvas');
    await canvas.click();

    // 方向キーを順番に押す — エラーが発生しないことを確認
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(200);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(200);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(200);

    expect(errors.length).toBe(0);
  });

  test('セーブ操作がエラーなしで動作する', async ({ page }) => {
    const canvas = page.locator('canvas');
    await canvas.click();

    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Enter でセーブ
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);

    expect(errors.length).toBe(0);
  });

  test('複数回の移動後もゲームがクラッシュしない', async ({ page }) => {
    const canvas = page.locator('canvas');
    await canvas.click();

    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // 20ステップ移動
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('ArrowUp');
      await page.waitForTimeout(150);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(150);
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(150);
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(150);
    }

    // Canvas がまだ表示されている
    await expect(canvas).toBeVisible();
    expect(errors.length).toBe(0);
  });
});
