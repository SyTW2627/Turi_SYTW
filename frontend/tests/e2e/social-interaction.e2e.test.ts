// @vitest-environment node
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, createDriver, clearSession, loginAs } from './seleniumHelper';

describe('E2E: Interacciones en el Muro Guanche', () => {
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

  it('debe permitir dar y quitar me gusta a una publicación', async () => {
    await driver.get(`${BASE_URL}/comunidad`);

    const likeBtn = await driver.wait(
      until.elementLocated(
        By.css('article button[aria-label="Dar me gusta"], article button[aria-label="Quitar me gusta"]')
      ),
      5000
    );

    const initialLabel = await likeBtn.getAttribute('aria-label');
    const initialCount = Number(await likeBtn.findElement(By.css('span')).getText());
    const expectedLabel = initialLabel === 'Dar me gusta' ? 'Quitar me gusta' : 'Dar me gusta';
    const expectedCount = initialLabel === 'Dar me gusta' ? initialCount + 1 : initialCount - 1;

    // Primer clic: cambiar estado
    await driver.executeScript("arguments[0].scrollIntoView({ block: 'center' });", likeBtn);
    await likeBtn.click();

    await driver.wait(async () => {
      const currentLabel = await likeBtn.getAttribute('aria-label');
      const currentCount = Number(await likeBtn.findElement(By.css('span')).getText());
      return currentLabel === expectedLabel && currentCount === expectedCount;
    }, 5000);

    // Segundo clic: restaurar estado original
    await likeBtn.click();
    await driver.wait(async () => {
      const restoredLabel = await likeBtn.getAttribute('aria-label');
      const restoredCount = Number(await likeBtn.findElement(By.css('span')).getText());
      return restoredLabel === initialLabel && restoredCount === initialCount;
    }, 5000);
  }, 30000);

  it('debe abrir el modal de comentarios, publicar un comentario y cerrarlo', async () => {
    const commentText = `Comentario E2E ${Date.now()}`;

    await driver.get(`${BASE_URL}/comunidad`);

    const commentsBtn = await driver.wait(
      until.elementLocated(By.xpath("//article[1]//button[contains(., 'comentarios')]")),
      5000
    );
    await driver.executeScript("arguments[0].scrollIntoView({ block: 'center' });", commentsBtn);
    await commentsBtn.click();

    // Verificar apertura del modal
    const modal = await driver.wait(until.elementLocated(By.css('div[role="dialog"]')), 5000);
    expect(await modal.isDisplayed()).toBe(true);

    // Escribir y enviar comentario
    const input = await driver.wait(
      until.elementLocated(By.css('input[aria-label="Escribe un comentario"]')),
      5000
    );
    await input.sendKeys(commentText);

    const sendBtn = await driver.findElement(By.css('button[aria-label="Enviar comentario"]'));
    await sendBtn.click();

    // Comprobar que aparece en la lista del modal
    const postedComment = await driver.wait(
      until.elementLocated(By.xpath(`//div[@role='dialog']//p[contains(text(), '${commentText}')]`)),
      5000
    );
    expect(await postedComment.isDisplayed()).toBe(true);

    // Cerrar modal
    await driver.findElement(By.css('button[aria-label="Cerrar comentarios"]')).click();
    await driver.wait(async () => {
      const dialogs = await driver.findElements(By.css('div[role="dialog"]'));
      return dialogs.length === 0;
    }, 5000);
  }, 30000);

  it('debe navegar al perfil público del autor al pulsar en su nombre', async () => {
    await driver.get(`${BASE_URL}/comunidad`);

    const authorBtn = await driver.wait(
      until.elementLocated(By.css('article button')),
      5000
    );
    await authorBtn.click();

    await driver.wait(until.urlContains('/perfil/'), 5000);
    expect(await driver.getCurrentUrl()).toContain('/perfil/');
  }, 20000);
});