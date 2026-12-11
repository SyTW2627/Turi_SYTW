import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore, type Store } from '@reduxjs/toolkit';
import MainLayout from '../../src/components/mainLayout';
import { BusinessLayout } from '../../src/components/businessLayout';
import { store } from '../../src/store';

const createRoleStore = (role: 'tourist' | 'business' | 'admin'): Store =>
  configureStore({
    reducer: {
      auth: () => ({ isAuthenticated: true, role }),
    },
  });

const renderMain = (path: string, customStore: Store = store) =>
  render(
    <Provider store={customStore}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="*" element={<h1>Pantalla</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  );

const renderBusiness = (path: string, customStore: Store = store) =>
  render(
    <Provider store={customStore}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<BusinessLayout />}>
            <Route path="*" element={<h1>Pantalla</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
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

  it('muestra el enlace Panel solo para roles business y admin', () => {
    const { unmount } = renderMain('/mapa', createRoleStore('business'));
    const [businessHeader] = screen.getAllByRole('navigation', { name: 'Principal' });
    expect(within(businessHeader).getByRole('link', { name: 'Panel' })).toHaveAttribute('href', '/comercio');
    unmount();

    const { unmount: unmountAdmin } = renderMain('/mapa', createRoleStore('admin'));
    const [adminHeader] = screen.getAllByRole('navigation', { name: 'Principal' });
    expect(within(adminHeader).getByRole('link', { name: 'Panel' })).toHaveAttribute('href', '/comercio');
    unmountAdmin();

    renderMain('/mapa', createRoleStore('tourist'));
    const [touristHeader] = screen.getAllByRole('navigation', { name: 'Principal' });
    expect(within(touristHeader).queryByRole('link', { name: 'Panel' })).toBeNull();
  });
});

describe('BusinessLayout', () => {
  it('marca solo la sección actual (Panel no queda activo en sus subrutas)', () => {
    renderBusiness('/comercio/validar', createRoleStore('business'));
    const [header] = screen.getAllByRole('navigation', { name: 'Comercio' });

    expect(within(header).getByRole('link', { name: 'Validar QR' })).toHaveAttribute('aria-current', 'page');
    expect(within(header).getByRole('link', { name: 'Panel' })).not.toHaveAttribute('aria-current');
  });

  it('muestra el enlace para volver a /comunidad solo para rol admin', () => {
    const { unmount } = renderBusiness('/comercio', createRoleStore('admin'));
    expect(screen.getByRole('link', { name: /Volver a la app/i })).toHaveAttribute('href', '/comunidad');
    unmount();

    renderBusiness('/comercio', createRoleStore('business'));
    expect(screen.queryByRole('link', { name: /Volver a la app/i })).toBeNull();
  });
});