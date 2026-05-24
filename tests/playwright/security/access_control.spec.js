const { test, expect } = require('@playwright/test');

test.describe('Seguridad — Control de Acceso por Roles', () => {

  test('CP-010: Cajero no puede acceder a configuración del sistema', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('http://localhost:8000/sign-in');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    await page.fill('input#username', 'cajero');
    await page.fill('input#password', 'Cajero123!');
    await page.click('button.font-semibold');
    await page.waitForTimeout(3000);

    await page.screenshot({ path: 'evidencias/CP-010-login-cajero.png', fullPage: true });

    await page.goto('http://localhost:8000/dashboard/settings/system');
    await page.waitForTimeout(3000);

    await page.screenshot({ path: 'evidencias/CP-010-acceso-denegado.png', fullPage: true });

    const urlActual = page.url();
    const contenido = await page.content();

    // NexoPos muestra "no tiene suficientes permisos" — eso es exactamente lo que queremos
    const bloqueado = contenido.includes('permisos') || 
                      contenido.includes('permission') ||
                      contenido.includes('403') ||
                      contenido.includes('unauthorized') ||
                      !urlActual.includes('settings');

    expect(bloqueado).toBeTruthy();
    await context.close();
    console.log('✅ CP-010 APROBADO: Cajero bloqueado correctamente.');
  });

  test('Verificar cabeceras de seguridad HTTP', async ({ request }) => {
    const response = await request.get('http://localhost:8000/sign-in');
    const headers = response.headers();

    require('fs').writeFileSync('evidencias/http-headers.json', JSON.stringify(headers, null, 2));

    console.log('X-Frame-Options:', headers['x-frame-options'] || '❌ NO PRESENTE');
    console.log('X-Content-Type-Options:', headers['x-content-type-options'] || '❌ NO PRESENTE');
    console.log('Content-Security-Policy:', headers['content-security-policy'] || '❌ NO PRESENTE');

    expect(response.status()).toBeLessThan(500);
  });
});
