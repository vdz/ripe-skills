import styled from 'styled-components';

/** The button of the app. A component sets `type`, `data-testid`, `disabled` and `onClick` on it.
 *  `data-selected` shows a chosen option. A component that needs one more state extends it with `styled(Button)`. */
export const Button = styled.button`
	padding: var(--space-8);
	font-size: var(--text-16);
	color: var(--color-ink);
	cursor: pointer;

	&[data-selected='true'] {
		color: var(--color-accent);
	}

	&:disabled {
		color: var(--color-ink-muted);
		cursor: default;
	}
`;
