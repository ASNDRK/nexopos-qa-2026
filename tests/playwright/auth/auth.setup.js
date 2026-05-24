// tests/playwright/auth/auth.setup.js
// Este archivo hace login UNA vez y guarda la sesión
// para que todos los demás tests la reutilicen sin hacer login cada vez.

const { test: setup, expect } = require('@playwright/test');
const path = require('path');

const AUTH_FILE = path.join(__dirname, '../../../.auth/state.json');

setup('Autenticar usuario administrador', async ({ page }) => {
  console.log('⚙️  Iniciando setup de autenticación...');

  // Navegar a la página de login
  await page.goto('/sign-in');

  // Esperar a que el formulario esté visible
  await page.waitForLoadState('networkidle');

  // NOTA: Ajusta estos selectores según los que uses en NexoPos
  // Puedes inspeccionar el HTML con F12 para confirmar los IDs exactos
  await page.fill('input#username', 'admin');
  await page.fill('input#password', 'Admin123!');

  // Click en el botón de login
  await page.click('button.font-semibold');

  // Esperar redirección al dashboard
  await page.waitForURL('**/dashboard**', { timeout: 15_000 });

  // Verificar que el dashboard cargó
  await expect(page).toHaveURL(/dashboard/);
  console.log('✅ Login exitoso. Guardando estado de sesión...');

  // Guardar cookies y localStorage para reutilizar
  await page.context().storageState({ path: AUTH_FILE });
  console.log('💾 Sesión guardada en .auth/state.json');
});
