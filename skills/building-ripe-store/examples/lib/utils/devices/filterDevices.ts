/** The ids of `items` whose device is of `model`, in the same order. A null model gives each id. */
export function filterDevices(items: string[], byId: Record<string, { model: string }>, model: string | null): string[] {
	return items.filter((id) => model === null || byId[id].model === model);
}
