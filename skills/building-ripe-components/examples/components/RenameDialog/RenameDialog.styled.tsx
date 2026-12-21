import styled from 'styled-components';

export const RenameDialogWrapper = styled.dialog`
	display: flex;
	flex-direction: column;
	gap: var(--space-16);
	padding: var(--space-16);
	color: var(--color-ink);
	background: var(--color-background);
`;

export const RenameDialogInput = styled.input`
	padding: var(--space-8);
	font-size: var(--text-16);
	color: var(--color-ink);
`;

export const RenameDialogActions = styled.div`
	display: flex;
	gap: var(--space-8);
`;
