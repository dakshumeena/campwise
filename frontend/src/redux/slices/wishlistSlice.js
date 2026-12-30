import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../api/axios';
import { endpoints } from '../../api/endpoints';
import { restoreSession, setUser } from './authSlice';
import { message } from '../../hooks/useApi';

export const changeWishlist = createAsyncThunk('wishlist/change', async ({ id, saved }, { rejectWithValue }) => {
  try {
    const { data } = await api[saved ? 'put' : 'delete'](endpoints.wishlist + '/' + id);
    return data.data;
  } catch (err) {
    return rejectWithValue(message(err));
  }
}, { condition: ({ id }, { getState }) => !getState().wishlist.pending[id] });

function initialize(state, action) {
  state.ids = [...new Set(action.payload?.favorites || [])];
  state.pending = {};
}

const wishlist = createSlice({
  name: 'wishlist',
  initialState: { ids: [], pending: {} },
  reducers: {
    syncWishlist(state, action) { state.ids = action.payload; },
  },
  extraReducers: builder => builder
    .addCase(restoreSession.fulfilled, initialize)
    .addCase(setUser, initialize)
    .addCase(changeWishlist.pending, (state, action) => {
      state.pending[action.meta.arg.id] = action.meta.requestId;
    })
    .addCase(changeWishlist.fulfilled, (state, action) => {
      const { id, saved } = action.payload;
      if (state.pending[id] !== action.meta.requestId) return;
      delete state.pending[id];
      state.ids = state.ids.filter(value => value !== id);
      if (saved) state.ids.push(id);
    })
    .addCase(changeWishlist.rejected, (state, action) => {
      const { id } = action.meta.arg;
      if (state.pending[id] === action.meta.requestId) delete state.pending[id];
    }),
});

export const { syncWishlist } = wishlist.actions;
export default wishlist.reducer;
