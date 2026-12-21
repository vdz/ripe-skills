// Proves the shipped files and the examples on the older supported versions of React and React Router.
//
//   node scripts/compat.mjs                 runs each combination below
//   node scripts/compat.mjs 18 6            runs one combination: React 18, React Router 6
//
// For each combination: copies the proof app to a temporary folder, changes the versions in
// package.json, installs, then runs the type check, the lint and the tests. The proof app itself
// stays on the newest versions and is not changed. Exit code 1 when a combination fails.
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const proofRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

const REACT = {
	18: { react: '^18.3.1', 'react-dom': '^18.3.1', '@types/react': '^18.3.12', '@types/react-dom': '^18.3.1' },
	19: null, // the versions of the proof app
};
const ROUTER = {
	6: { 'react-router-dom': '^6.30.0' },
	7: null, // the version of the proof app
};
const COMBINATIONS = [
	[18, 6],
	[18, 7],
	[19, 6],
];
const STEPS = [
	['install', 'npm install --no-audit --no-fund --loglevel=error'],
	['typecheck', 'npx tsc --noEmit'],
	['lint', 'npx eslint .'],
	['test', 'npx vitest run'],
];
const SKIPPED = ['node_modules', 'dist', 'coverage'];

function setVersions(dir, versions) {
	const path = join(dir, 'package.json');
	const manifest = JSON.parse(readFileSync(path, 'utf8'));
	for (const [name, version] of Object.entries(versions)) {
		const group = name in manifest.dependencies ? manifest.dependencies : manifest.devDependencies;
		group[name] = version;
	}
	writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
}

function installed(dir, name) {
	return JSON.parse(readFileSync(join(dir, 'node_modules', name, 'package.json'), 'utf8')).version;
}

function run([react, router]) {
	const dir = mkdtempSync(join(tmpdir(), `ripe-proof-react${react}-router${router}-`));
	cpSync(proofRoot, dir, {
		recursive: true,
		filter: (source) => !SKIPPED.includes(relative(proofRoot, source).split(sep)[0]),
	});
	rmSync(join(dir, 'package-lock.json'), { force: true });
	setVersions(dir, { ...REACT[react], ...ROUTER[router] });
	const result = { react, router, failed: null, output: '' };
	for (const [step, command] of STEPS) {
		try {
			execSync(command, { cwd: dir, stdio: 'pipe', encoding: 'utf8' });
		} catch (error) {
			result.failed = step;
			result.output = `${error.stdout ?? ''}${error.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n');
			break;
		}
	}
	if (result.failed !== 'install') {
		result.versions = `react ${installed(dir, 'react')} · react-router-dom ${installed(dir, 'react-router-dom')}`;
	}
	rmSync(dir, { recursive: true, force: true });
	return result;
}

execSync('node scripts/sync-shipped.mjs', { cwd: proofRoot, stdio: 'inherit' });

const [react, router] = process.argv.slice(2).map(Number);
const combinations = react ? [[react, router]] : COMBINATIONS;
let failures = 0;
for (const combination of combinations) {
	if (!(combination[0] in REACT) || !(combination[1] in ROUTER)) {
		console.error(`compat: no versions for React ${combination[0]}, React Router ${combination[1]}`);
		process.exit(2);
	}
	const result = run(combination);
	const label = `React ${result.react} · React Router ${result.router}`;
	if (result.failed === null) {
		console.log(`PASS  ${label}  (${result.versions})`);
	} else {
		failures += 1;
		console.log(`FAIL  ${label}  at ${result.failed}${result.versions ? `  (${result.versions})` : ''}`);
		console.log(result.output);
	}
}
process.exit(failures > 0 ? 1 : 0);
