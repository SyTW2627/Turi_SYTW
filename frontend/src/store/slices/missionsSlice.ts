import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface IMission {
  _id: string;
  title: string;
  description: string;
  category: string;
  municipality: string;
  location: {
    type: 'Point';
    coordinates: number[]; // [longitud, latitud]
  };
  validationRadiusMeters: number;
  xpReward: number;
  coinReward: number;
  sponsorId?: {
    _id: string;
    name: string;
  };
}

interface MissionsState {
  items: IMission[];
}

const initialState: MissionsState = {
  items: [],
};

const missionsSlice = createSlice({
  name: 'missions',
  initialState,
  reducers: {
    setMissions: (state, action: PayloadAction<IMission[]>) => {
      state.items = action.payload;
    },
    addMission: (state, action: PayloadAction<IMission>) => {
      state.items.push(action.payload);
    },
    updateMissionInStore: (state, action: PayloadAction<IMission>) => {
      const index = state.items.findIndex((m) => m._id === action.payload._id);
      if (index !== -1) {
        state.items[index] = action.payload;
      }
    },
    deleteMissionFromStore: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((m) => m._id !== action.payload);
    },
  },
});

export const {
  setMissions,
  addMission,
  updateMissionInStore,
  deleteMissionFromStore,
} = missionsSlice.actions;

export default missionsSlice.reducer;