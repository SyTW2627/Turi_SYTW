// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { fileURLToPath } from 'node:url';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

// Foto real con EXIF: hecha en Roques de García (dentro del radio) el 1 de mayo de 2024
const OLD_PHOTO = fileURLToPath(new URL('./fixtures/foto-antigua-roques.jpg', import.meta.url));

describe('E2E: Subir una foto del dispositivo en una misión', () => {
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

  // Solo lee: la foto se rechaza antes de publicar, así que no se escribe nada en la base de datos
  it('lee los metadatos de la foto y rechaza las que tienen más de 3 días', async () => {
    const missions = (await driver.executeAsyncScript(
      "const done = arguments[arguments.length - 1]; fetch('/api/missions').then((r) => r.json()).then(done);"
    )) as { _id: string; title: string }[];
    const roques = missions.find((m) => m.title === 'Roques de García');
    expect(roques).toBeDefined();

    await driver.get(`${BASE_URL}/mision/${roques!._id}`);
    const fileInput = await driver.wait(until.elementLocated(By.css('input[type="file"]')), 8000);
    // El input está oculto (lo abre el botón "Subir foto"); Selenium solo escribe en inputs visibles
    await driver.executeScript('arguments[0].hidden = false;', fileInput);
    await fileInput.sendKeys(OLD_PHOTO);

    const alert = await driver.wait(until.elementLocated(By.css('[role="alert"]')), 8000);
    expect(await alert.getText()).toContain('solo valen fotos de los últimos 3 días');
    expect(await driver.findElements(By.xpath("//*[contains(text(), 'Foto verificada')]"))).toHaveLength(0);
  }, 30000);
});
