import { fill, text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { useFlow } from '@/store/flows/flows.hooks';
import { ProgressHeaderActions, ProgressHeaderLabel, ProgressHeaderWrapper } from './ProgressHeader.styled';
import type { ProgressHeaderProps } from './types';

/** The position of a run in progress, with Back and Cancel. It dispatches requests; the brain of the journey decides each move. */
export function ProgressHeader({ flowId }: ProgressHeaderProps) {
	// ═══ SETUP ═══
	const { status, stepNumber, total, isFirst, back, cancel } = useFlow(flowId);

	// ═══ RETURN ═══
	if (status !== 'active') return null;
	return (
		<ProgressHeaderWrapper data-testid="progress-header">
			<ProgressHeaderLabel data-testid="progress-header-label">{fill(text.progress.stepOf, { current: stepNumber, total })}</ProgressHeaderLabel>
			<ProgressHeaderActions data-testid="progress-header-actions">
				<Button type="button" data-testid="progress-header-back" disabled={isFirst} onClick={() => back()}>
					{text.progress.back}
				</Button>
				<Button type="button" data-testid="progress-header-cancel" onClick={() => cancel()}>
					{text.progress.cancel}
				</Button>
			</ProgressHeaderActions>
		</ProgressHeaderWrapper>
	);
}
