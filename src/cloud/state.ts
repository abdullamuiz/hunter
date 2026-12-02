import { create } from 'zustand';
import { isCloudConfigured } from './config';

export interface CloudState {
  configured: boolean;
  user: { uid: string; name: string } | null;
  status: 'off' | 'idle' | 'syncing' | 'error';
  lastSync?: number;
  guildIds: string[];
}

export const useCloud = create<CloudState>()(() => ({ configured: isCloudConfigured(), user: null, status: 'off', guildIds: [] }));
