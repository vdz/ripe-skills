import { afterEach, describe, expect, it, vi } from 'vitest';
import { reportError, setMonitoringContext } from '..';

const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

afterEach(() => {
	warn.mockClear();
});

describe('reports in development', () => {
	it('warns an error with where, the message, the caught exception and the details', () => {
		const boom = new Error('boom');
		reportError('products/fetchProducts', boom, { attempt: 2 });

		expect(warn).toHaveBeenCalledWith(
			'[monitoring] error at products/fetchProducts: boom',
			expect.objectContaining({ error: boom, details: { attempt: 2 } }),
		);
	});

	it('reports a thrown value that is not an Error as text', () => {
		reportError('session/boot', 'no session');

		expect(warn).toHaveBeenCalledWith('[monitoring] error at session/boot: no session', expect.objectContaining({ error: 'no session' }));
	});

	it('carries the monitoring context on later reports', () => {
		setMonitoringContext({ route: '/checkout' });
		setMonitoringContext({ flow: 'checkout', step: 'payment' });
		reportError('checkout/pay', new Error('declined'));

		expect(warn).toHaveBeenCalledWith(
			expect.any(String),
			expect.objectContaining({ context: { route: '/checkout', flow: 'checkout', step: 'payment' } }),
		);
	});

	it('never throws into its caller', () => {
		warn.mockImplementationOnce(() => {
			throw new Error('console gone');
		});

		expect(() => reportError('products/fetchProducts', new Error('timeout'))).not.toThrow();
	});
});
