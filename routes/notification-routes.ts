const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

export const notificationRoutes = {
  List: `${API_URL}/notifications/v2`,
  Read: (id: string) =>
    `${API_URL}/notifications/v2/${encodeURIComponent(id)}/read`,
  ReadAll: `${API_URL}/notifications/v2/read-all`,
  Devices: `${API_URL}/notifications/v2/devices`,
  UnregisterDevice: (deviceId: string) =>
    `${API_URL}/notifications/v2/devices/${encodeURIComponent(deviceId)}/unregister`,
};
