import { test, expect } from '@playwright/test';
import { RRHH, entrar, captura } from './ayudas';

test.beforeEach(async ({ page }) => {
  await entrar(page, RRHH);
});

test('CP-02.1 empleado con campos vacíos', async ({ page }) => {
  await page.goto('/empleados/nuevo');
  await page.getByRole('button', { name: 'Registrar empleado' }).click();
  await expect(page.getByText('Entre 6 y 12 dígitos, sin puntos')).toBeVisible();
  await expect(page.getByText('Selecciona un cargo')).toBeVisible();
  await captura(page, 'CP-02.1_empleado_campos_vacios');
});

test('CP-02.2 empleado con datos inválidos', async ({ page }) => {
  await page.goto('/empleados/nuevo');
  await page.locator('#documento').fill('12ab');
  await page.locator('#email').fill('correo-malo');
  await page.locator('#telefono').fill('123');
  await page.getByRole('button', { name: 'Registrar empleado' }).click();
  await expect(page.getByText('Entre 6 y 12 dígitos, sin puntos')).toBeVisible();
  await expect(page.getByText('Escribe un correo válido')).toBeVisible();
  await expect(page.getByText('Entre 7 y 10 dígitos')).toBeVisible();
  await captura(page, 'CP-02.2_empleado_datos_invalidos');
});

test('CP-03.1 lista de festivos', async ({ page }) => {
  await page.goto('/catalogos');
  await page.getByRole('button', { name: /Festivos/ }).click();
  await expect(page.locator('tbody tr').first()).toBeVisible();
  await captura(page, 'CP-03.1_lista_festivos');
});

test('CP-03.2 festivo con fecha repetida', async ({ page }) => {
  await page.goto('/catalogos');
  await page.getByRole('button', { name: /Festivos/ }).click();
  await page.getByRole('button', { name: 'Nuevo festivo' }).click();

  const ventana = page.locator('.p-dialog');
  await ventana.locator('p-calendar input').pressSequentially('25/12/2026');
  await ventana.locator('p-calendar input').press('Tab');
  await ventana.locator('input[name="nombreFestivo"]').fill('Navidad repetida');
  await ventana.getByRole('button', { name: 'Guardar' }).click();

  await expect(ventana.getByText('Ya existe un festivo en esa fecha')).toBeVisible();
  await captura(page, 'CP-03.2_festivo_repetido', false);
});
