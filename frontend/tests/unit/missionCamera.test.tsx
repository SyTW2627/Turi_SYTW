import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useImperativeHandle, type Ref } from 'react';
import { render, screen, fireEvent, act, within, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import authReducer from '../../src/store/slices/authSlice';
import MissionCamera from '../../src/components/missionCamera';
import { readPhotoMetadata } from '../../src/components/photoMetadata';
import { toast } from '../../src/components/ui/toast';
import type { ModalProps } from '../../src/components/ui/modal';

vi.mock('axios');
// La webcam real no existe en jsdom: el mock expone getScreenshot por la ref (en React 19 la ref es una prop)
const webcam = vi.hoisted(() => ({ shot: 'data:image/png;base64,aGVsbG8=' as string | null, attachRef: true }));
vi.mock('react-webcam', () => ({
  default: function WebcamMock({ ref }: { ref?: Ref<{ getScreenshot: () => string | null }> }) {
    useImperativeHandle(webcam.attachRef ? ref : undefined, () => ({ getScreenshot: () => webcam.shot }));
    return <div data-testid="webcam" />;
  },
}));
// Permite cerrar el modal de recompensa (que no se puede descartar) para probar su onClose
const modalControl = vi.hoisted(() => ({ forceDismissible: false }));
vi.mock('../../src/components/ui/modal', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/components/ui/modal')>();
  return {
    ...actual,
    Modal: (props: ModalProps) => <actual.Modal {...props} dismissible={props.dismissible || modalControl.forceDismissible} />,
  };
});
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

const renderCamera = (initialPath = '/mision/m1') => {
  const store = configureStore({ reducer: { auth: authReducer } });
  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/mision/:id" element={<MissionCamera />} />
          <Route path="/mision" element={<MissionCamera />} />
          <Route path="/mapa" element={<p>Mapa</p>} />
          <Route path="/comunidad" element={<p>Muro Guanche</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  return { ...view, store };
};

/** GPS simulado: guarda los callbacks de watchPosition para mover al usuario desde el test. */
const stubGeolocation = (initial?: { lat: number; lng: number }) => {
  const geo = {
    success: (_: { coords: { latitude: number; longitude: number } }) => {},
    error: (_: unknown) => {},
    clearWatch: vi.fn(),
    moveTo(lat: number, lng: number) {
      act(() => geo.success({ coords: { latitude: lat, longitude: lng } }));
    },
  };
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      watchPosition: vi.fn((success, error) => {
        geo.success = success;
        geo.error = error;
        // Posición inicial antes de que llegue la misión
        if (initial) success({ coords: { latitude: initial.lat, longitude: initial.lng } });
        return 7;
      }),
      clearWatch: geo.clearWatch,
    },
  });
  return geo;
};

const allowCamera = (track = { stop: vi.fn() }) => {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [track] }) },
  });
  return track;
};

// Misión en [-16.31, 28.48] con 50 m de radio: a ~14 m está dentro y a ~1 km fuera
const INSIDE = { lat: 28.4801, lng: -16.3101 };
const OUTSIDE = { lat: 28.49, lng: -16.31 };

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

describe('MissionCamera: carga, GPS, cámara y publicación', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.get).mockResolvedValue({ data: mockMission });
    allowCamera();
    webcam.shot = 'data:image/png;base64,aGVsbG8=';
    webcam.attachRef = true;
    modalControl.forceDismissible = false;
  });

  afterEach(() => {
    cleanup(); // desmonta antes de quitar el stub (al desmontar se llama a clearWatch)
    // @ts-expect-error: jsdom no trae geolocalización; se quita el stub
    delete navigator.geolocation;
    localStorage.clear();
    vi.unstubAllEnvs();
  });

  /** Lleva la pantalla hasta la reseña con una foto de la cámara hecha dentro de la zona. */
  const takeCameraPhoto = async () => {
    const geo = stubGeolocation(INSIDE);
    const view = renderCamera();
    fireEvent.click(await screen.findByRole('button', { name: 'Toca para activar la cámara' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hacer foto' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  Vistas increíbles  ' } });
    return { ...view, geo };
  };

  it('el botón de cerrar vuelve al mapa', async () => {
    renderCamera();
    fireEvent.click(await screen.findByRole('button', { name: 'Volver al mapa' }));

    expect(await screen.findByText('Mapa')).toBeInTheDocument();
  });

  it('sin id en la ruta no pide la misión y sigue cargando', () => {
    renderCamera('/mision');

    expect(screen.getByRole('status')).toHaveTextContent('Cargando misión...');
    expect(axios.get).not.toHaveBeenCalled();
  });

  it('si la misión no carga avisa y vuelve al mapa', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = vi.spyOn(toast, 'error');
    vi.mocked(axios.get).mockRejectedValueOnce(new Error('404'));
    renderCamera();

    expect(await screen.findByText('Mapa')).toBeInTheDocument();
    expect(error).toHaveBeenCalledWith('No se pudo cargar la misión');
  });

  it('sin permiso de cámara explica cómo seguir; con permiso detiene el stream de prueba', async () => {
    const track = allowCamera();
    const { unmount } = renderCamera();
    await screen.findByRole('button', { name: 'Toca para activar la cámara' });
    expect(track.stop).toHaveBeenCalled();
    unmount();

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue({ name: 'NotAllowedError', message: 'Permission denied' }) },
    });
    renderCamera();

    expect(await screen.findByText('No hay acceso a la cámara')).toBeInTheDocument();
    expect(screen.getByText('Bloqueo de cámara: NotAllowedError - Permission denied')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Toca para activar la cámara' })).not.toBeInTheDocument();
  });

  it('sigue la ubicación en vivo: fuera de la zona, dentro y deja de seguirla al salir', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    // La primera posición llega antes que la misión: la distancia se calcula cuando llega
    const geo = stubGeolocation(OUTSIDE);
    const { unmount } = renderCamera();

    expect(await screen.findByText('Fuera de la zona')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Acércate más: tienes que estar a menos de 50 m.');
    expect(screen.getByText(/metros$/)).toHaveClass('text-danger');
    expect(screen.getByText('28.4900° N')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hacer foto' })).toBeDisabled();

    geo.moveTo(INSIDE.lat, INSIDE.lng);
    expect(screen.getByText('En la zona')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Ubicación verificada: ya puedes hacer la foto.');
    expect(screen.getByText(/metros$/)).toHaveClass('text-primary');
    // Sin cámara activa aún no se puede disparar
    expect(screen.getByRole('button', { name: 'Hacer foto' })).toBeDisabled();

    act(() => geo.error({ code: 3 }));
    expect(consoleError).toHaveBeenCalledWith('Error obteniendo la ubicación:', { code: 3 });

    unmount();
    expect(geo.clearWatch).toHaveBeenCalledWith(7);
  });

  it('dentro de la zona y con la cámara activa hace la foto y permite repetirla', async () => {
    stubGeolocation(INSIDE);
    renderCamera();

    fireEvent.click(await screen.findByRole('button', { name: 'Toca para activar la cámara' }));
    expect(screen.getByTestId('webcam')).toBeInTheDocument();
    expect(screen.getByText(/También puedes subir una hecha aquí/)).toBeInTheDocument();

    const shutter = screen.getByRole('button', { name: 'Hacer foto' });
    expect(shutter).toBeEnabled();
    fireEvent.click(shutter);

    const img = screen.getByRole('img', { name: 'Tu foto para la misión Sendero de Anaga' });
    expect(img).toHaveAttribute('src', webcam.shot);
    expect(img).toHaveClass('object-cover');

    fireEvent.click(screen.getByRole('button', { name: 'Repetir Foto' }));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByTestId('webcam')).toBeInTheDocument();
  });

  it('si la webcam aún no está lista el disparador no hace nada', async () => {
    webcam.attachRef = false;
    stubGeolocation(INSIDE);
    renderCamera();

    fireEvent.click(await screen.findByRole('button', { name: 'Toca para activar la cámara' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hacer foto' }));

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('publica la foto de la cámara con el GPS en vivo y muestra la recompensa', async () => {
    localStorage.setItem('token', 'tok');
    vi.mocked(axios.post).mockResolvedValue({ data: { reward: { leveledUp: true, newLevel: 4, rankName: 'Guanche' } } });
    const { store } = await takeCameraPhoto();

    fireEvent.click(screen.getByRole('button', { name: 'Publicar y reclamar +100 XP' }));

    const dialog = await screen.findByRole('dialog', { name: '¡Misión Cumplida!' });
    const [url, formData, config] = vi.mocked(axios.post).mock.calls[0] as [string, FormData, object];
    expect(url).toBe('/api/social/publications');
    expect(config).toEqual({ headers: { Authorization: 'Bearer tok' } });
    expect(formData.get('missionId')).toBe('m1');
    expect(formData.get('descriptionPub')).toBe('Vistas increíbles');
    expect(formData.get('lat')).toBe(String(INSIDE.lat));
    expect(formData.get('lng')).toBe(String(INSIDE.lng));
    const image = formData.get('image') as File;
    expect(image.name).toMatch(/^mission-m1-\d+\.jpg$/);
    expect(image.type).toBe('image/png');

    // Sin xpAdded/coinsAdded usa la XP de la misión y 25 monedas; sin currentCoins no toca el saldo
    expect(dialog).toHaveTextContent('+100 XP');
    expect(dialog).toHaveTextContent('+25 monedas');
    expect(dialog).toHaveTextContent('¡Has subido al nivel 4! (Guanche)');
    expect(store.getState().auth.coins).toBe(0);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Ver en el Muro Guanche' }));
    expect(await screen.findByText('Muro Guanche')).toBeInTheDocument();
  });

  it('una captura sin tipo MIME se sube como JPEG y sin token no envía cabecera', async () => {
    webcam.shot = 'data:;base64,aGVsbG8=';
    vi.mocked(axios.post).mockResolvedValue({ data: { reward: { xpAdded: 100, coinsAdded: 50 } } });
    await takeCameraPhoto();

    fireEvent.click(screen.getByRole('button', { name: /Publicar y reclamar/ }));

    await screen.findByRole('dialog', { name: '¡Misión Cumplida!' });
    const [, formData, config] = vi.mocked(axios.post).mock.calls[0] as [string, FormData, object];
    expect((formData.get('image') as File).type).toBe('image/jpeg');
    expect(config).toEqual({ headers: {} });
  });

  it('mientras publica lo indica y, si falla, muestra el error del servidor o uno genérico', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let rejectPost!: (reason: unknown) => void;
    vi.mocked(axios.post).mockReturnValueOnce(new Promise((_, reject) => (rejectPost = reject)) as never);
    await takeCameraPhoto();

    fireEvent.click(screen.getByRole('button', { name: /Publicar y reclamar/ }));
    expect(screen.getByRole('button', { name: 'Publicando...' })).toBeDisabled();

    await act(async () => rejectPost({ response: { data: { message: 'Ya completaste esta misión' } } }));
    expect(screen.getByRole('alert')).toHaveTextContent('Ya completaste esta misión');

    vi.mocked(axios.post).mockRejectedValueOnce(new Error('Network Error'));
    fireEvent.click(screen.getByRole('button', { name: /Publicar y reclamar/ }));
    expect(await screen.findByText('Hubo un error al registrar la misión.')).toBeInTheDocument();
  });

  it('el modal de recompensa lleva al Muro también al cerrarse', async () => {
    modalControl.forceDismissible = true;
    vi.mocked(axios.post).mockResolvedValue({ data: { reward: { xpAdded: 100, coinsAdded: 50 } } });
    await takeCameraPhoto();
    fireEvent.click(screen.getByRole('button', { name: /Publicar y reclamar/ }));

    const dialog = await screen.findByRole('dialog', { name: '¡Misión Cumplida!' });
    fireEvent.keyDown(dialog, { key: 'Escape' });

    expect(await screen.findByText('Muro Guanche')).toBeInTheDocument();
  });

  it('en desarrollo simula estar lejos o cerca de la misión', async () => {
    vi.stubEnv('DEV', true);
    renderCamera();

    expect(await screen.findByText('Buscando GPS...')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Esperando tu ubicación.');

    fireEvent.click(screen.getByRole('button', { name: 'Lejos' }));
    expect(screen.getByText('Fuera de la zona')).toBeInTheDocument();
    expect(screen.getByText('28.4900° N')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cerca' }));
    expect(screen.getByText('En la zona')).toBeInTheDocument();
  });

  it('usa coinsReward si la misión no trae coinReward, y 25 si no trae ninguna', async () => {
    const { coinReward: _omit, ...withoutCoins } = mockMission;
    vi.mocked(axios.get).mockResolvedValueOnce({ data: { ...withoutCoins, coinsReward: 30 } });
    const { unmount } = renderCamera();
    expect(await screen.findByText('+30')).toBeInTheDocument();
    unmount();

    vi.mocked(axios.get).mockResolvedValueOnce({ data: withoutCoins });
    renderCamera();
    expect(await screen.findByText('+25')).toBeInTheDocument();
  });
});

describe('MissionCamera: elegir la foto del dispositivo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.get).mockResolvedValue({ data: mockMission });
    allowCamera();
    URL.createObjectURL = vi.fn(() => 'blob:vista-previa');
    URL.revokeObjectURL = vi.fn();
  });

  const input = () => screen.findByLabelText('Elegir una foto del dispositivo');

  it('"Subir foto" abre el selector de archivos', async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    renderCamera();
    await input();

    fireEvent.click(screen.getByRole('button', { name: /Subir foto/ }));
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it('si se cancela el selector no hace nada', async () => {
    renderCamera();
    fireEvent.change(await input(), { target: { files: [] } });

    expect(readPhotoMetadata).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('rechaza formatos no admitidos sin leer los metadatos', async () => {
    renderCamera();
    fireEvent.change(await input(), { target: { files: [new File(['gif'], 'anim.gif', { type: 'image/gif' })] } });

    expect(screen.getByRole('alert')).toHaveTextContent('Formato no admitido');
    expect(readPhotoMetadata).not.toHaveBeenCalled();
  });

  it('mientras lee la foto el botón está ocupado; si no puede leerla lo explica', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let rejectRead!: (reason: unknown) => void;
    vi.mocked(readPhotoMetadata).mockReturnValueOnce(new Promise((_, reject) => (rejectRead = reject)));
    renderCamera();
    fireEvent.change(await input(), { target: { files: [new File(['x'], 'foto.jpg', { type: 'image/jpeg' })] } });

    const button = screen.getByRole('button', { name: /Subir foto/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');

    await act(async () => rejectRead(new Error('archivo dañado')));
    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido leer la información de la foto.');
    expect(button).toBeEnabled();
  });

  it('una foto válida se ve entera y "Cambiar Foto" vuelve a la cámara liberando la vista previa', async () => {
    vi.mocked(readPhotoMetadata).mockResolvedValue({ latitude: 28.4801, longitude: -16.3101, DateTimeOriginal: new Date() });
    renderCamera();
    fireEvent.change(await input(), { target: { files: [new File(['x'], 'foto.jpg', { type: 'image/jpeg' })] } });

    expect(await screen.findByRole('img')).toHaveClass('object-contain');
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar Foto' }));

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:vista-previa');
    expect(await input()).toBeInTheDocument();
  });
});
