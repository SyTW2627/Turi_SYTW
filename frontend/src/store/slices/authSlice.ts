import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  role: string | null;
  coins: number;
}

const initialState: AuthState = {
  isAuthenticated: localStorage.getItem('isAuthenticated') === 'true',
  userId: localStorage.getItem('userId'),
  role: localStorage.getItem('userRole'),
  coins: Number(localStorage.getItem('userCoins')) || 0,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess: (state, action: PayloadAction<{ userId: string; role: string }>) => {
      // Actualiza el estado de autenticación y almacena la información del usuario en localStorage
      state.isAuthenticated = true;
      state.userId = action.payload.userId;
      state.role = action.payload.role;
      localStorage.setItem('isAuthenticated', 'true');
      localStorage.setItem('userId', action.payload.userId);
      localStorage.setItem('userRole', action.payload.role);
    },
    logoutSuccess: (state) => {
      // Actualiza el estado de autenticación y elimina la información del usuario de localStorage
      state.isAuthenticated = false;
      state.userId = null;
      state.role = null;
      state.coins = 0;
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('userId');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userCoins');
    },
    updateCoins: (state, action: PayloadAction<number>) => {
      state.coins = action.payload;
      localStorage.setItem('userCoins', action.payload.toString());
    }
  }
});

export const { loginSuccess, logoutSuccess, updateCoins } = authSlice.actions;
export default authSlice.reducer;