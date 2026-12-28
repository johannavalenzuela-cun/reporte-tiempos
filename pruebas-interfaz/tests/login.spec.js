import { test, expect } from '@playwright/test';
import { RRHH, SUPERVISOR, EMPLEADO, llenarLogin, captura } from './ayudas';

test('CP-01.1 login de talento humano', async ({ page }) => {
  await llenarLogin(page, RRHH);
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByRole('link', { name: 'Marcaciones' })).toBeVisible();
  await captura(page, 'CP-01.1_login_rrhh');
});

test('CP-01.2 login de supervisor', async ({ page }) => {
  await llenarLogin(page, SUPERVISOR);
  await expect(page).toHaveURL(/dashboard/);
  // el supervisor no ve el menu de marcaciones
  await expect(page.getByRole('link', { name: 'Marcaciones' })).toHaveCount(0);
  await captura(page, 'CP-01.2_login_supervisor');
});

test('CP-01.3 login de empleado', async ({ page }) => {
  await llenarLogin(page, EMPLEADO);
  await expect(page).toHaveURL(/mi-jornada/);
  await captura(page, 'CP-01.3_login_empleado');
});

test('CP-01.4 contraseña incorrecta', async ({ page }) => {
  await llenarLogin(page, { usuario: 'admin', clave: 'ClaveMala1' });
  await expect(page.locator('.alerta')).toContainText('incorrect');
  await expect(page).toHaveURL(/login/);
  await captura(page, 'CP-01.4_login_clave_incorrecta');
});

test('CP-01.5 login con campos vacíos', async ({ page }) => {
  await llenarLogin(page, { usuario: '', clave: '' });
  await expect(page.getByText('Ingresa tu usuario (mínimo 3 caracteres)')).toBeVisible();
  await expect(page.getByText('Ingresa tu contraseña')).toBeVisible();
  await captura(page, 'CP-01.5_login_campos_vacios');
});
