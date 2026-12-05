import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import authReducer from '../../src/store/slices/authSlice';
import MissionCamera from '../../src/components/missionCamera';

vi.mock('axios');
// La webcam real no existe en jsdom
vi.mock('react-webcam', () => ({ default: () => null }));

const mockMission = {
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

const renderCamera = () => {
  const store = configureStore({ reducer: { auth: authReducer } });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/mision/m1']}>
        <Routes>
          <Route path="/mision/:id" element={<MissionCamera />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
};

describe('MissionCamera: simular ubicación', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.get).mockResolvedValue({ data: mockMission });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [] }) },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('muestra los botones de simulación en desarrollo', async () => {
    vi.stubEnv('DEV', true);
    renderCamera();

    expect(await screen.findByRole('button', { name: 'Cerca' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lejos' })).toBeInTheDocument();
  });

  it('no muestra los botones de simulación en producción', async () => {
    vi.stubEnv('DEV', false);
    renderCamera();

    // Esperar a que cargue la misión antes de comprobar
    await screen.findByRole('button', { name: 'Volver al mapa' });
    expect(screen.queryByRole('button', { name: 'Cerca' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lejos' })).not.toBeInTheDocument();
  });
});
