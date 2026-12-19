import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default ({ mode }) => {
    return defineConfig({
        plugins: [
            react()
        ],
        build: {
            target: 'esnext',
            modulePreload: false,
            minify: false,
            cssCodeSplit: false,
        },
    });
};
