import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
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

const renderWithRole = (role: string) => {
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
        <MissionsScreen />
      </MemoryRouter>
    </Provider>
  );
};

describe('MissionsScreen (Unit)', () => {
  it('NO debe mostrar el botón "Gestionar Misiones" a un usuario normal', () => {
    renderWithRole('user');
    expect(screen.getByText('Sendero de Anaga')).toBeInTheDocument();
    expect(screen.queryByText('Gestionar Misiones')).not.toBeInTheDocument();
  });

  it('SÍ debe mostrar el botón "Gestionar Misiones" a un admin', () => {
    renderWithRole('admin');
    expect(screen.getByText('Gestionar Misiones')).toBeInTheDocument();
  });
});