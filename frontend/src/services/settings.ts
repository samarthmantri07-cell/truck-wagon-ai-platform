import apiClient from '@/lib/apiClient';

export type SystemSettingsMap = Record<string, string>;

export const getSettings = async (): Promise<SystemSettingsMap> => {
  const { data } = await apiClient.get('/settings');
  return data;
};

export const updateSettings = async (settings: SystemSettingsMap): Promise<SystemSettingsMap> => {
  const { data } = await apiClient.put('/settings', settings);
  return data;
};
