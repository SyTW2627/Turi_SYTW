import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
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
});
