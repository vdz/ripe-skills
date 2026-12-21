import styled from 'styled-components';

export const ProgressHeaderWrapper = styled.header`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-16);
	padding: var(--space-16);
`;

export const ProgressHeaderLabel = styled.p`
	margin: 0;
	font-size: var(--text-16);
	color: var(--color-ink-muted);
`;

export const ProgressHeaderActions = styled.div`
	display: flex;
	gap: var(--space-8);
`;
