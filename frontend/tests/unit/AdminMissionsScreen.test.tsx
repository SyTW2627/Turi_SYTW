import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import missionsReducer, { type IMission } from '../../src/store/slices/missionsSlice';
import { AdminMissionsScreen } from '../../src/pages/Admin/AdminMissionsScreen';

vi.mock('axios');

// Mock ligero de react-leaflet para jsdom
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  Marker: () => null,
  Circle: () => null,
  useMapEvents: () => null,
}));

const existingMission: IMission = {
  _id: 'm1',
  title: 'Mirador de Masca',
  description: 'Foto en el mirador',
  category: 'Naturaleza',
  municipality: 'Buenavista',
  location: { type: 'Point', coordinates: [-16.84, 28.30] },
  validationRadiusMeters: 50,
  xpReward: 150,
  coinReward: 75,
};

const renderAdminScreen = (initialMissions: IMission[] = [existingMission]) => {
  const store = configureStore({
    reducer: { missions: missionsReducer },
    preloadedState: { missions: { items: initialMissions } },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter>
        <AdminMissionsScreen />
      </MemoryRouter>
    </Provider>
  );
};

describe('AdminMissionsScreen (Unit)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.get).mockResolvedValue({ data: [] });
  });

  it('debe crear una misión nueva y mostrarla en la lista', async () => {
    const created: IMission = {
      ...existingMission,
      _id: 'm2',
      title: 'Pico del Teide',
      municipality: 'La Orotava',
    };
    vi.mocked(axios.post).mockResolvedValueOnce({ data: created });

    renderAdminScreen();

    fireEvent.change(screen.getByPlaceholderText('Título de la misión'), {
      target: { value: 'Pico del Teide' },
    });
    fireEvent.change(screen.getByPlaceholderText('Descripción del reto...'), {
      target: { value: 'Sube al teleférico' },
    });
    fireEvent.change(screen.getByPlaceholderText('Municipio (ej. La Orotava)'), {
      target: { value: 'La Orotava' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Crear Misión/i }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        '/api/missions',
        expect.objectContaining({ title: 'Pico del Teide', municipality: 'La Orotava' }),
        { withCredentials: true }
      );
      expect(screen.getByText('Pico del Teide')).toBeInTheDocument();
    });
  });

  it('debe abrir el modal de confirmación y eliminar la misión al confirmar', async () => {
    vi.mocked(axios.delete).mockResolvedValueOnce({ data: { message: 'ok' } });

    renderAdminScreen();

    // Pulsar botón de papelera
    fireEvent.click(screen.getByTitle('Eliminar misión'));

    // Verificar que aparece el modal
    expect(screen.getByText('Eliminar misión')).toBeInTheDocument();

    // Confirmar borrado
    fireEvent.click(screen.getByRole('button', { name: /^Eliminar$/i }));

    await waitFor(() => {
      expect(axios.delete).toHaveBeenCalledWith('/api/missions/m1', { withCredentials: true });
      expect(screen.queryByText('Mirador de Masca')).not.toBeInTheDocument();
    });
  });
});