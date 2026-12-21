import { fill, text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useAppDispatch, useAppSelector } from '@/store';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { rerun } from '@/store/troubleshoot/troubleshoot.actions';
import { selectReport } from '@/store/troubleshoot/troubleshoot.selectors';
import { STEP, TROUBLESHOOT_FLOW_ID } from '@/store/troubleshoot/types';
import { SummaryStepWrapper } from './SummaryStep.styled';

/** The last step of the troubleshoot journey: one line for each result the run holds, and a line that says "not checked" for each it does not. */
export function SummaryStep() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const { isActive, next } = useFlowStep(TROUBLESHOOT_FLOW_ID, STEP.summary);
	const report = useAppSelector(selectReport);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<SummaryStepWrapper data-testid="summary-step">
			{report.symptom === null && <Message data-testid="summary-step-symptom">{text.troubleshoot.summary.symptomNotChecked}</Message>}
			{report.symptom !== null && (
				<Message data-testid="summary-step-symptom">
					{fill(text.troubleshoot.summary.symptom, { symptom: text.troubleshoot.triage.symptoms[report.symptom] })}
				</Message>
			)}
			{report.drainsFast === null && <Message data-testid="summary-step-battery">{text.troubleshoot.summary.batteryNotChecked}</Message>}
			{report.drainsFast === true && <Message data-testid="summary-step-battery">{text.troubleshoot.summary.batteryFast}</Message>}
			{report.drainsFast === false && <Message data-testid="summary-step-battery">{text.troubleshoot.summary.batteryNormal}</Message>}
			{report.online === null && <Message data-testid="summary-step-connectivity">{text.troubleshoot.summary.connectivityNotChecked}</Message>}
			{report.online === true && <Message data-testid="summary-step-connectivity">{text.troubleshoot.summary.connectivityOnline}</Message>}
			{report.online === false && <Message data-testid="summary-step-connectivity">{text.troubleshoot.summary.connectivityOffline}</Message>}
			{report.freedGB === null && <Message data-testid="summary-step-storage">{text.troubleshoot.summary.storageNotChecked}</Message>}
			{report.freedGB !== null && (
				<Message data-testid="summary-step-storage">{fill(text.troubleshoot.summary.storageFreed, { gb: report.freedGB })}</Message>
			)}
			{report.updated && <Message data-testid="summary-step-update">{text.troubleshoot.summary.updateInstalled}</Message>}
			{!report.updated && <Message data-testid="summary-step-update">{text.troubleshoot.summary.updateNotInstalled}</Message>}
			<Button type="button" data-testid="summary-step-rerun" onClick={() => dispatch(rerun({}))}>
				{text.troubleshoot.summary.rerun}
			</Button>
			<Button type="button" data-testid="summary-step-done" onClick={() => next()}>
				{text.troubleshoot.summary.done}
			</Button>
		</SummaryStepWrapper>
	);
}
