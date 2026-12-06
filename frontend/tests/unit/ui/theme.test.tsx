import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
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
