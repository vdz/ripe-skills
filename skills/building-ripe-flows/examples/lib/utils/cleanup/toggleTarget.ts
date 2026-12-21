/** The targets with `target` removed when it is in, or added at the end when it is not. The input stays as it was. */
export function toggleTarget(targets: string[], target: string): string[] {
	return targets.includes(target) ? targets.filter((entry) => entry !== target) : [...targets, target];
}
