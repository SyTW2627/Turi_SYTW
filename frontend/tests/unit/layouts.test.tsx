import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import MainLayout from '../../src/components/mainLayout';
import { BusinessLayout } from '../../src/components/businessLayout';

const renderMain = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="*" element={<h1>Pantalla</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

const renderBusiness = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<BusinessLayout />}>
          <Route path="*" element={<h1>Pantalla</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

describe('MainLayout', () => {
  it('muestra la navegación con texto y marca la pantalla actual', () => {
    renderMain('/tienda');
    // jsdom no aplica media queries: están en el DOM la cabecera (≥ 768 px) y la barra inferior
    const [header, tabBar] = screen.getAllByRole('navigation', { name: 'Principal' });

    for (const nav of [header, tabBar]) {
      expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual([
        'Mapa',
        'Misiones',
        'Comunidad',
        'Tienda',
        'Perfil',
      ]);
      expect(within(nav).getByRole('link', { name: 'Tienda' })).toHaveAttribute('aria-current', 'page');
    }
  });

  it('no marca Perfil al ver el perfil de otro jugador', () => {
    renderMain('/perfil/123');
    const [header] = screen.getAllByRole('navigation', { name: 'Principal' });
    expect(within(header).getByRole('link', { name: 'Perfil' })).not.toHaveAttribute('aria-current');
  });

  it('permite saltar la navegación hasta el contenido', () => {
    renderMain('/misiones');
    const skip = screen.getByRole('link', { name: 'Saltar al contenido' });
    expect(skip).toHaveAttribute('href', '#contenido');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido');
  });
});

describe('BusinessLayout', () => {
  it('marca solo la sección actual (Panel no queda activo en sus subrutas)', () => {
    renderBusiness('/comercio/validar');
    const [header] = screen.getAllByRole('navigation', { name: 'Comercio' });

    expect(within(header).getByRole('link', { name: 'Validar QR' })).toHaveAttribute('aria-current', 'page');
    expect(within(header).getByRole('link', { name: 'Panel' })).not.toHaveAttribute('aria-current');
  });
});
