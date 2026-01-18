import apiClient from './apiClient';

export interface Notification {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  link?: string;
  data?: any;
  created_at: string;
}

export interface NotificationResponse {
  unread_count: number;
  results: Notification[];
}

export const notificationService = {
  getNotifications: async (): Promise<NotificationResponse> => {
    const response = await apiClient.get<NotificationResponse>('/core/notifications/me/');
    return response.data;
  },

  markAsRead: async (id: string): Promise<void> => {
    await apiClient.post(`/core/notifications/${id}/read/`);
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.post('/core/notifications/mark_all_read/');
  }
};
