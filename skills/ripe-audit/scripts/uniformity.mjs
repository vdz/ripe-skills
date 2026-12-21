#!/usr/bin/env node
// Reports how uniform a Ripe project is: elements of one kind that do not have the shape of the others.
//
//   node uniformity.mjs [projectDir]      projectDir: the folder that holds `src` (default: .)
//
// Uniformity is a by-product of a simple architecture. This report is an observation for the audit.
// It is not a gate: the exit code is always 0.
//
//   store        each folder of src/store is a branch. Its shape is the set of its files:
//                actions, reducer, selectors, listener, address, types, api.
//                Kinds: engine (shipped by a skill), journey (its listener commits the moves of a flow), plain.
//   components   each folder of src/components. Its shape: component, styled, index, and other files.
//   nuanced      the nuanced constructs that the builder wrote, with and without a mark.
//
// An outlier is an element that does not have the shape of the majority of its kind.
// A kind in which no shape has the majority has no outlier.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan } from './nuance-marks.mjs';

const skillsRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const project = process.argv[2] ?? '.';
const src = join(project, 'src');
if (!existsSync(src)) {
	console.error(`uniformity: no folder at ${src}`);
	process.exit(0);
}

const folders = (dir) => (existsSync(dir) ? readdirSync(dir).filter((name) => name !== '__tests__' && statSync(join(dir, name)).isDirectory()) : []);
const filesOf = (dir) => readdirSync(dir).filter((name) => statSync(join(dir, name)).isFile());

/** The store folders that a skill ships: a builder copies them, so they are their own kind. */
function shippedBranches() {
	const names = new Set();
	for (const skill of readdirSync(skillsRoot)) {
		const store = join(skillsRoot, skill, 'files', 'store');
		if (existsSync(store)) folders(store).forEach((name) => names.add(name));
	}
	return names;
}

const STORE_ROLES = [
	['actions', /\.actions\.ts$/],
	['reducer', /\.reducer\.ts$/],
	['selectors', /\.selectors\.ts$/],
	['address', /\.address\.listener\.ts$/],
	['listener', /^[^.]+\.listener\.ts$/],
	['types', /^types\.ts$/],
];

function branchShape(dir) {
	const files = filesOf(dir);
	const roles = STORE_ROLES.filter(([, pattern]) => files.some((file) => pattern.test(file))).map(([role]) => role);
	if (existsSync(join(dir, 'api'))) roles.push('api');
	return roles.join(' + ') || 'no store file';
}

function componentShape(dir, name) {
	const files = filesOf(dir);
	const parts = [];
	if (files.includes(`${name}.tsx`)) parts.push('component');
	if (files.includes(`${name}.styled.tsx`)) parts.push('styled');
	if (files.includes('index.ts')) parts.push('index');
	const known = [`${name}.tsx`, `${name}.styled.tsx`, 'index.ts', 'types.ts'];
	if (files.some((file) => !known.includes(file))) parts.push('other files');
	return parts.join(' + ') || 'no component file';
}

/** The elements that do not have the shape of the majority, grouped by shape. No majority shape: no outlier. */
function outliers(elements) {
	const byShape = new Map();
	for (const { name, shape } of elements) byShape.set(shape, [...(byShape.get(shape) ?? []), name]);
	const majority = [...byShape].find(([, names]) => names.length > elements.length / 2);
	if (majority === undefined) return [];
	return [...byShape].filter(([shape]) => shape !== majority[0]).map(([shape, names]) => ({ shape, names }));
}

const pad = (label) => label.padEnd(13);
const line = (label, text) => console.log(`${pad(label)}${text}`);
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// store
const shipped = shippedBranches();
const storeDir = join(src, 'store');
const branches = folders(storeDir).map((name) => {
	const dir = join(storeDir, name);
	const hasFlow = filesOf(dir).some((file) => /\.listener\.ts$/.test(file) && /\bflowSetCurrent\b/.test(readFileSync(join(dir, file), 'utf8')));
	return { name, shape: branchShape(dir), kind: shipped.has(name) ? 'engine' : hasFlow ? 'journey' : 'plain' };
});
const kinds = ['plain', 'journey', 'engine'].filter((kind) => branches.some((branch) => branch.kind === kind));
const storeOutliers = kinds.filter((kind) => kind !== 'engine').flatMap((kind) => outliers(branches.filter((branch) => branch.kind === kind)).map((outlier) => ({ ...outlier, kind })));
const count = (groups) => groups.reduce((sum, group) => sum + group.names.length, 0);
line('store', `${branches.length} ${branches.length === 1 ? 'branch' : 'branches'} · ${plural(kinds.length, 'kind')} · ${plural(count(storeOutliers), 'outlier')}`);
line('', kinds.map((kind) => `${kind} ${branches.filter((branch) => branch.kind === kind).length}`).join(' · '));
storeOutliers.forEach(({ names, shape, kind }) => line('', `outlier  ${kind}, ${shape}: ${names.join(', ')}`));

// components
const componentsDir = join(src, 'components');
const components = folders(componentsDir).map((name) => ({ name, shape: componentShape(join(componentsDir, name), name) }));
const componentOutliers = outliers(components);
line('components', `${plural(components.length, 'folder')} · ${plural(new Set(components.map((component) => component.shape)).size, 'shape')} · ${plural(count(componentOutliers), 'outlier')}`);
componentOutliers.forEach(({ names, shape }) => line('', `outlier  ${shape}: ${names.join(', ')}`));

// nuanced
const { found } = scan(src);
const marked = found.filter((hit) => hit.marked).length;
const byKind = new Map();
for (const { kind } of found) byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
line('nuanced', `${found.length} written by the builder · ${marked} marked`);
if (found.length > 0) line('', [...byKind].map(([kind, count]) => `${kind} ${count}`).join(' · '));

console.log('reported in the audit · not a gate');
