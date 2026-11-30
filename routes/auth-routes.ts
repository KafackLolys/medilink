const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

export const authRoutes = {
  GoogleStatus: { url: `${API_URL}/auth/v2/google/status`, method: "POST" },
  GoogleComplete: { url: `${API_URL}/auth/v2/google/complete`, method: "POST" },
  Login: {
    url: `${API_URL}/auth/v2/login`,
    method: "POST",
  },
  Register: {
    url: `${API_URL}/auth/v2/register`,
    method: "POST",
  },
  Profile: {
    url: `${API_URL}/auth/v2/profile`,
    method: "GET",
  },
  UpdateAdminProfile: {
    url: `${API_URL}/auth/v2/admin/profile`,
    method: "PATCH",
  },
  Logout: {
    url: `${API_URL}/auth/v2/logout`,
    method: 'POST',
  },
  Refresh: {
    url: `${API_URL}/auth/v2/refresh`,
    method: "POST",
  },
  ResetUserIdentifiers: {
    url: `${API_URL}/auth/v2/reset-password`,
    method: "POST",
  },
};
