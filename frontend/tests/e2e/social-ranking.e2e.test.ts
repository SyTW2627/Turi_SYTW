// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

describe('E2E: Comunidad, Ranking Insular y Perfil Público', () => {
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

  it('debe cargar el Muro Guanche y navegar al Ranking Insular con jugadores', async () => {
    await driver.get(`${BASE_URL}/comunidad`);

    const heading = await driver.wait(
      until.elementLocated(By.xpath("//h1[contains(text(), 'Muro Guanche')]")),
      5000
    );
    expect(await heading.isDisplayed()).toBe(true);

    // Pulsar botón Ver Ranking
    const rankingBtn = await driver.wait(
      until.elementLocated(By.xpath("//button[.//span[contains(text(), 'Ver Ranking')]]")),
      5000
    );
    await rankingBtn.click();
    await driver.wait(until.urlContains('/ranking'), 5000);

    // Comprobar cabecera del ranking y que cargan jugadores (botón del podio)
    const rankingTitle = await driver.wait(
      until.elementLocated(By.xpath("//h1[contains(text(), 'Ranking Insular')]")),
      5000
    );
    expect(await rankingTitle.isDisplayed()).toBe(true);

    const firstPlayerBtn = await driver.wait(
      until.elementLocated(By.css('section[aria-label="Podio de los tres primeros"] button')),
      5000
    );
    expect(await firstPlayerBtn.isDisplayed()).toBe(true);

    // Entrar al perfil del jugador pulsando en su tarjeta
    await firstPlayerBtn.click();
    await driver.wait(until.urlContains('/perfil'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/perfil');
  }, 30000);

  it('debe volver a Comunidad desde el Ranking usando el botón de retroceso', async () => {
    await driver.get(`${BASE_URL}/ranking`);

    const backBtn = await driver.wait(
      until.elementLocated(By.css('button[aria-label="Volver a comunidad"]')),
      5000
    );
    await backBtn.click();

    await driver.wait(until.urlContains('/comunidad'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/comunidad');
  }, 20000);
});