import { describe, expect, it, vi } from 'vitest';
import { reportError } from '..';

vi.mock('@/config', () => ({ isDevBuild: false }));

describe('reports outside development', () => {
	it('prints nothing', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		reportError('products/fetchProducts', new Error('timeout'));

		expect(warn).not.toHaveBeenCalled();
	});
});
