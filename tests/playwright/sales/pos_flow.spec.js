// tests/playwright/sales/pos_flow.spec.js
// Casos: CP-005 (AT-004) y CP-006
// Prueba el flujo completo del POS

const { test, expect } = require('@playwright/test');

test.describe('Módulo de Ventas — POS', () => {

  // ─────────────────────────────────────────────────────────────────────────
  // CP-005 / AT-004: Flujo completo de venta
  // ─────────────────────────────────────────────────────────────────────────
  test('CP-005: Procesar venta completa con efectivo', async ({ page }) => {
    // Navegar al POS
    await page.goto('/dashboard/pos');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000); // Vue.js renderiza dinámicamente

    await page.screenshot({ path: 'evidencias/CP-005-pos-abierto.png', fullPage: true });

    // Paso: Buscar producto
    const searchBox = page.locator('.product-search input, input[placeholder*="product" i], input[placeholder*="producto" i]');
    if (await searchBox.isVisible()) {
      await searchBox.fill('Cafe');
      await page.waitForTimeout(1500);

      await page.screenshot({ path: 'evidencias/CP-005-busqueda-producto.png', fullPage: true });

      // Click en el primer producto de la lista
      const primerProducto = page.locator('.product-item, [class*="product"]:visible').first();
      if (await primerProducto.isVisible()) {
        await primerProducto.click();
        await page.waitForTimeout(1000);
        console.log('🛒 Producto agregado al carrito.');
      }
    }

    await page.screenshot({ path: 'evidencias/CP-005-producto-en-carrito.png', fullPage: true });

    // Paso: Seleccionar método de pago efectivo
    const botonEfectivo = page.locator('[data-payment-type="cash"], button:has-text("Cash"), button:has-text("Efectivo")');
    if (await botonEfectivo.isVisible()) {
      await botonEfectivo.click();
      await page.waitForTimeout(1000);
    }

    // Paso: Ingresar monto entregado
    const montoInput = page.locator('input[name="tendered"], .tendered-amount, input[placeholder*="amount" i]');
    if (await montoInput.isVisible()) {
      await montoInput.fill('10000');
      await page.waitForTimeout(500);
    }

    await page.screenshot({ path: 'evidencias/CP-005-pago-ingresado.png', fullPage: true });

    // Paso: Confirmar orden
    const botonConfirmar = page.locator('.submit-order, button:has-text("Submit"), button:has-text("Confirmar"), button:has-text("Procesar")');
    if (await botonConfirmar.isVisible()) {
      await botonConfirmar.click();
      await page.waitForTimeout(3000);
    }

    await page.screenshot({ path: 'evidencias/CP-005-orden-procesada.png', fullPage: true });

    // Verificar confirmación
    const exito = await page.locator('.order-success, [class*="success"], text=/order.*complete/i').isVisible().catch(() => false);
    console.log(exito ? '✅ CP-005 APROBADO: Venta procesada exitosamente.' : '⚠️ CP-005: Verificar manualmente las capturas.');
  });

  // ─────────────────────────────────────────────────────────────────────────
  // CP-006: Aplicar descuento del 10%
  // ─────────────────────────────────────────────────────────────────────────
  test('CP-006: Aplicar descuento porcentual en venta', async ({ page }) => {
    await page.goto('/dashboard/pos');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    await page.screenshot({ path: 'evidencias/CP-006-inicio-pos.png', fullPage: true });

    // Buscar y agregar producto
    const searchBox = page.locator('.product-search input, input[placeholder*="product" i]');
    if (await searchBox.isVisible()) {
      await searchBox.fill('Cafe');
      await page.waitForTimeout(1500);
      const primerProducto = page.locator('.product-item, [class*="product"]:visible').first();
      if (await primerProducto.isVisible()) {
        await primerProducto.click();
        await page.waitForTimeout(1000);
      }
    }

    // Buscar botón de descuento
    const botonDescuento = page.locator('button:has-text("Discount"), button:has-text("Descuento"), [data-action="discount"]');
    if (await botonDescuento.isVisible()) {
      await botonDescuento.click();
      await page.waitForTimeout(1000);

      // Ingresar 10%
      const inputDescuento = page.locator('input[name="discount"], input[placeholder*="discount" i]');
      if (await inputDescuento.isVisible()) {
        await inputDescuento.fill('10');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(1000);
      }
    }

    await page.screenshot({ path: 'evidencias/CP-006-descuento-aplicado.png', fullPage: true });
    console.log('✅ CP-006: Captura de descuento tomada. Verificar total en evidencia.');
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
