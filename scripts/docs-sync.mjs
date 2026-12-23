// Writes the docs page of the coming release from README.md, formatted with the repo's
// Prettier config. That page is src/doc-versions/v<x.y.z>/docs.md for the newest version
// folder, if it is newer than package.json's version (the last release). A released version's
// docs are never rewritten: with no newer folder there is nothing to write, and README.md
// changes reach the site at the next release (scripts/docs-version.mjs).
//   node scripts/docs-sync.mjs          write the page
//   node scripts/docs-sync.mjs --check  exit 1 if it is out of date
import { readFile, writeFile } from 'node:fs/promises';
import pkg from '../package.json' with { type: 'json' };
import { docsPagePath, draftDocsVersion, listDocVersions } from './lib/doc-versions.mjs';
import { README_PATH, renderDocsPage } from './lib/docs-page.mjs';

const check = process.argv.includes('--check');

const draft = draftDocsVersion(listDocVersions(), pkg.version);
if (!draft) {
	console.log(
		`No docs newer than v${pkg.version}, the last release, whose docs stay as they are. ` +
			`To show ${README_PATH} changes on the site before the next release, start its docs: ` +
			`node scripts/docs-version.mjs <x.y.z>`
	);
	process.exit(0);
}

const path = docsPagePath(draft);
const page = await renderDocsPage(path);
const current = await readFile(path, 'utf8').catch(() => '');

if (check) {
	if (current !== page) {
		console.error(`${path} is out of date with ${README_PATH}. Run: pnpm docs:sync`);
		process.exit(1);
	}
	console.log(`${path} matches ${README_PATH}.`);
} else if (current !== page) {
	await writeFile(path, page);
	console.log(`Wrote ${path} from ${README_PATH}.`);
} else {
	console.log(`${path} is already up to date.`);
}
