import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import authReducer from '../../src/store/slices/authSlice';
import { MapPlayerCard } from '../../src/components/mapPlayerCard';
import { fetchUserProfile } from '../../src/services/userService';
import type { IUserProfile } from '../../src/types/user';

vi.mock('../../src/services/userService', () => ({ fetchUserProfile: vi.fn() }));

// Como la API real (GET /api/users/:id), el perfil público no trae monedas
const profile = {
  _id: 'u1',
  username: 'CanariaMid',
  email: 'canaria@ejemplo.com',
  role: 'tourist',
  level: 7,
  xp: 1450,
  nextLevelXp: 2000,
  rankName: 'Chicharrero Pro',
  islandRanking: 4,
  consecutiveDays: 2,
  visitedMunicipalities: [],
  unlockedBadges: [],
} as unknown as IUserProfile;

const renderCard = (userId: string | null = 'u1') => {
  // Saldo global de monedas (lo cargan el login, la Tienda y las misiones)
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: { isAuthenticated: true, userId, role: 'tourist', coins: 850 } },
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <MapPlayerCard />
      </MemoryRouter>
    </Provider>,
  );
};

describe('MapPlayerCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('muestra nivel, rango, experiencia y monedas, y enlaza al perfil', async () => {
    vi.mocked(fetchUserProfile).mockResolvedValue(profile);
    renderCard();

    // Un solo enlace accesible al perfil (el del avatar está oculto para no repetirlo)
    expect(await screen.findByRole('link', { name: 'CanariaMid' })).toHaveAttribute('href', '/perfil');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    // Nivel junto al nombre (la insignia "Nv. 7" del avatar es decorativa)
    expect(screen.getByText('Nivel 7')).toBeVisible();
    expect(screen.getByText('Chicharrero Pro', { exact: false })).toBeInTheDocument();
    const xpText = `${(1450).toLocaleString('es-ES')} de ${(2000).toLocaleString('es-ES')} XP`;
    expect(screen.getByRole('progressbar', { name: 'Progreso hasta el nivel 8' })).toHaveAttribute('aria-valuetext', xpText);
    expect(screen.getByText('850')).toBeInTheDocument();
  });

  it('si el perfil no carga, muestra el error y permite reintentar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(fetchUserProfile).mockRejectedValueOnce(new Error('500')).mockResolvedValueOnce(profile);
    renderCard();

    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido cargar tu perfil.');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('link', { name: 'CanariaMid' })).toBeInTheDocument();
    expect(fetchUserProfile).toHaveBeenCalledTimes(2);
  });

  it('sin usuario en el store usa el de localStorage; sin rango ni siguiente nivel usa valores por defecto', async () => {
    localStorage.setItem('userId', 'u-local');
    vi.mocked(fetchUserProfile).mockResolvedValue({
      ...profile,
      avatarUrl: 'https://res.cloudinary.com/demo/avatar.png',
      rankName: undefined,
      nextLevelXp: 0,
    } as unknown as IUserProfile);
    renderCard(null);

    await screen.findByRole('link', { name: 'CanariaMid' });
    expect(fetchUserProfile).toHaveBeenCalledWith('u-local');
    expect(screen.getByText('Explorador', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '1');
    expect(document.querySelector('img')).toHaveAttribute('src', 'https://res.cloudinary.com/demo/avatar.png');
  });

  it('sin usuario autenticado muestra el error sin llamar a la API', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderCard(null);

    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido cargar tu perfil.');
    expect(fetchUserProfile).not.toHaveBeenCalled();
  });
});
