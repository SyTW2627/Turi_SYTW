import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import authReducer from '../../src/store/slices/authSlice';
import { TiendaScreen } from '../../src/pages/Store/StoreScreen';
import { toast } from '../../src/components/ui/toast';
import type { ModalProps } from '../../src/components/ui/modal';

vi.mock('axios');

// Permite abrir el modal sin oferta elegida, para probar la guarda de handlePurchase
const modalControl = vi.hoisted(() => ({ forceOpen: false }));
vi.mock('../../src/components/ui/modal', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/components/ui/modal')>();
  return {
    ...actual,
    Modal: (props: ModalProps) => <actual.Modal {...props} open={props.open || modalControl.forceOpen} />,
  };
});

const croissant = {
  _id: 'r1',
  title: 'Café y croissant',
  description: 'Desayuno en la plaza',
  costInCoins: 50,
  stock: 1,
  isActive: true,
  businessId: { _id: 'b1', name: 'Café Central', municipality: 'La Laguna' },
  category: 'Gastronomía',
};

// Sin comercio ni descripción (datos incompletos del backend) y más cara que el saldo
const camiseta = {
  _id: 'r2',
  title: 'Camiseta Turi',
  description: '',
  costInCoins: 500,
  stock: 3,
  isActive: true,
  category: 'Merchandising',
};

const renderStore = (auth: typeof authReducer = authReducer) => {
  const store = configureStore({ reducer: { auth } });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<TiendaScreen />} />
          <Route path="/monedero" element={<p>Monedero</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return store;
};

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

describe('TiendaScreen (Unit)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.post).mockResolvedValue({ data: { data: [] } });
    vi.mocked(axios.get).mockResolvedValue({ data: { coins: 777 } });
  });

  afterEach(() => {
    localStorage.clear();
    modalControl.forceOpen = false;
  });

  it('muestra el saldo real del servidor (GET /api/users/me)', async () => {
    renderStore();

    expect(await screen.findByText('777')).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith('/api/users/me');
    expect(screen.getByRole('heading', { name: 'No hay ofertas disponibles en este momento' })).toBeInTheDocument();
  });

  it('pide el catálogo con el token guardado y pinta cada oferta', async () => {
    localStorage.setItem('token', 'abc');
    vi.mocked(axios.post).mockResolvedValue({ data: { data: [croissant, camiseta] } });
    vi.mocked(axios.get).mockResolvedValue({ data: { coins: 100 } });
    renderStore();

    const croissantCard = (await screen.findByRole('heading', { name: 'Café y croissant' })).closest('li')!;
    expect(axios.post).toHaveBeenCalledWith('/api/store/rewards', {}, { headers: { Authorization: 'Bearer abc' } });
    expect(within(croissantCard).getByText('Café Central, La Laguna')).toBeInTheDocument();
    expect(within(croissantCard).getByText('Desayuno en la plaza')).toBeInTheDocument();
    expect(within(croissantCard).queryByText(/Te faltan/)).not.toBeInTheDocument();

    const camisetaCard = screen.getByRole('heading', { name: 'Camiseta Turi' }).closest('li')!;
    expect(within(camisetaCard).getByText('Comercio, Tenerife')).toBeInTheDocument();
    expect(camisetaCard).toHaveTextContent('Te faltan 400 monedas');
  });

  it('canjea una oferta: actualiza el saldo, quita la que se agota y avisa', async () => {
    localStorage.setItem('token', 'abc');
    const success = vi.spyOn(toast, 'success');
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { data: [croissant, camiseta] } });
    vi.mocked(axios.get).mockResolvedValue({ data: { coins: 100 } });
    const store = renderStore();

    fireEvent.click(await screen.findByRole('button', { name: 'Canjear por 50' }));
    const dialog = screen.getByRole('dialog', { name: 'Café y croissant' });
    expect(within(dialog).getByText('Café Central, La Laguna')).toBeInTheDocument();
    expect(within(dialog).getByText('50 monedas')).toBeInTheDocument();

    const redeem = deferred<{ data: { data: { newBalance: number } } }>();
    vi.mocked(axios.post).mockReturnValueOnce(redeem.promise as never);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirmar canje' }));

    expect(within(dialog).getByRole('button', { name: 'Procesando...' })).toBeDisabled();
    expect(axios.post).toHaveBeenLastCalledWith('/api/store/redeem', { rewardId: 'r1' }, { headers: { Authorization: 'Bearer abc' } });

    redeem.resolve({ data: { data: { newBalance: 50 } } });

    expect(await screen.findByRole('heading', { name: 'Camiseta Turi' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Café y croissant' })).not.toBeInTheDocument();
    expect(store.getState().auth.coins).toBe(50);
    expect(success).toHaveBeenCalledWith('Revisa tu Monedero para ver el cupón.', { title: '¡Compra exitosa!' });
  });

  it('si el saldo no llega avisa y muestra el error del servidor; sin mensaje usa uno genérico', async () => {
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { data: [croissant, camiseta] } });
    vi.mocked(axios.get).mockResolvedValue({ data: { coins: 100 } });
    renderStore();

    fireEvent.click(await screen.findByRole('button', { name: 'Canjear por 500' }));
    const dialog = screen.getByRole('dialog', { name: 'Camiseta Turi' });
    expect(within(dialog).getByText('Comercio, Tenerife')).toBeInTheDocument();
    expect(within(dialog).getByText('-400 monedas')).toHaveClass('text-danger');
    expect(within(dialog).getByText(/Tu saldo no cubre este canje: te faltan 400 monedas/)).toBeInTheDocument();

    vi.mocked(axios.post).mockRejectedValueOnce({ response: { data: { message: 'Saldo insuficiente' } } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirmar canje' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Saldo insuficiente');
    expect(within(dialog).queryByText(/Tu saldo no cubre/)).not.toBeInTheDocument();
    expect(axios.post).toHaveBeenLastCalledWith('/api/store/redeem', { rewardId: 'r2' }, { headers: {} });

    vi.mocked(axios.post).mockRejectedValueOnce(new Error('Network Error'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirmar canje' }));
    expect(await within(dialog).findByText('Error al procesar la compra')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('si falla la carga muestra el error y permite reintentar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(axios.post).mockRejectedValueOnce(new Error('500'));
    renderStore();

    expect(await screen.findByRole('heading', { name: 'No se han podido cargar las ofertas' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: 'No hay ofertas disponibles en este momento' })).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledTimes(2);
  });

  it('"Mis Cupones" lleva al monedero', async () => {
    renderStore();
    fireEvent.click(await screen.findByRole('button', { name: /Mis Cupones/ }));

    expect(await screen.findByText('Monedero')).toBeInTheDocument();
  });

  it('si el store aún no tiene monedas muestra 0', async () => {
    // Estado sin el campo coins (p. ej. guardado por una versión anterior)
    renderStore((() => ({ isAuthenticated: true, userId: 'u1', role: 'tourist' })) as unknown as typeof authReducer);

    expect(await screen.findByRole('heading', { name: 'No hay ofertas disponibles en este momento' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Saldo disponible' })).toHaveTextContent('0monedas');
  });

  it('confirmar sin oferta elegida no llama al servidor', async () => {
    modalControl.forceOpen = true;
    renderStore();
    await screen.findByText('777');

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar canje' }));

    expect(axios.post).toHaveBeenCalledTimes(1); // solo la carga del catálogo
  });
});
