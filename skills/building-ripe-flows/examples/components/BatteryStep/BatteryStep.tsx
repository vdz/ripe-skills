import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { useAppSelector } from '@/store';
import { selectBatteryScreen } from '@/store/troubleshoot/troubleshoot.selectors';
import { STEP, TROUBLESHOOT_FLOW_ID } from '@/store/troubleshoot/types';
import { BatteryStepWrapper } from './BatteryStep.styled';

/** The battery step. The answer it stores picks the screen: the question, or the advice, or the all-clear. */
export function BatteryStep() {
	// ═══ SETUP ═══
	const { isActive, setData, next } = useFlowStep(TROUBLESHOOT_FLOW_ID, STEP.battery);
	const screen = useAppSelector(selectBatteryScreen);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<BatteryStepWrapper data-testid="battery-step" data-screen={screen}>
			{screen === 'question' && <Message data-testid="battery-step-question">{text.troubleshoot.battery.question}</Message>}
			{screen === 'question' && (
				<Button type="button" data-testid="battery-step-yes" onClick={() => setData({ drainsFast: true })}>
					{text.troubleshoot.battery.yes}
				</Button>
			)}
			{screen === 'question' && (
				<Button type="button" data-testid="battery-step-no" onClick={() => setData({ drainsFast: false })}>
					{text.troubleshoot.battery.no}
				</Button>
			)}
			{screen === 'advice' && <Message data-testid="battery-step-advice">{text.troubleshoot.battery.advice}</Message>}
			{screen === 'healthy' && <Message data-testid="battery-step-healthy">{text.troubleshoot.battery.healthy}</Message>}
			{screen !== 'question' && (
				<Button type="button" data-testid="battery-step-continue" onClick={() => next()}>
					{text.troubleshoot.battery.continue}
				</Button>
			)}
		</BatteryStepWrapper>
	);
}
