// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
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

    // 2. Esperar a que aparezca al menos un marcador de misión
    const firstMarker = await driver.wait(
      until.elementLocated(By.css('.leaflet-marker-icon')),
      8000
    );
    expect(await firstMarker.isDisplayed()).toBe(true);

    // 3. Hacer clic en el marcador (via JS para evitar solapamientos entre pines de Leaflet)
    await driver.executeScript('arguments[0].click();', firstMarker);

    // 4. Comprobar que se abre el popup con el botón "Ver Misión"
    const viewMissionBtn = await driver.wait(
      until.elementLocated(By.xpath("//div[contains(@class, 'leaflet-popup-content')]//button[contains(text(), 'Ver Misión')]")),
      5000
    );
    // El popup de Leaflet aparece con un fundido: esperar a que sea visible, no solo a que exista
    await driver.wait(until.elementIsVisible(viewMissionBtn), 5000);
    expect(await viewMissionBtn.isDisplayed()).toBe(true);

    // 5. Pulsar "Ver Misión" y verificar navegación a /mision/:id
    await viewMissionBtn.click();
    await driver.wait(until.urlContains('/mision/'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/mision/');
  }, 30000);
});