// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession } from './seleniumHelper';

describe('E2E: Registro de Usuarios', () => {
  let driver: WebDriver;

  beforeAll(async () => {
    driver = await createDriver();
  }, 30000);

  beforeEach(async () => {
    await clearSession(driver);
  }, 20000);

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  it('debe navegar desde /login a /registro y volver a /login', async () => {
    await driver.get(`${BASE_URL}/login`);

    const registerLink = await driver.wait(
      until.elementLocated(By.xpath("//a[contains(text(), 'Regístrate aquí')]")),
      5000
    );
    await registerLink.click();
    await driver.wait(until.urlContains('/registro'), 5000);

    const heading = await driver.wait(
      until.elementLocated(By.xpath("//h1[contains(text(), 'Crear Cuenta')]")),
      5000
    );
    expect(await heading.isDisplayed()).toBe(true);

    const loginLink = await driver.findElement(
      By.xpath("//a[contains(text(), 'Inicia sesión')]")
    );
    await loginLink.click();
    await driver.wait(until.urlContains('/login'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/login');
  }, 20000);

  it('debe marcar el campo si las contraseñas no coinciden', async () => {
    await driver.get(`${BASE_URL}/registro`);

    await driver.wait(until.elementLocated(By.css('input[name="username"]')), 5000).sendKeys('UsuarioTest');
    await driver.findElement(By.css('input[name="email"]')).sendKeys('nuevo_test@ejemplo.com');
    await driver.findElement(By.css('input[name="password"]')).sendKeys('123456');
    await driver.findElement(By.css('input[name="confirmPassword"]')).sendKeys('654321');
    await driver.findElement(By.css('button[type="submit"]')).click();

    const fieldError = await driver.wait(
      until.elementLocated(By.xpath("//*[contains(text(), 'Las contraseñas no coinciden')]")),
      5000
    );
    expect(await fieldError.getText()).toBe('Las contraseñas no coinciden');
    const confirmInput = await driver.findElement(By.css('input[name="confirmPassword"]'));
    expect(await confirmInput.getAttribute('aria-invalid')).toBe('true');
    expect(await driver.getCurrentUrl()).toContain('/registro');
  }, 20000);

  it('debe mostrar error del backend al intentar registrar un email ya existente', async () => {
    await driver.get(`${BASE_URL}/registro`);

    await driver.wait(until.elementLocated(By.css('input[name="username"]')), 5000).sendKeys('AyozeDuplicado');
    await driver.findElement(By.css('input[name="email"]')).sendKeys('ayoze@ejemplo.com');
    await driver.findElement(By.css('input[name="password"]')).sendKeys('123456');
    await driver.findElement(By.css('input[name="confirmPassword"]')).sendKeys('123456');
    await driver.findElement(By.css('button[type="submit"]')).click();

    // El error del servidor se muestra en la página (role="alert"), no en un alert() del navegador
    const errorMessage = await driver.wait(until.elementLocated(By.css('[role="alert"]')), 5000);
    expect(await errorMessage.getText()).toContain('Fallo en el registro:');
    expect(await driver.getCurrentUrl()).toContain('/registro');
  }, 20000);
});