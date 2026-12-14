import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import authReducer from '../../src/store/slices/authSlice';
import LoginScreen from '../../src/pages/auth/LoginScreen';
import RegisterScreen from '../../src/pages/auth/RegisterScreen';

vi.mock('axios');

const renderWithStore = (ui: React.ReactElement) =>
  render(
    <Provider store={configureStore({ reducer: { auth: authReducer } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </Provider>,
  );

/** Monta la pantalla en "/" y pinta el nombre de la ruta a la que navega. */
const renderWithRoutes = (ui: React.ReactElement) => {
  const store = configureStore({ reducer: { auth: authReducer } });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={ui} />
          <Route path="/admin" element={<p>Panel de administración</p>} />
          <Route path="/comercio" element={<p>Panel de comercio</p>} />
          <Route path="/comunidad" element={<p>Comunidad</p>} />
          <Route path="/login" element={<p>Pantalla de login</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return store;
};

const submitLogin = () => {
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'ana@ejemplo.com' } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: '123456' } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
};

describe('LoginScreen', () => {
  beforeEach(() => vi.clearAllMocks());

  it('muestra el error en la página si las credenciales no son válidas', async () => {
    vi.mocked(axios.post).mockRejectedValue(new Error('401'));
    renderWithStore(<LoginScreen />);

    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'falso@ejemplo.com' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'mala' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Error al iniciar sesión');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('un administrador entra al panel de administración', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { user: { id: 'a1', role: 'admin', coins: 0 } } });
    const store = renderWithRoutes(<LoginScreen />);
    submitLogin();

    expect(await screen.findByText('Panel de administración')).toBeInTheDocument();
    expect(store.getState().auth).toMatchObject({ isAuthenticated: true, userId: 'a1', role: 'admin', coins: 0 });
  });

  it('un comercio entra al panel de comercio con sus monedas', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { user: { id: 'b1', role: 'business', coins: 30 } } });
    const store = renderWithRoutes(<LoginScreen />);
    submitLogin();

    expect(await screen.findByText('Panel de comercio')).toBeInTheDocument();
    expect(store.getState().auth).toMatchObject({ isAuthenticated: true, userId: 'b1', role: 'business', coins: 30 });
  });

  it('un turista entra a la comunidad (usa _id y 0 monedas si no vienen)', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { user: { _id: 't1', role: 'tourist' } } });
    const store = renderWithRoutes(<LoginScreen />);
    submitLogin();

    expect(await screen.findByText('Comunidad')).toBeInTheDocument();
    expect(store.getState().auth).toMatchObject({ userId: 't1', role: 'tourist', coins: 0 });
  });
});

describe('RegisterScreen', () => {
  beforeEach(() => vi.clearAllMocks());

  const fill = (password: string, confirm: string) => {
    fireEvent.change(screen.getByLabelText('Nombre de usuario'), { target: { value: 'UsuarioTest' } });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'nuevo@ejemplo.com' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: password } });
    fireEvent.change(screen.getByLabelText('Repetir contraseña'), { target: { value: confirm } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrarse' }));
  };

  it('marca el campo y no llama al servidor si las contraseñas no coinciden', () => {
    renderWithStore(<RegisterScreen />);
    fill('123456', '654321');

    const confirm = screen.getByLabelText('Repetir contraseña');
    expect(confirm).toHaveAttribute('aria-invalid', 'true');
    expect(confirm).toHaveAccessibleDescription('Las contraseñas no coinciden');
    expect(confirm).toHaveFocus();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('muestra el mensaje del servidor si el registro falla', async () => {
    vi.mocked(axios.post).mockRejectedValue({ response: { data: { message: 'El email ya está registrado' } } });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderWithStore(<RegisterScreen />);
    fill('123456', '123456');

    expect(await screen.findByRole('alert')).toHaveTextContent('Fallo en el registro: El email ya está registrado');
  });

  it('si el registro va bien inicia la sesión y lleva al login', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { user: { id: 'n1', role: 'tourist' } } });
    const store = renderWithRoutes(<RegisterScreen />);
    fill('123456', '123456');

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument();
    expect(store.getState().auth.userId).toBe('n1');
  });

  it('acepta también el id como _id', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { user: { _id: 'n2', role: 'tourist' } } });
    const store = renderWithRoutes(<RegisterScreen />);
    fill('123456', '123456');

    await waitFor(() => expect(store.getState().auth.userId).toBe('n2'));
  });

  it('sin respuesta del servidor muestra un error de red', async () => {
    const networkError = new Error('Network Error');
    vi.mocked(axios.post).mockRejectedValue(networkError);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderWithStore(<RegisterScreen />);
    fill('123456', '123456');

    expect(await screen.findByRole('alert')).toHaveTextContent('Fallo en el registro: Error de red o del servidor');
    expect(consoleError).toHaveBeenCalledWith('Error completo:', networkError);
  });
});