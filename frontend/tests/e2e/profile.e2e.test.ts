// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

describe('E2E: Perfil de Usuario, Roles y Cierre de Sesión', () => {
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

  it('debe cargar el perfil del turista, abrir el modo edición y el modal de contraseña', async () => {
    await loginAs(driver, 'ayoze@ejemplo.com', '123456');
    await driver.get(`${BASE_URL}/perfil`);

    // Comprobar secciones principales del perfil turista
    const conquestHeading = await driver.wait(
      until.elementLocated(By.xpath("//h2[contains(text(), 'Conquista Insular')]")),
      5000
    );
    expect(await conquestHeading.isDisplayed()).toBe(true);

    const badgesHeading = await driver.findElement(
      By.xpath("//h2[contains(text(), 'Insignias Desbloqueadas')]")
    );
    expect(await badgesHeading.isDisplayed()).toBe(true);

    // Activar modo edición
    const editBtn = await driver.findElement(By.css('button[aria-label="Editar perfil"]'));
    await editBtn.click();

    const usernameInput = await driver.wait(
      until.elementLocated(By.css('input[aria-label="Nombre de usuario"]')),
      5000
    );
    expect(await usernameInput.isDisplayed()).toBe(true);

    // Abrir y cerrar modal de cambio de contraseña
    const changePassBtn = await driver.findElement(
      By.xpath("//button[contains(., 'Cambiar Contraseña')]")
    );
    await changePassBtn.click();

    const passModal = await driver.wait(until.elementLocated(By.css('div[role="dialog"]')), 5000);
    expect(await passModal.isDisplayed()).toBe(true);

    await driver.findElement(By.css('button[aria-label="Cerrar modal"]')).click();
    await driver.wait(async () => {
      const dialogs = await driver.findElements(By.css('div[role="dialog"]'));
      return dialogs.length === 0;
    }, 5000);
  }, 30000);

  it('debe mostrar la vista de Gestión del Comercio en /comercio/perfil para una cuenta business', async () => {
    await loginAs(driver, 'biz1@turi.com', '123456');
    await driver.get(`${BASE_URL}/comercio/perfil`);

    const businessHeading = await driver.wait(
      until.elementLocated(By.xpath("//h2[contains(text(), 'Gestión del Comercio')]")),
      5000
    );
    expect(await businessHeading.isDisplayed()).toBe(true);

    const conquestSections = await driver.findElements(
      By.xpath("//h2[contains(text(), 'Conquista Insular')]")
    );
    expect(conquestSections.length).toBe(0);
  }, 30000);

  it('debe mostrar la vista de Administración en /admin/perfil para una cuenta admin', async () => {
    await loginAs(driver, 'admin@turi.com', '123456');
    await driver.get(`${BASE_URL}/admin/perfil`);

    const adminHeading = await driver.wait(
      until.elementLocated(By.xpath("//h2[contains(text(), 'Administración de la Plataforma')]")),
      5000
    );
    expect(await adminHeading.isDisplayed()).toBe(true);

    const conquestSections = await driver.findElements(
      By.xpath("//h2[contains(text(), 'Conquista Insular')]")
    );
    expect(conquestSections.length).toBe(0);
  }, 30000);

  it('debe cerrar sesión correctamente y bloquear el acceso posterior a rutas privadas', async () => {
    await loginAs(driver, 'ayoze@ejemplo.com', '123456');
    await driver.get(`${BASE_URL}/perfil`);

    const logoutBtn = await driver.wait(
      until.elementLocated(By.xpath("//button[contains(., 'Cerrar Sesión')]")),
      5000
    );
    await driver.executeScript("arguments[0].scrollIntoView({ block: 'center' });", logoutBtn);
    await logoutBtn.click();

    // Verificar redirección a /login
    await driver.wait(until.urlContains('/login'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/login');

    // Comprobar que ya no puede entrar a una ruta privada
    await driver.get(`${BASE_URL}/comunidad`);
    await driver.wait(until.urlContains('/login'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/login');
  }, 30000);
});