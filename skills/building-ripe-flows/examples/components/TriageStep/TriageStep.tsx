import { text } from '@/assets/locales';
import { Message } from '@/components/Message';
import { useAppDispatch, useAppSelector } from '@/store';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { triageSubmitRequested } from '@/store/troubleshoot/troubleshoot.actions';
import { selectLastSymptom } from '@/store/troubleshoot/troubleshoot.selectors';
import { STEP, SYMPTOMS, TROUBLESHOOT_FLOW_ID } from '@/store/troubleshoot/types';
import { TriageStepButton, TriageStepWrapper } from './TriageStep.styled';

/** The first step of the troubleshoot journey: what the user says is wrong. The symptom of the last run is marked. */
export function TriageStep() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const { isActive } = useFlowStep(TROUBLESHOOT_FLOW_ID, STEP.triage);
	const lastSymptom = useAppSelector(selectLastSymptom);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<TriageStepWrapper data-testid="triage-step">
			<Message data-testid="triage-step-message">{text.troubleshoot.triage.message}</Message>
			{SYMPTOMS.map((symptom) => (
				<TriageStepButton
					key={symptom}
					type="button"
					data-testid={`triage-step-${symptom}`}
					data-last={symptom === lastSymptom}
					onClick={() => dispatch(triageSubmitRequested({ symptom }))}
				>
					{text.troubleshoot.triage.symptoms[symptom]}
				</TriageStepButton>
			))}
		</TriageStepWrapper>
	);
}
