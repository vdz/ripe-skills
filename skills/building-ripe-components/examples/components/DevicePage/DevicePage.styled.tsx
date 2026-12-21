import { Link } from 'react-router-dom';
import styled from 'styled-components';

export const DevicePageWrapper = styled.section`
	display: flex;
	flex-direction: column;
	gap: var(--space-16);
	padding: var(--space-16);
`;

export const DevicePageName = styled.h1`
	margin: 0;
	font-size: var(--text-16);
	color: var(--color-ink);
`;

export const DevicePageModel = styled.p`
	margin: 0;
	color: var(--color-ink-muted);
`;

export const DevicePageBack = styled(Link)`
	font-size: var(--text-16);
	color: var(--color-accent);
`;
