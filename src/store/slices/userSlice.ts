import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface User {
  _id?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  role?: string;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  profilePicture?: string;
}

interface UserState {
  user: User | null;
  isLoaded: boolean;
}

const initialState: UserState = {
  user: null,
  isLoaded: false,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.isLoaded = true;
    },
    clearUser: (state) => {
      state.user = null;
      state.isLoaded = true;
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    initializeUser: (state) => {
      // Initialize from localStorage on app load
      if (typeof window !== 'undefined') {
        const userData = localStorage.getItem('user');
        if (userData) {
          try {
            state.user = JSON.parse(userData);
            state.isLoaded = true;
          } catch (error) {
            console.error('Error parsing user data from localStorage:', error);
            state.user = null;
            state.isLoaded = true;
          }
        } else {
          state.isLoaded = true;
        }
      }
    },
  },
});

export const { setUser, clearUser, updateUser, initializeUser } = userSlice.actions;
export default userSlice.reducer;
