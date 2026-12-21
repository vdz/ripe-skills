import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useAppDispatch, useAppSelector } from '@/store';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { rerun } from '@/store/troubleshoot/troubleshoot.actions';
import { selectConnectivityChecked, selectConnectivityScreen } from '@/store/troubleshoot/troubleshoot.selectors';
import { STEP, TROUBLESHOOT_FLOW_ID } from '@/store/troubleshoot/types';
import { ConnectivityStepWrapper } from './ConnectivityStep.styled';

/** The connectivity step. Its entry listener runs the check; this component shows where the check stands. */
export function ConnectivityStep() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const { isActive, next } = useFlowStep(TROUBLESHOOT_FLOW_ID, STEP.connectivity);
	const screen = useAppSelector(selectConnectivityScreen);
	const checked = useAppSelector(selectConnectivityChecked);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<ConnectivityStepWrapper data-testid="connectivity-step" data-screen={screen}>
			{screen === 'checking' && <Message data-testid="connectivity-step-checking">{text.troubleshoot.connectivity.checking}</Message>}
			{screen === 'online' && <Message data-testid="connectivity-step-online">{text.troubleshoot.connectivity.online}</Message>}
			{screen === 'offline' && <Message data-testid="connectivity-step-offline">{text.troubleshoot.connectivity.offline}</Message>}
			{checked && (
				<Button type="button" data-testid="connectivity-step-continue" onClick={() => next()}>
					{text.troubleshoot.connectivity.continue}
				</Button>
			)}
			{screen === 'failed' && <Message data-testid="connectivity-step-failed">{text.troubleshoot.connectivity.failed}</Message>}
			{screen === 'failed' && (
				<Button type="button" data-testid="connectivity-step-retry" onClick={() => dispatch(rerun({ step: STEP.connectivity }))}>
					{text.troubleshoot.connectivity.retry}
				</Button>
			)}
		</ConnectivityStepWrapper>
	);
}
