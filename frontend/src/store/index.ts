import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import missionsReducer from './slices/missionsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    missions: missionsReducer,
    // Agregar otros reducers como profile
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;