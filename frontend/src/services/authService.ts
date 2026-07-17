import api from './api';
import { LoginCredentials, SignupData, TokenResponse, User } from '@/types';

export const authService = {
  async login(credentials: LoginCredentials): Promise<TokenResponse> {
    const { data } = await api.post<TokenResponse>('/api/v1/auth/login', credentials);
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },

  async signup(signupData: SignupData): Promise<TokenResponse> {
    const { data } = await api.post<TokenResponse>('/api/v1/auth/signup', signupData);
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },

  async getMe(): Promise<User> {
    const { data } = await api.get<User>('/api/v1/auth/me');
    localStorage.setItem('user', JSON.stringify(data));
    return data;
  },

  async updateProfile(updateData: { full_name?: string; phone_number?: string; department?: string }): Promise<User> {
    const { data } = await api.put<User>('/api/v1/auth/me', updateData);
    localStorage.setItem('user', JSON.stringify(data));
    return data;
  },

  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
  },

  getToken(): string | null {
    return localStorage.getItem('access_token');
  },

  getUser(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem('access_token');
  },
};
