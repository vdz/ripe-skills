import { CameraPermissionStep } from '@/components/CameraPermissionStep';
import { CaptureConfirmStep } from '@/components/CaptureConfirmStep';
import { CaptureIntroStep } from '@/components/CaptureIntroStep';
import { CaptureResult } from '@/components/CaptureResult';
import { FlowHost } from '@/components/FlowHost';
import { PhotoStep } from '@/components/PhotoStep';
import { ProgressHeader } from '@/components/ProgressHeader';
import { CAPTURE_FLOW_ID } from '@/store/capture/types';
import { CaptureWrapper } from './Capture.styled';

/** The capture journey: the header, the step the run is on, and the result once the run is done. */
export function Capture() {
	// ═══ RETURN ═══
	return (
		<CaptureWrapper data-testid="capture">
			<ProgressHeader flowId={CAPTURE_FLOW_ID} />
			<FlowHost flowId={CAPTURE_FLOW_ID}>
				<CaptureIntroStep />
				<CameraPermissionStep />
				<PhotoStep />
				<CaptureConfirmStep />
			</FlowHost>
			<CaptureResult />
		</CaptureWrapper>
	);
}
