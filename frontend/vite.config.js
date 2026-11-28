import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export function publicConfiguration(environment, production) {
  if (Object.keys(environment).some(name => name.startsWith('VITE_') && name !== 'VITE_API_URL')) {
    throw new Error('Only VITE_API_URL is permitted in the public frontend environment. Keep credentials on the backend.');
  }
  const api = environment.VITE_API_URL || (production ? '/' : 'http://localhost:8000');
  if (api !== '/') {
    let url;
    try {url = new URL(api);} catch {throw new Error('VITE_API_URL must be an API origin or / for same-origin deployment.');}
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/' || (production && url.protocol !== 'https:')) {
      throw new Error('Production API origins require HTTPS and must not include credentials, paths or query strings.');
    }
  }
  return api;
}
export default defineConfig(({mode}) => ({
  define: {'import.meta.env.VITE_API_URL': JSON.stringify(publicConfiguration(loadEnv(mode, process.cwd(), 'VITE_'), mode === 'production'))},
  plugins: [react()],
  server: {
    port: 5173,
  },
}))
