import { describe, it, expect } from 'vitest';

const sources = import.meta.glob<string>('/src/**/*.{ts,tsx,css}', {
	query: '?raw',
	import: 'default',
	eager: true,
});

const TOKENS_PATH = '/src/assets/styles/tokens.css';
const GLOBAL_STYLE_PATH = '/src/components/GlobalStyle/GlobalStyle.tsx';
const OVERLAY_PATH = /^\/src\/assets\/styles\/(clients|themes)\/[^/]+\.css$/;
const LAYER_ORDER = /@layer\s+[\w-]+\s*,/;

/** Every source file outside `__tests__`, as [path, text] pairs. */
const appSources = Object.entries(sources).filter(([path]) => !path.includes('/__tests__/'));

function matchesOf(source: string, pattern: RegExp): string[] {
	return [...source.matchAll(pattern)].map((match) => match[1]);
}

/** Custom properties a file declares (`--name:`). */
function declared(source: string): string[] {
	return matchesOf(source, /(--[\w-]+)\s*:/g);
}

/** Custom properties a file reads (`var(--name`). */
function read(source: string): string[] {
	return matchesOf(source, /var\(\s*(--[\w-]+)/g);
}

const foundation = new Set(declared(sources[TOKENS_PATH] ?? ''));

describe('token contract', () => {
	it('declares the foundation in tokens.css', () => {
		expect(foundation.size).toBeGreaterThan(0);
	});

	it('reads only tokens the foundation declares', () => {
		const undeclared = appSources.flatMap(([path, source]) =>
			read(source)
				.filter((name) => !name.startsWith('--_') && !foundation.has(name))
				.map((name) => `${path}: ${name}`),
		);
		expect(undeclared).toEqual([]);
	});

	it('states the layer order once, as the first rule of tokens.css', () => {
		const elsewhere = appSources
			.filter(([path, source]) => path !== TOKENS_PATH && LAYER_ORDER.test(source))
			.map(([path]) => path);
		expect(elsewhere).toEqual([]);

		const firstRule = (sources[TOKENS_PATH] ?? '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
		expect(firstRule).toMatch(new RegExp(`^${LAYER_ORDER.source}`));
	});

	it('has GlobalStyle import tokens.css before any other stylesheet', () => {
		const stylesheets = matchesOf(sources[GLOBAL_STYLE_PATH] ?? '', /import\s+['"]([^'"]+\.css)['"]/g);
		expect(stylesheets[0]).toBe('@/assets/styles/tokens.css');
	});

	it('lets a client or theme overlay redeclare only foundation tokens', () => {
		const invented = appSources
			.filter(([path]) => OVERLAY_PATH.test(path))
			.flatMap(([path, source]) =>
				declared(source)
					.filter((name) => !foundation.has(name))
					.map((name) => `${path}: ${name}`),
			);
		expect(invented).toEqual([]);
	});

	it('sets every --_ local property a styled file reads', () => {
		const setters = appSources
			.filter(([path]) => path.endsWith('.tsx') && !path.endsWith('.styled.tsx'))
			.map(([, source]) => source)
			.join('\n');
		const unset = appSources
			.filter(([path]) => path.endsWith('.styled.tsx'))
			.flatMap(([path, source]) =>
				read(source)
					.filter((name) => name.startsWith('--_') && !setters.includes(`'${name}'`) && !setters.includes(`"${name}"`))
					.map((name) => `${path}: ${name}`),
			);
		expect(unset).toEqual([]);
	});
});
