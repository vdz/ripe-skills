// Proves the scaffold of ripe-init: the files that a new project gets, with no file of the proof app.
//
//   node scripts/scaffold.mjs
//
// It makes a project in a temporary folder from the same sources that ripe-init copies
// (ripe-init/SKILL.md gives the list), then runs the type check, the lint, the tests and the nuance check.
// The packages are those of the proof app, so the two lists of versions must be the same.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const proofRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const skills = join(proofRoot, '..', 'skills');
const SOURCES = [
	[join(skills, 'ripe-init', 'files-root'), ''],
	[join(skills, 'ripe-init', 'files'), 'src'],
	[join(skills, 'building-ripe-store', 'files'), 'src'],
	[join(skills, 'building-ripe-components', 'files'), 'src'],
	[join(skills, 'building-ripe-tests', 'files'), 'src'],
];
const STEPS = [
	['typecheck', 'npx tsc --noEmit'],
	['lint', 'npx eslint .'],
	['test', 'npx vitest run'],
	['nuance', 'node scripts/nuance-marks.mjs src'],
];

function walk(dir) {
	return readdirSync(dir).filter((name) => name !== 'node_modules').flatMap((name) => {
		const full = join(dir, name);
		return statSync(full).isDirectory() ? walk(full) : [full];
	});
}

function versions(path) {
	const { dependencies, devDependencies } = JSON.parse(readFileSync(path, 'utf8'));
	return JSON.stringify(Object.entries({ ...dependencies, ...devDependencies }).sort());
}

const dir = mkdtempSync(join(tmpdir(), 'ripe-scaffold-'));
for (const [from, to] of SOURCES) cpSync(from, join(dir, to), { recursive: true });
renameSync(join(dir, 'gitignore'), join(dir, '.gitignore'));
mkdirSync(join(dir, 'scripts'), { recursive: true });
cpSync(join(skills, 'ripe-audit', 'scripts', 'nuance-marks.mjs'), join(dir, 'scripts', 'nuance-marks.mjs'));
for (const file of walk(dir)) {
	const text = readFileSync(file, 'utf8');
	if (text.includes('PROJECT_NAME')) writeFileSync(file, text.replaceAll('PROJECT_NAME', 'ripe-scaffold'));
}

let failed = null;
let output = '';
if (versions(join(dir, 'package.json')) !== versions(join(proofRoot, 'package.json'))) {
	failed = 'versions';
	output = 'The package.json of ripe-init and the package.json of the proof app do not have the same packages and versions.';
} else {
	symlinkSync(join(proofRoot, 'node_modules'), join(dir, 'node_modules'), 'dir');
	for (const [step, command] of STEPS) {
		try {
			execSync(command, { cwd: dir, stdio: 'pipe', encoding: 'utf8' });
		} catch (error) {
			failed = step;
			output = `${error.stdout ?? ''}${error.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n');
			break;
		}
	}
}
const files = walk(dir).length;
rmSync(dir, { recursive: true, force: true });

if (failed === null) {
	console.log(`PASS  scaffold  (${files} files: typecheck, lint, test, nuance)`);
} else {
	console.log(`FAIL  scaffold  at ${failed}`);
	console.log(output);
	process.exit(1);
}
