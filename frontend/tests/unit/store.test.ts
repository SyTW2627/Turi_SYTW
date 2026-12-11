import { describe, it, expect, beforeEach } from 'vitest';
import authReducer, { loginSuccess, logoutSuccess, updateCoins } from '../../src/store/slices/authSlice';
import missionsReducer, {
  setMissions,
  addMission,
  updateMissionInStore,
  deleteMissionFromStore,
  type IMission,
} from '../../src/store/slices/missionsSlice';

const mission = (id: string, title = `Misión ${id}`): IMission => ({
  _id: id,
  title,
  description: 'Descripción',
  category: 'Naturaleza',
  municipality: 'La Orotava',
  location: { type: 'Point', coordinates: [-16.63, 28.22] },
  validationRadiusMeters: 100,
  xpReward: 50,
  coinReward: 10,
});

describe('authSlice', () => {
  beforeEach(() => localStorage.clear());

  const loggedOut = { isAuthenticated: false, userId: null, role: null, coins: 0 };

  it('loginSuccess guarda el usuario en el estado y en localStorage', () => {
    const state = authReducer(loggedOut, loginSuccess({ userId: 'u1', role: 'tourist' }));

    expect(state).toEqual({ isAuthenticated: true, userId: 'u1', role: 'tourist', coins: 0 });
    expect(localStorage.getItem('isAuthenticated')).toBe('true');
    expect(localStorage.getItem('userId')).toBe('u1');
    expect(localStorage.getItem('userRole')).toBe('tourist');
  });

  it('logoutSuccess limpia el estado y localStorage', () => {
    localStorage.setItem('isAuthenticated', 'true');
    localStorage.setItem('userId', 'u1');
    localStorage.setItem('userRole', 'admin');
    localStorage.setItem('userCoins', '40');

    const state = authReducer(
      { isAuthenticated: true, userId: 'u1', role: 'admin', coins: 40 },
      logoutSuccess(),
    );

    expect(state).toEqual(loggedOut);
    expect(localStorage.length).toBe(0);
  });

  it('updateCoins actualiza las monedas y las persiste', () => {
    const state = authReducer(loggedOut, updateCoins(75));

    expect(state.coins).toBe(75);
    expect(localStorage.getItem('userCoins')).toBe('75');
  });
});

describe('missionsSlice', () => {
  it('setMissions y addMission rellenan la lista', () => {
    let state = missionsReducer(undefined, setMissions([mission('a')]));
    state = missionsReducer(state, addMission(mission('b')));

    expect(state.items.map((m) => m._id)).toEqual(['a', 'b']);
  });

  it('updateMissionInStore reemplaza la misión con el mismo id', () => {
    const state = missionsReducer(
      { items: [mission('a'), mission('b')] },
      updateMissionInStore(mission('b', 'Editada')),
    );

    expect(state.items[1].title).toBe('Editada');
  });

  it('updateMissionInStore no cambia nada si la misión no existe', () => {
    const before = { items: [mission('a')] };
    const state = missionsReducer(before, updateMissionInStore(mission('zzz')));

    expect(state.items).toEqual(before.items);
  });

  it('deleteMissionFromStore quita la misión indicada', () => {
    const state = missionsReducer({ items: [mission('a'), mission('b')] }, deleteMissionFromStore('a'));

    expect(state.items.map((m) => m._id)).toEqual(['b']);
  });
});
