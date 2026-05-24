const { test, expect } = require('@playwright/test');

test.describe('Módulo de Autenticación', () => {

  test('CP-001: Login exitoso con credenciales válidas', async ({ page }) => {
    await page.goto('/sign-in');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'evidencias/CP-001-pagina-login.png', fullPage: true });

    await page.fill('input#username', 'admin');
    await page.fill('input#password', 'Admin123!');
    await page.screenshot({ path: 'evidencias/CP-001-credenciales-ingresadas.png', fullPage: true });

    await page.click('button.font-semibold');
    await page.waitForURL('**/dashboard**', { timeout: 15000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'evidencias/CP-001-dashboard.png', fullPage: true });

    await expect(page).toHaveURL(/dashboard/);
    console.log('✅ CP-001 APROBADO');
  });

  test('CP-002: Login rechazado con contraseña incorrecta', async ({ page }) => {
    await page.goto('/sign-in');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    await page.fill('input#username', 'admin');
    await page.fill('input#password', 'WrongPass999');
    await page.screenshot({ path: 'evidencias/CP-002-credenciales-incorrectas.png', fullPage: true });

    await page.click('button.font-semibold');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'evidencias/CP-002-error-login.png', fullPage: true });

    expect(page.url()).not.toContain('dashboard');
    console.log('✅ CP-002 APROBADO');
  });
});
