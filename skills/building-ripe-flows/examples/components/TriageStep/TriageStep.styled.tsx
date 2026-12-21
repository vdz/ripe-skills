import styled from 'styled-components';
import { Button } from '@/components/Button';

export const TriageStepWrapper = styled.section`
	display: flex;
	flex-direction: column;
	gap: var(--space-16);
	padding: var(--space-16);
`;

// The button with one more state: the symptom of the last run.
export const TriageStepButton = styled(Button)`
	&[data-last='true'] {
		color: var(--color-accent);
	}
`;
