import styled from 'styled-components';

export const DevicesPageWrapper = styled.section`
	display: flex;
	flex-direction: column;
	gap: var(--space-16);
	padding: var(--space-16);
`;

export const DevicesPageSearch = styled.input`
	padding: var(--space-8);
	font-size: var(--text-16);
	color: var(--color-ink);
`;

export const DevicesPageList = styled.ul`
	display: flex;
	flex-direction: column;
	gap: var(--space-8);
	margin: 0;
	padding: 0;
	list-style: none;
`;
