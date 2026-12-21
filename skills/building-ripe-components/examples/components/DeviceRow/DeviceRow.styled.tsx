import { Link } from 'react-router-dom';
import styled from 'styled-components';

export const DeviceRowWrapper = styled.li`
	display: flex;
`;

export const DeviceRowLink = styled(Link)`
	display: flex;
	flex: 1;
	align-items: center;
	gap: var(--space-8);
	padding: var(--space-8);
	font-size: var(--text-16);
	color: var(--color-ink);
	text-decoration: none;
`;

export const DeviceRowName = styled.span`
	flex: 1;
`;

export const DeviceRowModel = styled.span`
	color: var(--color-ink-muted);
`;

/** The dot shows how long ago the server saw the device: it fades out over the time that counts as online.
 *  `--_seen` is a number from 0 to 1, which the row sets from `selectSeenOpacity`. */
export const DeviceRowDot = styled.span`
	width: var(--space-8);
	height: var(--space-8);
	border-radius: 50%;
	background: var(--color-ink-muted);
	opacity: var(--_seen);

	&[data-online='true'] {
		background: var(--color-accent);
	}
`;
