/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
	plugins: [react()],
	resolve: {
		alias: {
			'@': path.resolve(import.meta.dirname, './src'),
		},
	},
	test: {
		environment: 'node',
		setupFiles: ['./src/setupTests.ts'],
		// Vitest blanks CSS by default; the token-contract test reads stylesheets as `?raw` text.
		css: { include: [/\.css\?raw$/] },
	},
});
