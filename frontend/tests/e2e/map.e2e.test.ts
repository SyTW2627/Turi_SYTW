// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

describe('E2E: Mapa Interactivo de Misiones', () => {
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

  it('debe cargar el mapa de Tenerife con marcadores, abrir un popup y navegar a la misión', async () => {
    // Cambia '/mapa' por '/' si en tu App.tsx el mapa está en la ruta raíz
    await driver.get(`${BASE_URL}/mapa`);

    // 1. Verificar que el contenedor de Leaflet carga
    const mapContainer = await driver.wait(
      until.elementLocated(By.css('.leaflet-container')),
      8000
    );
    expect(await mapContainer.isDisplayed()).toBe(true);

    // 2. Esperar a que aparezca al menos un marcador de misión (.turi-pin: el punto de "Tu ubicación"
    //    también es un .leaflet-marker-icon, se pinta antes y puede quedar fuera del mapa)
    const firstMarker = await driver.wait(
      until.elementLocated(By.css('.leaflet-marker-icon.turi-pin')),
      8000
    );
    expect(await firstMarker.isDisplayed()).toBe(true);

    // 3. Hacer clic en el marcador (via JS para evitar solapamientos entre pines de Leaflet)
    const markerTitle = await firstMarker.getAttribute('title');
    await driver.executeScript('arguments[0].click();', firstMarker);

    // 4. Comprobar que se abre la tarjeta de esa misión con el botón "Ver Misión"
    const cardTitle = await driver.wait(until.elementLocated(By.xpath('//section[@aria-labelledby]//h2')), 5000);
    expect(await cardTitle.getText()).toBe(markerTitle);
    const viewMissionBtn = await driver.findElement(By.xpath("//button[contains(text(), 'Ver Misión')]"));
    await driver.wait(until.elementIsVisible(viewMissionBtn), 5000);
    expect(await viewMissionBtn.isDisplayed()).toBe(true);

    // 5. Pulsar "Ver Misión" y verificar navegación a /mision/:id
    await viewMissionBtn.click();
    await driver.wait(until.urlContains('/mision/'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/mision/');
  }, 30000);

  it('muestra el progreso del jugador y abre una misión desde la lista lateral', async () => {
    await driver.get(`${BASE_URL}/mapa`);

    // Tarjeta del jugador con enlace al perfil y barra de experiencia
    const playerLink = await driver.wait(until.elementLocated(By.xpath("//section[@aria-label='Tu progreso']//a[@href='/perfil']")), 8000);
    expect(await playerLink.isDisplayed()).toBe(true);
    expect(await driver.findElement(By.css("section[aria-label='Tu progreso'] [role='progressbar']")).isDisplayed()).toBe(true);

    // En escritorio la lista está a la vista: elegir la primera misión abre su tarjeta
    const firstItem = await driver.wait(
      until.elementLocated(By.xpath("//section[@aria-label='Lista de misiones']//li[1]/button")),
      8000
    );
    await driver.wait(until.elementIsVisible(firstItem), 5000);
    const itemTitle = await firstItem.findElement(By.xpath('.//span[contains(@class, "font-bold")]')).getText();
    await firstItem.click();

    const cardTitle = await driver.wait(until.elementLocated(By.xpath('//section[@aria-labelledby]//h2')), 5000);
    expect(await cardTitle.getText()).toBe(itemTitle);
    expect(await firstItem.getAttribute('aria-current')).toBe('true');
  }, 30000);

  it('muestra la ubicación actual del jugador', async () => {
    // Simula el GPS en el Teide y concede el permiso de ubicación (solo Chrome/Chromium)
    const chromeDriver = driver as chrome.Driver;
    await chromeDriver.sendDevToolsCommand('Browser.grantPermissions', { origin: BASE_URL, permissions: ['geolocation'] });
    await chromeDriver.sendDevToolsCommand('Emulation.setGeolocationOverride', { latitude: 28.2724, longitude: -16.6425, accuracy: 30 });

    await driver.get(`${BASE_URL}/mapa`);

    const userDot = await driver.wait(until.elementLocated(By.css('.leaflet-marker-icon.turi-user-location')), 8000);
    expect(await userDot.isDisplayed()).toBe(true);
    expect(await userDot.getAttribute('title')).toBe('Tu ubicación');
    // Círculo de precisión del GPS alrededor del punto
    expect(await driver.findElements(By.css('path.turi-user-accuracy'))).toHaveLength(1);
  }, 30000);
});