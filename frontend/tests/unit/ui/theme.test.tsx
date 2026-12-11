import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { ThemeSwitcher, setThemePreference } from '../../../src/components/ui/theme';

describe('Tema claro/oscuro', () => {
  afterEach(() => {
    act(() => setThemePreference('system'));
  });

  it('guarda la elección y la aplica a <html>', () => {
    setThemePreference('dark');

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('turi-theme')).toBe('dark');
  });

  it('"Sistema" borra la preferencia guardada y sigue a prefers-color-scheme', () => {
    setThemePreference('dark');
    setThemePreference('system');

    expect(localStorage.getItem('turi-theme')).toBeNull();
    // jsdom no implementa matchMedia: el sistema cuenta como claro
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('ThemeSwitcher es un grupo de radios con nombre que cambia el tema', () => {
    render(<ThemeSwitcher />);

    expect(screen.getByRole('group', { name: 'Tema' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Sistema' })).toBeChecked();

    fireEvent.click(screen.getByRole('radio', { name: 'Oscuro' }));

    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

describe('Tema al arrancar (initTheme)', () => {
  type ChangeListener = () => void;

  function stubMatchMedia(matches: boolean) {
    const listeners: ChangeListener[] = [];
    const query = {
      matches,
      addEventListener: vi.fn((_: string, listener: ChangeListener) => listeners.push(listener)),
    };
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: () => query });
    return { query, fireChange: () => listeners.forEach((listener) => listener()) };
  }

  /** El módulo guarda la preferencia y si ya se inició: cada prueba lo carga de nuevo. */
  async function loadTheme() {
    vi.resetModules();
    return import('../../../src/components/ui/theme');
  }

  afterEach(() => {
    // @ts-expect-error: jsdom no trae matchMedia; se quita el stub
    delete window.matchMedia;
    document.head.querySelector('meta[name="theme-color"]')?.remove();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('aplica la preferencia guardada, actualiza theme-color y solo se inicia una vez', async () => {
    localStorage.setItem('turi-theme', 'dark');
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);
    const { query } = stubMatchMedia(false);
    const theme = await loadTheme();

    theme.initTheme();
    theme.initTheme();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(meta.content).toBe('#0f1714');
    expect(query.addEventListener).toHaveBeenCalledTimes(1);

    theme.setThemePreference('light');
    expect(meta.content).toBe('#ffffff');
  });

  it('con "Sistema" sigue los cambios del sistema; con una elección fija los ignora', async () => {
    const { query, fireChange } = stubMatchMedia(false);
    const theme = await loadTheme();
    theme.initTheme();
    expect(document.documentElement.dataset.theme).toBe('light');

    query.matches = true;
    fireChange();
    expect(document.documentElement.dataset.theme).toBe('dark');

    theme.setThemePreference('light');
    fireChange();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('si localStorage no está disponible usa "Sistema"', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const theme = await loadTheme();

    expect(renderToString(<theme.ThemeSwitcher />)).toMatch(/checked="" value="system"/);
  });
});
