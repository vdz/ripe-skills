import type { FlowInstance } from './types';

/** Declaration guard: a repeated step id fails at module load, in the first test. */
export function uniqueSteps(steps: string[]): string[] {
	const seen = new Set<string>();
	for (const step of steps) {
		if (seen.has(step)) throw new Error(`Flow step "${step}" is declared twice`);
		seen.add(step);
	}
	return steps;
}

export function stepIndex(flow: FlowInstance): number {
	return flow.currentStep ? flow.steps.indexOf(flow.currentStep) : -1;
}

export function nextStep(flow: FlowInstance): string | null {
	return flow.steps[stepIndex(flow) + 1] ?? null;
}

export function prevStep(flow: FlowInstance): string | null {
	const index = stepIndex(flow);
	return index > 0 ? flow.steps[index - 1] : null;
}
