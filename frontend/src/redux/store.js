import { configureStore } from '@reduxjs/toolkit';
import wishlist from './slices/wishlistSlice';

import auth from './slices/authSlice';

export const store = configureStore({
  reducer: { wishlist, auth },
});
