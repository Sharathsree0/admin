export const BACKEND = (
  (process.env.BACKEND_URL || '').replace(/\/+$/, '').replace(/\/api$/, '') ||
  (process.env.NODE_ENV === 'production' ? 'https://apx.ptmisbahftc.com' : 'http://localhost:5000')
);