import { Builder, By, until, WebDriver } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome';

export const BASE_URL = 'https://localhost:5173';

export async function createDriver(): Promise<WebDriver> {
  const options = new chrome.Options();
  options.addArguments(
    '--ignore-certificate-errors',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--headless=new',
    '--window-size=1280,1080'
  );

  const builder = new Builder().forBrowser('chrome').setChromeOptions(options);

  // CHROMEDRIVER_PATH permite usar un driver concreto (p. ej. el de Chromium snap:
  // /snap/bin/chromium.chromedriver). Sin ella, Selenium Manager descarga el que
  // coincide con el navegador instalado.
  const driverPath = process.env.CHROMEDRIVER_PATH;
  if (driverPath) {
    builder.setChromeService(new chrome.ServiceBuilder(driverPath));
  }

  return builder.build();
}

export async function clearSession(driver: WebDriver): Promise<void> {
  await driver.get(BASE_URL);
  await driver.manage().deleteAllCookies();
  await driver.executeScript('window.localStorage.clear(); window.sessionStorage.clear();');
}

export async function loginAs(driver: WebDriver, email: string, password: string): Promise<void> {
  await driver.get(`${BASE_URL}/login`);

  const emailInput = await driver.wait(until.elementLocated(By.css('input[type="email"]')), 5000);
  const passInput = await driver.findElement(By.css('input[type="password"]'));
  const loginBtn = await driver.findElement(By.css('button[type="submit"]'));

  await emailInput.sendKeys(email);
  await passInput.sendKeys(password);
  await loginBtn.click();

  await driver.wait(async () => !(await driver.getCurrentUrl()).includes('/login'), 5000);
}