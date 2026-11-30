const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

export const appointmentRoutes = {
  List: {
    url: `${API_URL}/appointments/v2`,
    method: "GET",
  },
  DoctorList: {
    url: `${API_URL}/appointments/v2/doctor`,
    method: "GET",
  },
  Detail: (id: string) => ({
    url: `${API_URL}/appointments/v2/${encodeURIComponent(id)}`,
    method: "GET",
  }),
  Create: {
    url: `${API_URL}/appointments/v2`,
    method: "POST",
  },
  UpdateStatus: (id: string) => ({
    url: `${API_URL}/appointments/v2/${encodeURIComponent(id)}/status`,
    method: "PATCH",
  }),
};
