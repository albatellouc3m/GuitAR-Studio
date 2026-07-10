import { apiClient } from './client';
import type { User } from '../types/models';

interface LoginResponse {
  access_token: string;
  token_type: string;
}

interface RegisterResponse {
  id: string;
  email: string;
  username: string | null;
  avatar_url: string | null;
  created_at: string;
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', { email, password });
    return data;
  },

  async register(email: string, password: string, username?: string): Promise<RegisterResponse> {
    const { data } = await apiClient.post<RegisterResponse>('/auth/register', {
      email,
      password,
      username: username?.trim() || undefined,
    });
    return data;
  },

  async me(token?: string): Promise<User> {
    const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
    const { data } = await apiClient.get<User>('/auth/me', config);
    return data;
  },

  async updateProfile(payload: { username?: string; avatar_url?: string }): Promise<User> {
    const { data } = await apiClient.patch<User>('/auth/me', payload);
    return data;
  },
};
