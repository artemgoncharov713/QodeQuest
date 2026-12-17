export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  useLocalFallback: true,
  requestTimeoutMs: 5000,
} as const;
