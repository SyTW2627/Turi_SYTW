import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import authReducer from '../../src/store/slices/authSlice';
import { TiendaScreen } from '../../src/pages/Store/StoreScreen';

vi.mock('axios');

describe('TiendaScreen (Unit)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.post).mockResolvedValue({ data: { data: [] } });
    vi.mocked(axios.get).mockResolvedValue({ data: { coins: 777 } });
  });

  it('muestra el saldo real del servidor (GET /api/users/me)', async () => {
    const store = configureStore({ reducer: { auth: authReducer } });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <TiendaScreen />
        </MemoryRouter>
      </Provider>
    );

    expect(await screen.findByText('777')).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith('/api/users/me');
  });
});
