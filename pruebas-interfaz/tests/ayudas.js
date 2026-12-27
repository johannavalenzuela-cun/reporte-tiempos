import { expect } from '@playwright/test';

// usuarios de prueba que crea el seed
// si la version publicada usa otras claves, se pasan con CLAVE_RRHH, CLAVE_SUPERVISOR y CLAVE_EMPLEADO
export const RRHH = { usuario: 'admin', clave: process.env.CLAVE_RRHH || 'Admin123*' };
export const SUPERVISOR = { usuario: 'cmendoza', clave: process.env.CLAVE_SUPERVISOR || 'Tempo123*' };
export const EMPLEADO = { usuario: 'aperez', clave: process.env.CLAVE_EMPLEADO || 'Tempo123*' };

export async function llenarLogin(page, { usuario, clave }) {
  await page.goto('/login');
  await page.locator('#usuario').fill(usuario);
  await page.locator('#clave').fill(clave);
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

export async function entrar(page, cuenta) {
  await llenarLogin(page, cuenta);
  await expect(page).not.toHaveURL(/login/);
}

// guarda la captura en la carpeta capturas
export async function captura(page, nombre, completa = true) {
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: `capturas/${nombre}.png`, fullPage: completa, animations: 'disabled' });
}
