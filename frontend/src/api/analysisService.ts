import { apiClient } from './client';
import { API_BASE_URL } from '../utils/constants';
import { storage } from '../utils/storage';
import type { Analysis } from '../types/models';

export const analysisService = {
  /** Build a URL for the original audio, embedding the token as a query param
   *  so react-native-track-player can stream it without custom headers. */
  async getAudioUrl(analysisId: string): Promise<string> {
    const token = await storage.getToken();
    const base = `${API_BASE_URL}/analysis/${analysisId}/audio`;
    return token ? `${base}?token=${encodeURIComponent(token)}` : base;
  },

  /** Build a URL for a separated stem. */
  async getStemUrl(analysisId: string, stem: string): Promise<string> {
    const token = await storage.getToken();
    const base = `${API_BASE_URL}/analysis/${analysisId}/stem/${stem}`;
    return token ? `${base}?token=${encodeURIComponent(token)}` : base;
  },

  async getAnalysis(analysisId: string): Promise<Analysis> {
    const { data } = await apiClient.get<Analysis>(`/analysis/${analysisId}`);
    return data;
  },
};