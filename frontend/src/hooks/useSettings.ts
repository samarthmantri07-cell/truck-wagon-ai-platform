import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSettings, updateSettings, SystemSettingsMap } from '@/services/settings';

export const useSettings = () => {
  return useQuery({
    queryKey: ['system-settings'],
    queryFn: getSettings,
  });
};

export const useUpdateSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SystemSettingsMap) => updateSettings(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['system-settings'], updated);
    },
  });
};
