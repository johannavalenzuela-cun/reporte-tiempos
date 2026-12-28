import { test, expect } from '@playwright/test';
import { RRHH, EMPLEADO, entrar, captura } from './ayudas';

test('CP-04.1 sin sesión vuelve al login', async ({ page }) => {
  await page.goto('/empleados');
  await expect(page).toHaveURL(/login/);
  await captura(page, 'CP-04.1_sin_sesion');
});

test('CP-04.2 empleado sin permiso', async ({ page }) => {
  await entrar(page, EMPLEADO);
  await page.goto('/marcaciones');
  await expect(page.getByRole('heading', { name: 'No tienes permiso' })).toBeVisible();
  await captura(page, 'CP-04.2_sin_permiso');
});

test('CP-04.3 página que no existe', async ({ page }) => {
  await entrar(page, RRHH);
  await page.goto('/esta-pagina-no-existe');
  await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible();
  await captura(page, 'CP-04.3_pagina_404');
});
