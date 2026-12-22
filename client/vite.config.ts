import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The server allows only this origin, so fail instead of moving to another port.
export default defineConfig({ plugins: [react()], server: { port: 5173, strictPort: true } });
