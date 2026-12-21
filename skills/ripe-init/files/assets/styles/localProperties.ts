import type { CSSProperties } from 'react';

/** Inline style carrying the component's own `--_name` properties. */
export type LocalProperties = CSSProperties & {
	[name: `--_${string}`]: string;
};
