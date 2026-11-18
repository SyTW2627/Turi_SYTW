// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { Builder, By, until, WebDriver } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome';
// @ts-expect-error chromedriver no incluye tipos de TS
import chromedriver from 'chromedriver';

const BASE_URL = 'https://localhost:5173';
const TEST_TITLE = 'Misión E2E Selenium';

describe('E2E: CRUD de Misiones y Control de Acceso', () => {
  let driver: WebDriver;

  beforeAll(async () => {
    const options = new chrome.Options();
    options.addArguments(
      '--ignore-certificate-errors',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--headless=new',
      '--window-size=1280,1080'
    );

    const service = new chrome.ServiceBuilder(chromedriver.path);

    driver = await new Builder()
      .forBrowser('chrome')
      .setChromeOptions(options)
      .setChromeService(service)
      .build();
  }, 30000);

  beforeEach(async () => {
    await driver.get(BASE_URL);
    await driver.manage().deleteAllCookies();
    await driver.executeScript('window.localStorage.clear(); window.sessionStorage.clear();');
  });

  afterAll(async () => {
    if (driver) {
      await driver.quit();
    }
  });

  it('debe permitir al admin iniciar sesión, crear una misión y eliminarla', async () => {
    // 1. Login como admin
    await driver.get(`${BASE_URL}/login`);

    const emailInput = await driver.wait(until.elementLocated(By.css('input[type="email"]')), 5000);
    const passInput = await driver.findElement(By.css('input[type="password"]'));
    const loginBtn = await driver.findElement(By.css('button[type="submit"]'));

    await emailInput.sendKeys('admin@turi.com'); // Cambia por tu email de admin real
    await passInput.sendKeys('123456');          // Cambia por tu contraseña de admin real
    await loginBtn.click();

    await driver.wait(async () => !(await driver.getCurrentUrl()).includes('/login'), 5000);

    // 2. Ir a /misiones y entrar al panel de admin
    await driver.get(`${BASE_URL}/misiones`);
    const manageBtn = await driver.wait(
      until.elementLocated(By.xpath("//button[contains(text(), 'Gestionar Misiones')]")),
      5000
    );
    await manageBtn.click();
    await driver.wait(until.urlContains('/admin/missions'), 5000);

    // 3. Crear misión de prueba
    await driver.findElement(By.css('input[placeholder="Título de la misión"]')).sendKeys(TEST_TITLE);
    await driver.findElement(By.css('textarea[placeholder="Descripción del reto..."]')).sendKeys('Descripción E2E');
    await driver.findElement(By.css('input[placeholder="Municipio (ej. La Orotava)"]')).sendKeys('La Laguna');

    const submitBtn = await driver.findElement(
      By.xpath("//button[contains(text(), 'Crear Misión')]")
    );
    await driver.executeScript("arguments[0].scrollIntoView({ block: 'center' });", submitBtn);
    await submitBtn.click();

    const feedback = await driver.wait(
      until.elementLocated(By.xpath("//*[contains(text(), 'Misión creada correctamente.')]")),
      5000
    );
    expect(await feedback.isDisplayed()).toBe(true);

    // 4. Comprobar que aparece en el listado
    const missionCard = await driver.wait(
      until.elementLocated(By.xpath(`//h3[contains(text(), '${TEST_TITLE}')]`)),
      5000
    );
    expect(await missionCard.isDisplayed()).toBe(true);

    // 5. Eliminar la misión con el modal de confirmación
    const deleteBtn = await driver.findElement(
      By.xpath(`//h3[contains(text(), '${TEST_TITLE}')]/ancestor::div[2]//button[@title='Eliminar misión']`)
    );
    await driver.executeScript("arguments[0].scrollIntoView({ block: 'center' });", deleteBtn);
    await deleteBtn.click();

    const confirmDeleteBtn = await driver.wait(
      until.elementLocated(By.xpath("//div[contains(@class, 'fixed')]//button[text()='Eliminar']")),
      5000
    );
    await confirmDeleteBtn.click();

    const deleteFeedback = await driver.wait(
      until.elementLocated(By.xpath("//*[contains(text(), 'Misión eliminada.')]")),
      5000
    );
    expect(await deleteFeedback.isDisplayed()).toBe(true);
  }, 30000);

  it('debe ocultar "Gestionar Misiones" y bloquear /admin/missions a un usuario normal', async () => {
    // 1. Login como usuario normal
    await driver.get(`${BASE_URL}/login`);

    const emailInput = await driver.wait(until.elementLocated(By.css('input[type="email"]')), 5000);
    const passInput = await driver.findElement(By.css('input[type="password"]'));
    const loginBtn = await driver.findElement(By.css('button[type="submit"]'));

    await emailInput.sendKeys('ayoze@ejemplo.com');
    await passInput.sendKeys('123456');         
    await loginBtn.click();

    await driver.wait(async () => !(await driver.getCurrentUrl()).includes('/login'), 5000);

    // 2. Ir a /misiones y comprobar que NO existe el botón de admin
    await driver.get(`${BASE_URL}/misiones`);
    await driver.wait(until.elementLocated(By.css('main, h1, h2')), 5000);

    const manageBtns = await driver.findElements(
      By.xpath("//button[contains(text(), 'Gestionar Misiones')]")
    );
    expect(manageBtns.length).toBe(0);

    // 3. Intentar entrar directamente a /admin/missions y verificar redirección
    await driver.get(`${BASE_URL}/admin/missions`);
    await driver.wait(async () => !(await driver.getCurrentUrl()).includes('/admin/missions'), 5000);

    expect(await driver.getCurrentUrl()).not.toContain('/admin/missions');
  }, 30000);
});