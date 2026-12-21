import { BatteryStep } from '@/components/BatteryStep';
import { ConnectivityStep } from '@/components/ConnectivityStep';
import { FlowHost } from '@/components/FlowHost';
import { ProgressHeader } from '@/components/ProgressHeader';
import { StorageStep } from '@/components/StorageStep';
import { SummaryStep } from '@/components/SummaryStep';
import { TriageStep } from '@/components/TriageStep';
import { UpdateStep } from '@/components/UpdateStep';
import { TROUBLESHOOT_FLOW_ID } from '@/store/troubleshoot/types';
import { TroubleshootWrapper } from './Troubleshoot.styled';

/** The troubleshoot journey: the header and the step the run is on. */
export function Troubleshoot() {
	// ═══ RETURN ═══
	return (
		<TroubleshootWrapper data-testid="troubleshoot">
			<ProgressHeader flowId={TROUBLESHOOT_FLOW_ID} />
			<FlowHost flowId={TROUBLESHOOT_FLOW_ID}>
				<TriageStep />
				<BatteryStep />
				<ConnectivityStep />
				<StorageStep />
				<UpdateStep />
				<SummaryStep />
			</FlowHost>
		</TroubleshootWrapper>
	);
}
