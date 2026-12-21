#!/usr/bin/env node
// Finds each nuanced construct in the files a builder wrote, and says if it has a nuance mark.
//
//   node nuance-marks.mjs [srcDir]        srcDir: the `src` folder of the project (default: ./src)
//
// A nuanced construct: a hook that is not a store, router or flow hook; a timer; a cast; a lint or
// type suppression; a listener call (cancelActiveListeners, fork, take, condition, getOriginalState,
// delay, pause); a history move.
// A mark: a comment line `// NUANCED: <reason>` in the comment lines immediately before the construct.
//
// Not searched: tests, the locale files, the files that a skill ships in `files/`, `files-local-persistence/` and `files-handled-failures/` (a builder copies
// them with no change: the list SHIPPED) and the two files that `ripe-init` writes with a nuanced construct.
//
// The script reads no other file of the skills, so `ripe-init` copies it into `scripts/` of a project.
//
// Prints the constructs with no mark, then the marked ones. Exit code 1 when a construct has no mark.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const skillsRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const INIT_FILES = ['hooks/useLocationBridge.ts', 'store/types.ts'];
// The source files that the skills ship, by their path in `src`. In the package of the skills, a run of this script
// stops when the list and the folders are not the same.
const SHIPPED = [
	'components/Button/Button.styled.tsx',
	'components/Button/index.ts',
	'components/FlowHost/FlowHost.styled.tsx',
	'components/FlowHost/FlowHost.tsx',
	'components/FlowHost/index.ts',
	'components/FlowHost/types.ts',
	'components/Message/Message.styled.tsx',
	'components/Message/index.ts',
	'components/ProgressHeader/ProgressHeader.styled.tsx',
	'components/ProgressHeader/ProgressHeader.tsx',
	'components/ProgressHeader/index.ts',
	'components/ProgressHeader/types.ts',
	'hooks/useStartOnActivation.ts',
	'lib/modules/persistence/index.ts',
	'lib/modules/persistence/persistence.ts',
	'lib/modules/persistence/types.ts',
	'lib/modules/router/leftEntry.ts',
	'lib/utils/journeyHistory.ts',
	'lib/utils/journeyPath.ts',
	'lib/utils/restoreFlows.ts',
	'store/flows/flows.actions.ts',
	'store/flows/flows.helpers.ts',
	'store/flows/flows.hooks.ts',
	'store/flows/flows.listener.ts',
	'store/flows/flows.reducer.ts',
	'store/flows/flows.selectors.ts',
	'store/flows/types.ts',
	'store/journey/address.ts',
	'store/journey/gate.ts',
	'store/journey/guards.ts',
	'store/monitoring/monitoring.flows.listener.ts',
	'store/optimistic.ts',
	'store/snapshot/snapshot.actions.ts',
	'store/snapshot/types.ts',
	'store/waits.ts',
];
const ALLOWED_HOOKS = [
	// store
	'AppSelector', 'AppDispatch', 'Selector', 'Dispatch', 'Store',
	// flow
	'Flow', 'FlowStep',
	// shipped: the attach to a rendered element, and the bridge from the router to the store
	'StartOnActivation', 'LocationBridge',
	// router
	'Navigate', 'Params', 'Location', 'SearchParams', 'Match', 'Matches', 'Routes', 'Outlet', 'OutletContext', 'Href', 'ResolvedPath', 'NavigationType',
];

const KINDS = [
	{ kind: 'hook', pattern: new RegExp(`\\buse(?!(?:${ALLOWED_HOOKS.join('|')})\\b)[A-Z]\\w*\\(`) },
	{ kind: 'timer', pattern: /\b(setTimeout|setInterval|requestAnimationFrame|requestIdleCallback|queueMicrotask)\(/ },
	{ kind: 'cast', pattern: /\sas\s+(?!const\b)[A-Za-z_{[(]/ },
	{ kind: 'suppression', pattern: /eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck/, inComment: true },
	{ kind: 'listener call', pattern: /cancelActiveListeners|getOriginalState|(^|[^\w])(fork|take|condition|delay|pause)\(/ },
	{ kind: 'history move', pattern: /navigate\(\s*-|history\.(back|go|forward|pushState|replaceState)\(/ },
];

function walk(dir) {
	return readdirSync(dir).flatMap((name) => {
		const full = join(dir, name);
		return statSync(full).isDirectory() ? walk(full) : [full];
	});
}

/** The folders of a skill that hold shipped files: the files of each app, and the files of local persistence. */
const SHIPPED_DIRS = ['files', 'files-local-persistence', 'files-handled-failures'];
const isSource = (path) => /\.tsx?$/.test(path) && !/(^|\/)__tests__\/|\.test\.tsx?$/.test(path);

/** The differences between SHIPPED and the folders of the skills. A copy of this script in a project has no folders, so it has no differences. */
function staleList() {
	if (!existsSync(join(skillsRoot, 'ripe-audit', 'SKILL.md'))) return [];
	const paths = new Set();
	for (const skill of readdirSync(skillsRoot).filter((name) => name !== 'ripe-init')) {
		for (const dir of SHIPPED_DIRS) {
			const files = join(skillsRoot, skill, dir);
			if (!existsSync(files)) continue;
			for (const file of walk(files)) paths.add(relative(files, file).split(sep).join('/'));
		}
	}
	const shipped = [...paths].filter(isSource);
	return [
		...shipped.filter((path) => !SHIPPED.includes(path)).map((path) => `add ${path}`),
		...SHIPPED.filter((path) => !paths.has(path)).map((path) => `remove ${path}`),
	];
}

const isComment = (line) => /^\s*(\/\/|\/\*|\*)/.test(line);
const isAlias = (line) => /^\s*(import|export)\b/.test(line) || /^\s*\w+ as \w+,?\s*$/.test(line);
const withoutComment = (line) => line.replace(/(^|[^:])\/\/.*$/, '$1');

/** The comment lines immediately before `index` hold a nuance mark with a reason. */
function isMarked(lines, index) {
	for (let i = index - 1; i >= 0 && isComment(lines[i]); i -= 1) {
		if (/^\s*\/\/ NUANCED: \S/.test(lines[i])) return true;
	}
	return false;
}

export function scan(srcDir) {
	const found = [];
	let files = 0;
	for (const file of walk(srcDir)) {
		const path = relative(srcDir, file).split(sep).join('/');
		if (!isSource(path)) continue;
		if (path.startsWith('assets/') || SHIPPED.includes(path) || INIT_FILES.includes(path)) continue;
		files += 1;
		const lines = readFileSync(file, 'utf8').split('\n');
		lines.forEach((line, index) => {
			const code = isComment(line) ? '' : withoutComment(line);
			for (const { kind, pattern, inComment } of KINDS) {
				if (!pattern.test(inComment ? line : code)) continue;
				if (kind === 'cast' && isAlias(code)) continue;
				found.push({ path, line: index + 1, kind, text: line.trim(), marked: isMarked(lines, index) });
			}
		});
	}
	return { files, found };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const srcDir = process.argv[2] ?? 'src';
	if (!existsSync(srcDir)) {
		console.error(`nuance-marks: no folder at ${srcDir}`);
		process.exit(2);
	}
	const stale = staleList();
	if (stale.length > 0) {
		console.error(`nuance-marks: the list SHIPPED is old\n  ${stale.join('\n  ')}`);
		process.exit(2);
	}
	const { files, found } = scan(srcDir);
	const print = ({ path, line, kind, text }) => console.log(`  ${path}:${line}: ${kind}: ${text}`);
	const unmarked = found.filter((hit) => !hit.marked);
	const marked = found.filter((hit) => hit.marked);
	console.log(`NO MARK (${unmarked.length}): each one is a finding`);
	unmarked.forEach(print);
	console.log(`MARKED (${marked.length}): each one is a question for the owner`);
	marked.forEach(print);
	console.log(`${files} files searched`);
	process.exit(unmarked.length > 0 ? 1 : 0);
}
