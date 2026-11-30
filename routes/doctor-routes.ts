const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

export const doctorRoutes = {
  MyProfile: {
    url: `${API_URL}/doctors/v2/me`,
    method: "GET",
  },
  MyDocuments: {
    url: `${API_URL}/doctors/v2/me/documents`,
    method: "POST",
  },
  DeleteMyDocument: (id: string) => ({
    url: `${API_URL}/doctors/v2/me/documents/${encodeURIComponent(id)}`,
    method: "DELETE",
  }),
  List: {
    url: `${API_URL}/doctors/v2`,
    method: "GET",
  },
  Detail: (id: string) => ({
    url: `${API_URL}/doctors/v2/${encodeURIComponent(id)}`,
    method: "GET",
  }),
};
