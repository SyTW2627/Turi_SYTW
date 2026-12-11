// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

describe('E2E: Navegación Principal del Jugador', () => {
  let driver: WebDriver;

  beforeAll(async () => {
    driver = await createDriver();
  }, 30000);

  beforeEach(async () => {
    await clearSession(driver);
    await loginAs(driver, 'ayoze@ejemplo.com', '123456');
  }, 30000);

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  const routes = ['/comunidad', '/misiones', '/tienda', '/monedero', '/perfil'];

  for (const route of routes) {
    it(`debe renderizar correctamente la ruta ${route}`, async () => {
      await driver.get(`${BASE_URL}${route}`);
      await driver.wait(until.urlContains(route), 5000);

      const content = await driver.wait(until.elementLocated(By.css('h1, h2, main')), 5000);
      expect(await content.isDisplayed()).toBe(true);
    }, 20000);
  }
});