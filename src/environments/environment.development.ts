export const environment = {
  production: false,
  apiUrl: 'http://localhost:8001/api/v1',
  // Paste your admin Sanctum token here for dev. Falls back to localStorage.
  // Get one by logging in as an admin user via POST /api/v1/auth/login.
  adminToken: '',
};
