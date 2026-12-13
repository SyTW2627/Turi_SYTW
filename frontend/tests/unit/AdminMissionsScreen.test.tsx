import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import missionsReducer, { type IMission } from '../../src/store/slices/missionsSlice';
import { AdminMissionsScreen } from '../../src/pages/Admin/AdminMissionsScreen';
import type { ModalProps } from '../../src/components/ui/modal';
import '@testing-library/jest-dom/vitest';

vi.mock('axios');

// Mock ligero de react-leaflet para jsdom. Guarda los manejadores de useMapEvents y las props
// del círculo para poder simular un clic en el mapa y comprobar el radio dibujado.
const leaflet = vi.hoisted(() => ({
  handlers: {} as { click?: (e: { latlng: { lat: number; lng: number } }) => void },
  circleRadius: 0,
}));
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  Marker: () => null,
  Circle: ({ radius }: { radius: number }) => {
    leaflet.circleRadius = radius;
    return null;
  },
  useMapEvents: (handlers: typeof leaflet.handlers) => {
    leaflet.handlers = handlers;
    return null;
  },
}));

// Permite abrir el modal de borrado sin misión elegida, para probar la guarda de confirmDelete
const modalControl = vi.hoisted(() => ({ forceOpen: false }));
vi.mock('../../src/components/ui/modal', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/components/ui/modal')>();
  return {
    ...actual,
    Modal: (props: ModalProps) => <actual.Modal {...props} open={props.open || modalControl.forceOpen} />,
  };
});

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

  render(
    <Provider store={store}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<AdminMissionsScreen />} />
          <Route path="/misiones" element={<p>Lista de misiones</p>} />
          <Route path="/admin" element={<div>Resumen de administración</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  return store;
};

const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('AdminMissionsScreen (Unit)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.get).mockResolvedValue({ data: [] });
    modalControl.forceOpen = false;
    window.scrollTo = vi.fn();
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

  it('si el store está vacío carga las misiones del servidor', async () => {
    vi.mocked(axios.get).mockResolvedValueOnce({ data: [existingMission] });
    renderAdminScreen([]);

    expect(screen.getByRole('heading', { name: 'Aún no hay misiones' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Mirador de Masca' })).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith('/api/missions');
  });

  it('si falla la carga inicial lo registra y deja la lista vacía', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(axios.get).mockRejectedValueOnce(new Error('500'));
    renderAdminScreen([]);

    await waitFor(() => expect(consoleError).toHaveBeenCalledWith('Error cargando misiones:', expect.any(Error)));
    expect(screen.getByRole('heading', { name: 'Aún no hay misiones' })).toBeInTheDocument();
  });

  it('un clic en el mapa coloca el pin (6 decimales) y un radio vacío se dibuja con 50 m', () => {
    renderAdminScreen();

    act(() => leaflet.handlers.click?.({ latlng: { lat: 28.123456789, lng: -16.987654321 } }));
    expect(screen.getByLabelText('Latitud')).toHaveValue(28.123457);
    expect(screen.getByLabelText('Longitud')).toHaveValue(-16.987654);

    change('Radio (m)', '');
    expect(leaflet.circleRadius).toBe(50);
    change('Radio (m)', '120');
    expect(leaflet.circleRadius).toBe(120);
  });

  it('crea una misión con todos los campos del formulario', async () => {
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { ...existingMission, _id: 'm3', title: 'Casa de los Balcones' } });
    renderAdminScreen();

    change('Título', 'Casa de los Balcones');
    change('Descripción', 'Visita el patio');
    change('Categoría', 'Cultura');
    change('Municipio', 'La Orotava');
    change('Latitud', '28.39');
    change('Longitud', '-16.52');
    change('Radio (m)', '80');
    change('XP', '200');
    change('Monedas', '30');
    fireEvent.click(screen.getByRole('button', { name: 'Crear Misión' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Misión creada correctamente.');
    expect(axios.post).toHaveBeenCalledWith(
      '/api/missions',
      {
        title: 'Casa de los Balcones',
        description: 'Visita el patio',
        category: 'Cultura',
        municipality: 'La Orotava',
        location: { type: 'Point', coordinates: [-16.52, 28.39] },
        validationRadiusMeters: 80,
        xpReward: 200,
        coinReward: 30,
      },
      { withCredentials: true },
    );
    expect(screen.getByLabelText('Título')).toHaveValue('');
  });

  it('edita una misión existente con PUT y vuelve al modo crear', async () => {
    const store = renderAdminScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Editar Mirador de Masca' }));

    expect(screen.getByRole('heading', { name: 'Editar Misión' })).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Mirador de Masca');
    expect(screen.getByLabelText('Latitud')).toHaveValue(28.3);
    expect(screen.getByRole('heading', { name: 'Mirador de Masca' }).closest('.ring-2')).not.toBeNull();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

    let resolvePut!: (value: unknown) => void;
    vi.mocked(axios.put).mockReturnValueOnce(new Promise((r) => (resolvePut = r)) as never);
    change('Título', 'Mirador de Masca (editado)');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(screen.getByRole('button', { name: 'Guardando...' })).toBeDisabled();
    expect(axios.put).toHaveBeenCalledWith(
      '/api/missions/m1',
      expect.objectContaining({ title: 'Mirador de Masca (editado)' }),
      { withCredentials: true },
    );
    await act(async () => resolvePut({ data: { ...existingMission, title: 'Mirador de Masca (editado)' } }));

    expect(screen.getByRole('status')).toHaveTextContent('Misión actualizada correctamente.');
    expect(screen.getByRole('heading', { name: 'Nueva Misión' })).toBeInTheDocument();
    expect(store.getState().missions.items[0].title).toBe('Mirador de Masca (editado)');
  });

  it('cancelar la edición restaura el formulario vacío', () => {
    renderAdminScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Editar Mirador de Masca' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.getByRole('heading', { name: 'Nueva Misión' })).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('');
  });

  it('si falla el guardado muestra el error junto al formulario', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(axios.post).mockRejectedValueOnce(new Error('403'));
    renderAdminScreen();

    change('Título', 'X');
    change('Descripción', 'Y');
    change('Municipio', 'Z');
    fireEvent.click(screen.getByRole('button', { name: 'Crear Misión' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Error al guardar la misión. Verifica tus permisos.');
  });

  it('borrar la misión que se está editando cancela la edición', async () => {
    vi.mocked(axios.delete).mockResolvedValueOnce({});
    renderAdminScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Editar Mirador de Masca' }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Mirador de Masca' }));

    const dialog = screen.getByRole('dialog', { name: 'Eliminar misión' });
    expect(dialog).toHaveTextContent('¿Seguro que quieres eliminar «Mirador de Masca»?');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Misión eliminada.');
    expect(screen.getByRole('heading', { name: 'Nueva Misión' })).toBeInTheDocument();
  });

  it('si falla el borrado avisa en el listado y conserva la misión', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(axios.delete).mockRejectedValueOnce(new Error('500'));
    renderAdminScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Mirador de Masca' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo eliminar la misión.');
    expect(screen.getByRole('heading', { name: 'Mirador de Masca' })).toBeInTheDocument();
  });

  it('el modal de borrado se cierra con Cancelar o con su botón de cerrar', () => {
    renderAdminScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Mirador de Masca' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Mirador de Masca' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(axios.delete).not.toHaveBeenCalled();
  });

  it('confirmar el borrado sin misión elegida no llama al servidor', () => {
    modalControl.forceOpen = true;
    renderAdminScreen();

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
    expect(axios.delete).not.toHaveBeenCalled();
  });

  it('"Volver al Resumen" lleva al panel principal', async () => {
    renderAdminScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Volver al Resumen' }));

    expect(await screen.findByText('Resumen de administración')).toBeInTheDocument();
  });
});
