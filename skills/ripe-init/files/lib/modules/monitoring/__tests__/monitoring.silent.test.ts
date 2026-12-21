import { describe, expect, it, vi } from 'vitest';
import { reportError, reportFailure, reportUnexpected } from '..';

vi.mock('@/config', () => ({ isDevBuild: false }));

describe('reports outside development', () => {
	it('prints nothing', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		reportError('products/fetchProducts', new Error('timeout'));
		reportFailure('products/fetchProducts', 'timeout');
		reportUnexpected('flows/checkout', 'step with no screen');

		expect(warn).not.toHaveBeenCalled();
	});
});
