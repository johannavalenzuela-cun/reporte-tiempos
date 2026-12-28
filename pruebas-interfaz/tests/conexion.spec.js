import { test, expect } from '@playwright/test';
import { RRHH, llenarLogin, captura } from './ayudas';

test('CP-06.1 el frontend se conecta con la API', async ({ page }) => {
  const espera = page.waitForResponse(r => r.url().includes('/api/auth/login') && r.request().method() === 'POST');
  await llenarLogin(page, RRHH);
  const respuesta = await espera;
  console.log('API usada:', respuesta.url(), '- respuesta', respuesta.status());
  expect(respuesta.status()).toBe(200);
  await expect(page).toHaveURL(/dashboard/);
  await captura(page, 'CP-06.1_conexion_api');
});

test('CP-06.2 aviso cuando la API no responde', async ({ page }) => {
  // se corta la conexion a proposito
  await page.route('**/api/auth/login', r => r.abort());
  await llenarLogin(page, RRHH);
  await expect(page.getByText('No hay conexión con el servidor')).toBeVisible();
  await captura(page, 'CP-06.2_sin_conexion');
});
