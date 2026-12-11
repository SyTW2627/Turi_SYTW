// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

describe('E2E: Autenticación y Control de Rutas', () => {
  let driver: WebDriver;

  beforeAll(async () => {
    driver = await createDriver();
  }, 30000);

  beforeEach(async () => {
    await clearSession(driver);
  });

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  it('debe redirigir a /login si se intenta entrar a una ruta privada sin sesión', async () => {
    await driver.get(`${BASE_URL}/comunidad`);
    await driver.wait(until.urlContains('/login'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/login');
  }, 20000);

  it('debe mostrar un mensaje de error con credenciales incorrectas', async () => {
    await driver.get(`${BASE_URL}/login`);

    const emailInput = await driver.wait(until.elementLocated(By.css('input[type="email"]')), 5000);
    await emailInput.sendKeys('falso@ejemplo.com');
    await driver.findElement(By.css('input[type="password"]')).sendKeys('wrongpass');
    await driver.findElement(By.css('button[type="submit"]')).click();

    // El error se muestra en la página (role="alert"), no en un alert() del navegador
    const errorMessage = await driver.wait(until.elementLocated(By.css('[role="alert"]')), 5000);
    expect(await errorMessage.getText()).toContain('Error al iniciar sesión');
    expect(await driver.getCurrentUrl()).toContain('/login');
  }, 20000);

  it('debe permitir iniciar sesión como turista y bloquear el acceso a /comercio', async () => {
    await loginAs(driver, 'ayoze@ejemplo.com', '123456');

    await driver.get(`${BASE_URL}/comercio`);
    await driver.wait(async () => !(await driver.getCurrentUrl()).includes('/comercio'), 5000);

    expect(await driver.getCurrentUrl()).not.toContain('/comercio');
  }, 20000);
});