import { en } from './en';

/** The shape every language resource has: the English one is the reference. */
export type Locale = typeof en;

/** The copy in force. */
export const text: Locale = en;

/** Fill a `{{name}}` template: `fill(text.cart.count, { count: 3 })`. A placeholder
 *  with no value stays as written, so a missing value shows on screen. */
export function fill(template: string, values: Record<string, string | number>): string {
	return template.replace(/\{\{(\w+)\}\}/g, (placeholder, name: string) =>
		name in values ? String(values[name]) : placeholder,
	);
}
