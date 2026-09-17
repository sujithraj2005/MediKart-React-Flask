import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // Proxy these API routes to the Flask backend
      '/api': 'http://127.0.0.1:5000',
      '/login': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        // Only proxy POST requests for /login so GET serves the React page
        bypass: (req) => {
          if (req.method === 'GET') {
            return req.url;
          }
        }
      },
      '/register_user': 'http://127.0.0.1:5000',
      '/logout': 'http://127.0.0.1:5000',
      '/add_to_cart': 'http://127.0.0.1:5000',
      '/place_order': 'http://127.0.0.1:5000',
      '/schedule_order': 'http://127.0.0.1:5000',
      '/cancel_scheduled_order': 'http://127.0.0.1:5000',
      '/profile/submit': 'http://127.0.0.1:5000',
      '/admin': 'http://127.0.0.1:5000',
      '/sell_back/submit': 'http://127.0.0.1:5000',
      '/scheduler': 'http://127.0.0.1:5000'
    }
  }
})
