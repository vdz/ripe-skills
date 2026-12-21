import { describe, expect, it } from 'vitest';
import { afterCheck, batteryScreen, connectivityScreen, routeFromTriage } from '../decide';

// A decision is a pure function: one call for each case, and no store.
describe('the troubleshoot decisions', () => {
	const DECLARED = ['triage', 'battery', 'connectivity', 'storage', 'update', 'summary'];

	it.each([
		['battery', 'battery'],
		['connectivity', 'connectivity'],
		['storage', 'storage'],
		['unsure', 'battery'],
	] as const)('routeFromTriage: %s goes to %s', (symptom, step) => {
		expect(routeFromTriage(symptom)).toBe(step);
	});

	it.each([
		['unsure', 'battery', 'connectivity'],
		['unsure', 'connectivity', 'storage'],
		['unsure', 'storage', 'update'],
		['battery', 'battery', 'update'],
		['connectivity', 'connectivity', 'update'],
		[null, 'storage', 'update'],
	] as const)('afterCheck: symptom %s on %s goes to %s', (symptom, step, next) => {
		expect(afterCheck(symptom, step, DECLARED)).toBe(next);
	});

	it.each([
		[null, 'question'],
		[true, 'advice'],
		[false, 'healthy'],
	] as const)('batteryScreen: the answer %s shows %s', (answer, screen) => {
		expect(batteryScreen(answer)).toBe(screen);
	});

	it.each([
		[null, false, 'checking'],
		[true, false, 'online'],
		[false, false, 'offline'],
		[null, true, 'failed'],
	] as const)('connectivityScreen: the result %s with failed %s shows %s', (online, failed, screen) => {
		expect(connectivityScreen(online, failed)).toBe(screen);
	});
});
