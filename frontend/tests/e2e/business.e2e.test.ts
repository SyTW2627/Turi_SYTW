// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

describe('E2E: Panel de Comercio y Gestión de Recompensas', () => {
  let driver: WebDriver;

  beforeAll(async () => {
    driver = await createDriver();
  }, 30000);

  beforeEach(async () => {
    await clearSession(driver);
    await loginAs(driver, 'biz1@turi.com', '123456');
  }, 30000);

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  it('debe mostrar el Panel del Comercio y navegar a Validar QR y Gestionar Ofertas', async () => {
    await driver.get(`${BASE_URL}/comercio`);

    const heading = await driver.wait(
      until.elementLocated(By.xpath("//h1[contains(text(), 'Panel del Comercio')]")),
      5000
    );
    expect(await heading.isDisplayed()).toBe(true);

    // Navegar a Validar QR
    const validateLink = await driver.findElement(
      By.xpath("//a[contains(., 'Validar QR')]")
    );
    await validateLink.click();
    await driver.wait(until.urlContains('/comercio/validar'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/comercio/validar');

    // Volver al dashboard y navegar a Gestionar Ofertas
    await driver.get(`${BASE_URL}/comercio`);
    const manageLink = await driver.wait(
      until.elementLocated(By.xpath("//a[contains(., 'Gestionar Ofertas')]")),
      5000
    );
    await manageLink.click();
    await driver.wait(until.urlContains('/comercio/recompensas'), 5000);

    const rewardsTitle = await driver.wait(
      until.elementLocated(By.xpath("//h1[contains(text(), 'Mis Recompensas y Ofertas')]")),
      5000
    );
    expect(await rewardsTitle.isDisplayed()).toBe(true);
  }, 30000);

  it('debe bloquear el acceso a /admin/missions para un usuario de comercio', async () => {
    await driver.get(`${BASE_URL}/admin/missions`);
    await driver.wait(until.urlContains('/comercio'), 5000);

    expect(await driver.getCurrentUrl()).toContain('/comercio');
    expect(await driver.getCurrentUrl()).not.toContain('/admin/missions');
  }, 20000);

  it('debe permitir abrir el modal y crear una nueva recompensa', async () => {
    const rewardTitle = `Oferta E2E ${Date.now()}`;

    await driver.get(`${BASE_URL}/comercio/recompensas`);

    // Abrir modal
    const newRewardBtn = await driver.wait(
      until.elementLocated(By.xpath("//button[contains(., 'Nueva Recompensa')]")),
      5000
    );
    await newRewardBtn.click();

    const modalHeading = await driver.wait(
      until.elementLocated(By.xpath("//h2[contains(text(), 'Crear Nueva Recompensa')]")),
      5000
    );
    expect(await modalHeading.isDisplayed()).toBe(true);

    // Rellenar formulario
    await driver
      .findElement(By.css('input[placeholder="Ej: Café gratis con tu desayuno"]'))
      .sendKeys(rewardTitle);
    await driver.findElement(By.css('form textarea')).sendKeys('Recompensa creada desde Selenium');

    const numberInputs = await driver.findElements(By.css('form input[type="number"]'));
    await numberInputs[0].clear();
    await numberInputs[0].sendKeys('75');
    await numberInputs[1].clear();
    await numberInputs[1].sendKeys('15');

    // Guardar
    await driver.findElement(By.xpath("//form//button[@type='submit' and contains(., 'Guardar')]")).click();

    // Comprobar que aparece en el grid
    const createdCard = await driver.wait(
      until.elementLocated(By.xpath(`//h3[contains(text(), '${rewardTitle}')]`)),
      5000
    );
    expect(await createdCard.isDisplayed()).toBe(true);
  }, 30000);
});