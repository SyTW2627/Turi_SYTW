import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import axios from 'axios';
import missionsReducer, { type IMission } from '../../src/store/slices/missionsSlice';
import authReducer from '../../src/store/slices/authSlice';
import { MissionsScreen } from '../../src/pages/Missions/MissionScreen';
import MissionCamera from '../../src/components/missionCamera';

vi.mock('axios');
// La webcam real no existe en jsdom
vi.mock('react-webcam', () => ({ default: () => null }));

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

// Sustituye a las pantallas de destino y muestra dónde hemos llegado
const MapProbe = () => {
  const location = useLocation();
  const state = location.state as { openMissionId?: string } | null;
  return <div>{`mapa:${state?.openMissionId ?? 'sin-mision'}`}</div>;
};
const WelcomeProbe = () => <div>bienvenida</div>;

const renderAt = (initialPath: string) => {
  const store = configureStore({ reducer: { missions: missionsReducer, auth: authReducer } });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/" element={<WelcomeProbe />} />
          <Route path="/mapa" element={<MapProbe />} />
          <Route path="/misiones" element={<MissionsScreen />} />
          <Route path="/mision/:id" element={<MissionCamera />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
};

describe('Navegación al mapa (/mapa)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [] }) },
    });
  });

  it('al pulsar una misión en la lista abre el mapa con esa misión', async () => {
    vi.mocked(axios.get).mockResolvedValue({ data: [mockMission] });
    renderAt('/misiones');

    fireEvent.click(await screen.findByText('Sendero de Anaga'));

    expect(await screen.findByText('mapa:m1')).toBeTruthy();
  });

  it('el botón de cerrar de la cámara vuelve al mapa', async () => {
    vi.mocked(axios.get).mockResolvedValue({ data: mockMission });
    renderAt('/mision/m1');

    fireEvent.click(await screen.findByRole('button', { name: 'Volver al mapa' }));

    expect(await screen.findByText('mapa:sin-mision')).toBeTruthy();
  });

  it('si la misión no carga, la cámara vuelve al mapa', async () => {
    vi.mocked(axios.get).mockRejectedValue(new Error('404'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderAt('/mision/no-existe');

    expect(await screen.findByText('mapa:sin-mision')).toBeTruthy();
  });
});
