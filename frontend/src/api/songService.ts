import { apiClient } from './client';
import type { Song, UserSong } from '../types/models';

interface SubmitResponse {
  song_id: string;
  analysis_id: string;
}

export const songService = {
  async submit(url: string): Promise<SubmitResponse> {
    const { data } = await apiClient.post<SubmitResponse>('/songs/', { url });
    return data;
  },

  async getMySongs(): Promise<UserSong[]> {
    const { data } = await apiClient.get<UserSong[]>('/songs/');
    return data;
  },

  async refreshCovers(): Promise<{ updated: number }> {
    const { data } = await apiClient.post<{ updated: number }>('/songs/refresh-covers');
    return data;
  },

  async getSong(songId: string): Promise<Song> {
    const { data } = await apiClient.get<Song>(`/songs/${songId}`);
    return data;
  },

  async deleteMySong(userSongId: string): Promise<void> {
    await apiClient.delete(`/songs/${userSongId}`);
  },
};