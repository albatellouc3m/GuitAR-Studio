import { create } from 'zustand';
import { storage } from '../utils/storage';
import type { User } from '../types/models';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => Promise<void>;
  setUser: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,

  setAuth: async (user, token) => {
    await storage.setToken(token);
    await storage.setUser(user);
    set({ user, token, isAuthenticated: true });
  },

  setUser: async (user) => {
    await storage.setUser(user);
    set({ user });
  },

  logout: async () => {
    await storage.clearAll();
    set({ user: null, token: null, isAuthenticated: false });
  },

  restoreSession: async () => {
    const token = await storage.getToken();
    const raw = await storage.getUser();
    if (!token || !raw) return false;
    try {
      const user = JSON.parse(raw) as User;
      set({ user, token, isAuthenticated: true });
      return true;
    } catch {
      return false;
    }
  },
}));
