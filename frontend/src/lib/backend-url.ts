export const BACKEND_URL = process.env.BACKEND_URL?.trim().replace(/\/+$/, "") ||
  (process.env.VERCEL_ENV === "production"
    ? "https://api.codexsavvy.com/likeable"
    : "http://localhost:3001");
