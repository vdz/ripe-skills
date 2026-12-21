import { useAppSelector } from '@/store';
import { selectFlowStatus } from '@/store/flows/flows.selectors';
import { FlowHostWrapper } from './FlowHost.styled';
import type { FlowHostProps } from './types';

/** Shows the steps of one journey while a run is in progress. Before a start and after an end it shows no step. */
export function FlowHost({ flowId, children }: FlowHostProps) {
	// ═══ SETUP ═══
	const status = useAppSelector((state) => selectFlowStatus(state, flowId));

	// ═══ RETURN ═══
	return (
		<FlowHostWrapper data-testid="flow-host" data-status={status}>
			{status === 'active' && children}
		</FlowHostWrapper>
	);
}
