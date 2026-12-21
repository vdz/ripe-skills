/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
	plugins: [react()],
	// The identity of the build. Local persistence does not read a snapshot that a different build saved.
	define: {
		__BUILD_ID__: JSON.stringify(new Date().toISOString()),
	},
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
