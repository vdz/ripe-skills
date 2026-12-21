import { createGlobalStyle } from 'styled-components';
import '@/assets/styles/tokens.css';

export const GlobalStyle = createGlobalStyle`
	@layer reset {
		*, *::before, *::after { box-sizing: border-box; }
		* { margin: 0; }
		html, body, #root { height: 100%; }
		img, picture, video, canvas, svg { display: block; max-width: 100%; }
		input, button, textarea, select { font: inherit; }
		p, h1, h2, h3 { overflow-wrap: break-word; }
		h1, h2, h3 { text-wrap: balance; }
		#root { isolation: isolate; }
	}

	@layer base {
		body { font-family: var(--font-body); }
	}
`;
