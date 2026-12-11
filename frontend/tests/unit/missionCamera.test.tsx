import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import authReducer from '../../src/store/slices/authSlice';
import MissionCamera from '../../src/components/missionCamera';
import { readPhotoMetadata } from '../../src/components/photoMetadata';

vi.mock('axios');
// La webcam real no existe en jsdom
vi.mock('react-webcam', () => ({ default: () => null }));
// Los metadatos EXIF se simulan; la validación (fecha y radio) es la real
vi.mock('../../src/components/photoMetadata', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/components/photoMetadata')>()),
  readPhotoMetadata: vi.fn(),
}));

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

describe('MissionCamera: subir una foto del dispositivo', () => {
  const photo = () => new File(['jpeg'], 'teide.jpg', { type: 'image/jpeg' });
  const choosePhoto = async (file: File) => {
    const input = await screen.findByLabelText('Elegir una foto del dispositivo');
    fireEvent.change(input, { target: { files: [file] } });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.get).mockResolvedValue({ data: mockMission });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [] }) },
    });
    // jsdom no implementa las URLs de objetos para la vista previa
    URL.createObjectURL = vi.fn(() => 'blob:vista-previa');
    URL.revokeObjectURL = vi.fn();
  });

  it('acepta una foto reciente hecha en la zona y publica con la ubicación de la foto', async () => {
    vi.mocked(readPhotoMetadata).mockResolvedValue({
      latitude: 28.4801,
      longitude: -16.3101,
      DateTimeOriginal: new Date(Date.now() - 2 * 60 * 60 * 1000),
    });
    vi.mocked(axios.post).mockResolvedValue({ data: { reward: { xpAdded: 100, coinsAdded: 50, currentCoins: 500 } } });
    renderCamera();

    await choosePhoto(photo());

    expect(await screen.findByText(/Foto verificada/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Tu foto para la misión Sendero de Anaga' })).toHaveAttribute('src', 'blob:vista-previa');

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Precioso sendero' } });
    fireEvent.click(screen.getByRole('button', { name: /Publicar y reclamar/ }));

    await screen.findByText('¡Misión Cumplida!');
    const formData = vi.mocked(axios.post).mock.calls[0][1] as FormData;
    expect(formData.get('lat')).toBe('28.4801');
    expect(formData.get('lng')).toBe('-16.3101');
    expect((formData.get('image') as File).name).toBe('teide.jpg');
  });

  it('rechaza una foto de hace más de 3 días y explica el motivo', async () => {
    vi.mocked(readPhotoMetadata).mockResolvedValue({
      latitude: 28.48,
      longitude: -16.31,
      DateTimeOriginal: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
    });
    renderCamera();

    await choosePhoto(photo());

    expect(await screen.findByRole('alert')).toHaveTextContent('solo valen fotos de los últimos 3 días');
    expect(screen.queryByText(/Foto verificada/)).not.toBeInTheDocument();
  });

  it('rechaza una foto sin ubicación en sus metadatos', async () => {
    vi.mocked(readPhotoMetadata).mockResolvedValue({ DateTimeOriginal: new Date() });
    renderCamera();

    await choosePhoto(photo());

    expect(await screen.findByRole('alert')).toHaveTextContent('Esta foto no guarda su ubicación');
  });
});
