import { test, expect } from '@playwright/test';
import { RRHH, entrar, captura } from './ayudas';

const TAMANOS = [
  { caso: 'CP-05.1', nombre: 'celular', width: 360, height: 740 },
  { caso: 'CP-05.2', nombre: 'tablet', width: 768, height: 1024 },
  { caso: 'CP-05.3', nombre: 'computador', width: 1280, height: 800 }
];

const VISTAS = ['dashboard', 'empleados'];

for (const t of TAMANOS) {
  test(`${t.caso} vistas en ${t.nombre} (${t.width} px)`, async ({ page }) => {
    await page.setViewportSize({ width: t.width, height: t.height });
    await entrar(page, RRHH);
    for (const vista of VISTAS) {
      await page.goto('/' + vista);
      await expect(page.locator('app-page-header, h1').first()).toBeVisible();
      await captura(page, `${t.caso}_${vista}_${t.width}px`);
      // la pagina no se debe salir por los lados
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(sobra).toBeLessThanOrEqual(0);
    }
  });
}
