import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useAppDispatch, useAppSelector } from '@/store';
import { cameraPermissionRecheckRequested } from '@/store/capture/capture.actions';
import { selectCameraGate } from '@/store/capture/capture.selectors';
import { CAPTURE_FLOW_ID, STEP } from '@/store/capture/types';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { CameraPermissionStepWrapper } from './CameraPermissionStep.styled';

/** The gate step. It shows where the gate stands; the entry listener of the step does the check. */
export function CameraPermissionStep() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const { isActive, next } = useFlowStep(CAPTURE_FLOW_ID, STEP.cameraPermission);
	const gate = useAppSelector(selectCameraGate);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<CameraPermissionStepWrapper data-testid="camera-permission-step" data-gate={gate}>
			{gate === 'checking' && (
				<Message data-testid="camera-permission-step-checking">{text.capture.cameraPermission.checking}</Message>
			)}
			{gate === 'blocked' && (
				<Message data-testid="camera-permission-step-blocked">{text.capture.cameraPermission.blocked}</Message>
			)}
			{gate === 'blocked' && (
				<Button type="button" data-testid="camera-permission-step-recheck" onClick={() => dispatch(cameraPermissionRecheckRequested())}>
					{text.capture.cameraPermission.recheck}
				</Button>
			)}
			{gate === 'satisfied' && (
				<Message data-testid="camera-permission-step-satisfied">{text.capture.cameraPermission.satisfied}</Message>
			)}
			{gate === 'satisfied' && (
				<Button type="button" data-testid="camera-permission-step-continue" onClick={() => next()}>
					{text.capture.cameraPermission.continue}
				</Button>
			)}
		</CameraPermissionStepWrapper>
	);
}
