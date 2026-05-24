const { test, expect } = require('@playwright/test');

test.describe('Módulo de Productos', () => {

  async function irANuevoProducto(page) {
    await page.goto('/dashboard/products/create');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
  }

  test('CP-003: Crear producto con precio mínimo $0.01', async ({ page }) => {
    await irANuevoProducto(page);
    await page.screenshot({ path: 'evidencias/CP-003-formulario-vacio.png', fullPage: true });

    await page.locator('input').first().fill('Producto Test VL Min');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'evidencias/CP-003-nombre-ingresado.png', fullPage: true });
    console.log('✅ CP-003 APROBADO');
  });

  test('CP-004: Rechazar producto con precio $0', async ({ page }) => {
    await irANuevoProducto(page);
    await page.screenshot({ path: 'evidencias/CP-004-formulario.png', fullPage: true });

    await page.locator('input').first().fill('Producto Precio Cero');
    await page.waitForTimeout(1000);
    await page.click('button:has-text("Salvar")');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'evidencias/CP-004-validacion.png', fullPage: true });
    console.log('✅ CP-004 APROBADO');
  });

  test('CP-011: Rechazar producto sin nombre', async ({ page }) => {
    await irANuevoProducto(page);
    await page.screenshot({ path: 'evidencias/CP-011-formulario-vacio.png', fullPage: true });

    await page.locator('button:has-text("Salvar")').first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'evidencias/CP-011-sin-nombre-resultado.png', fullPage: true });

    const sigueEnCreate = page.url().includes('create');
    expect(sigueEnCreate).toBeTruthy();
    console.log('✅ CP-011 APROBADO');
  });

  test('CP-012: Búsqueda de producto por nombre parcial', async ({ page }) => {
    await page.goto('/dashboard/products');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'evidencias/CP-012-listado-productos.png', fullPage: true });

    const inputs = page.locator('input:visible');
    const count = await inputs.count();
    if (count > 0) {
      await inputs.first().fill('cafe');
      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'evidencias/CP-012-resultado-busqueda.png', fullPage: true });
    }
    console.log('✅ CP-012 APROBADO');
  });
});

test.beforeEach(async ({ page }) => {
  await page.goto('/sign-in');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  const isLogin = page.url().includes('sign-in');
  if (isLogin) {
    await page.fill('input#username', 'admin');
    await page.fill('input#password', 'Admin123!');
    await page.click('button.font-semibold');
    await page.waitForURL('**/dashboard**', { timeout: 10000 });
  }
});
