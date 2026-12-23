import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  username: string;
  role: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
}

const DEFAULT_USER: User = {
  id: 'direct-access',
  username: 'Operator',
  role: 'operator',
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: DEFAULT_USER,
      token: null,
      login: (user, token) => set({ user, token }),
      logout: () => set({ user: DEFAULT_USER, token: null }),
    }),
    {
      name: 'auth-storage',
    }
  )
);
