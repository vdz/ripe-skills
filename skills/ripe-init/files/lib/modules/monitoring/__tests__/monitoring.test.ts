import { afterEach, describe, expect, it, vi } from 'vitest';
import { reportError, reportFailure, reportUnexpected, setMonitoringContext } from '..';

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
			expect.objectContaining({ level: 'error', error: boom, details: { attempt: 2 } }),
		);
	});

	it('reports a thrown value that is not an Error as text', () => {
		reportError('session/boot', 'no session');

		expect(warn).toHaveBeenCalledWith('[monitoring] error at session/boot: no session', expect.objectContaining({ error: 'no session' }));
	});

	it('warns a failure with where, reason and details, grouped by where and reason', () => {
		reportFailure('products/fetchProducts', 'timeout', { attempt: 2 });

		expect(warn).toHaveBeenCalledWith(
			'[monitoring] failure at products/fetchProducts: timeout',
			expect.objectContaining({ level: 'error', group: ['products/fetchProducts', 'timeout'], details: { attempt: 2 } }),
		);
	});

	it('sends an unexpected state at warning level', () => {
		reportUnexpected('flows/checkout', 'step with no screen');

		expect(warn).toHaveBeenCalledWith('[monitoring] unexpected at flows/checkout: step with no screen', expect.objectContaining({ level: 'warning' }));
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
		warn.mockImplementation(() => {
			throw new Error('console gone');
		});

		expect(() => reportError('products/fetchProducts', new Error('timeout'))).not.toThrow();
		expect(() => reportFailure('products/fetchProducts', 'timeout')).not.toThrow();
		expect(() => reportUnexpected('flows/checkout', 'step with no screen')).not.toThrow();
		warn.mockImplementation(() => undefined);
	});
});
