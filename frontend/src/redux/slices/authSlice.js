import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../api/axios';
import { endpoints } from '../../api/endpoints';

export const restoreSession = createAsyncThunk('auth/restore', async () => {
  const { data } = await api.get(endpoints.me);
  return data.data.user;
}, { condition: (_, { getState }) => getState().auth.status !== 'loading' });

const auth = createSlice({
  name: 'auth',
  initialState: { user: null, status: 'idle' },
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
      state.status = 'ready';
    },
  },
  extraReducers: builder => {
    builder
      .addCase(restoreSession.pending, state => { state.status = 'loading'; })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = 'ready';
      })
      .addCase(restoreSession.rejected, state => {
        state.user = null;
        state.status = 'error';
      });
  },
});

export const { setUser } = auth.actions;

// Keep passwords out of Redux action payloads and DevTools.
export const submitAccount = (action, fields) => async dispatch => {
  try {
    const method = action === 'profile' ? 'patch' : 'post';
    const { data } = await api[method](endpoints[action], fields);
    dispatch(setUser(data.data.user));
  } catch (error) {
    const response = error.response;
    if (response?.data?.code === 'CSRF' || (response?.status === 401 && action !== 'login')) {
      await dispatch(restoreSession());
    }
    throw new Error(response?.data?.message || 'Could not reach CampWise. Please try again.');
  }
};

export default auth.reducer;
