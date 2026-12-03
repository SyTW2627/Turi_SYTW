// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

describe('E2E: Tienda de Recompensas y Monedero', () => {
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

  it('debe cargar el saldo, el catálogo de recompensas y abrir/cerrar el modal de canje', async () => {
    await driver.get(`${BASE_URL}/tienda`);

    // Comprobar tarjeta de saldo y título del catálogo
    const balanceLabel = await driver.wait(
      until.elementLocated(By.xpath("//*[contains(text(), 'SALDO DISPONIBLE')]")),
      5000
    );
    expect(await balanceLabel.isDisplayed()).toBe(true);

    const catalogHeading = await driver.wait(
      until.elementLocated(By.xpath("//h2[contains(text(), 'Descuentos en Comercios Locales')]")),
      5000
    );
    expect(await catalogHeading.isDisplayed()).toBe(true);

    // Pulsar el primer botón "Canjear ..." disponible
    const redeemBtn = await driver.wait(
      until.elementLocated(By.xpath("//button[contains(text(), 'Canjear')]")),
      5000
    );
    await driver.executeScript("arguments[0].scrollIntoView({ block: 'center' });", redeemBtn);
    await redeemBtn.click();

    // Verificar que se abre el modal de confirmación
    const confirmQuestion = await driver.wait(
      until.elementLocated(By.xpath("//*[contains(text(), '¿Estás seguro de que quieres canjear este descuento?')]")),
      5000
    );
    expect(await confirmQuestion.isDisplayed()).toBe(true);

    // Cerrar el modal con Cancelar
    const cancelBtn = await driver.findElement(
      By.xpath("//button[contains(text(), 'Cancelar')]")
    );
    await cancelBtn.click();

    await driver.wait(async () => {
      const modals = await driver.findElements(
        By.xpath("//*[contains(text(), '¿Estás seguro de que quieres canjear este descuento?')]")
      );
      return modals.length === 0;
    }, 5000);
  }, 30000);

  it('debe navegar desde la Tienda a Mi Monedero usando el botón Mis Cupones', async () => {
    await driver.get(`${BASE_URL}/tienda`);

    const couponsBtn = await driver.wait(
      until.elementLocated(By.xpath("//button[.//h3[contains(text(), 'Mis Cupones')]]")),
      5000
    );
    await couponsBtn.click();

    await driver.wait(until.urlContains('/monedero'), 5000);

    const walletHeading = await driver.wait(
      until.elementLocated(By.xpath("//h1[contains(text(), 'Mi Monedero')]")),
      5000
    );
    expect(await walletHeading.isDisplayed()).toBe(true);
  }, 20000);
});