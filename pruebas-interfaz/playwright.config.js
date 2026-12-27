import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // direccion del frontend, se puede cambiar con BASE_URL
    baseURL: process.env.BASE_URL || 'http://localhost:4200',
    browserName: 'chromium',
    viewport: { width: 1280, height: 800 },
    locale: 'es-CO',
    timezoneId: 'America/Bogota'
  }
});
