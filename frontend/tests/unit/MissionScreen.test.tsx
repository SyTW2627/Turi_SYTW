import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import missionsReducer, { type IMission } from '../../src/store/slices/missionsSlice';
import { MissionsScreen } from '../../src/pages/Missions/MissionScreen';

vi.mock('axios');

const mockMission: IMission = {
  _id: 'm1',
  title: 'Sendero de Anaga',
  description: 'Ruta por el bosque',
  category: 'Naturaleza',
  municipality: 'La Laguna',
  location: { type: 'Point', coordinates: [-16.31, 28.48] },
  validationRadiusMeters: 50,
  xpReward: 100,
  coinReward: 50,
};

const renderWithRole = (role: string, routes = false) => {
  const store = configureStore({
    reducer: {
      missions: missionsReducer,
      auth: () => ({ isAuthenticated: true, userId: 'u1', role, coins: 0 }),
    },
    preloadedState: {
      missions: { items: [mockMission] },
    },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter>
        {routes ? (
          <Routes>
            <Route path="/" element={<MissionsScreen />} />
            <Route path="/admin/missions" element={<p>Panel de misiones</p>} />
          </Routes>
        ) : (
          <MissionsScreen />
        )}
      </MemoryRouter>
    </Provider>
  );
};

describe('MissionsScreen (Unit)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // El componente siempre recarga las misiones del servidor al montarse
    vi.mocked(axios.get).mockResolvedValue({ data: [mockMission] });
  });

  it('NO debe mostrar el botón "Gestionar Misiones" a un usuario normal', async () => {
    renderWithRole('user');
    // findBy espera a que termine la carga
    expect(await screen.findByText('Sendero de Anaga')).toBeInTheDocument();
    expect(screen.queryByText('Gestionar Misiones')).not.toBeInTheDocument();
  });

  it('SÍ debe mostrar el botón "Gestionar Misiones" a un admin', async () => {
    renderWithRole('admin');
    expect(await screen.findByText('Gestionar Misiones')).toBeInTheDocument();
  });

  it('cada misión es un enlace al mapa y la búsqueda vacía ofrece borrarla', async () => {
    renderWithRole('user');
    expect(await screen.findByRole('link', { name: /Sendero de Anaga/ })).toHaveAttribute('href', '/mapa');

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar misiones por nombre o municipio' }), {
      target: { value: 'Teide' },
    });
    expect(screen.getByRole('heading', { name: 'No hay misiones con esa búsqueda' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Borrar búsqueda' }));
    expect(screen.getByText('Sendero de Anaga')).toBeInTheDocument();
  });

  it('si falla la carga muestra el error y permite reintentar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(axios.get).mockRejectedValueOnce(new Error('red')).mockResolvedValue({ data: [mockMission] });
    renderWithRole('user');

    expect(await screen.findByRole('alert')).toHaveTextContent('No se han podido cargar las misiones');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Sendero de Anaga')).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledTimes(2);
  });

  it('envía el token guardado y el admin puede ir a gestionar misiones', async () => {
    localStorage.setItem('token', 'abc123');
    renderWithRole('admin', true);

    fireEvent.click(await screen.findByRole('button', { name: 'Gestionar Misiones' }));

    expect(await screen.findByText('Panel de misiones')).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith('/api/missions', { headers: { Authorization: 'Bearer abc123' } });
    localStorage.removeItem('token');
  });
});
