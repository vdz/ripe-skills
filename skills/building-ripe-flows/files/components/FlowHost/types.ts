import type { ReactNode } from 'react';

export interface FlowHostProps {
	/** The declared flow this host shows. */
	flowId: string;
	/** The step components of the journey. Each one shows itself while its step is the current one. */
	children: ReactNode;
}
