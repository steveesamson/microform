#!/usr/bin/env node
// Starts the docs for a new version: src/doc-versions/v<version>/, copied from the newest
// version, which stays as it is, then its docs.md written from README.md. Older docs are never
// edited; the site's version select lists every folder.
//
//   node scripts/docs-version.mjs 2.3.1                    # start the docs for 2.3.1
//   node scripts/docs-version.mjs 2.4.0 --released 2.3.0   # at release (prepare-release.yml)
//
// With --released, an unreleased folder started under another number is renamed instead.
import { cpSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import {
	DOC_VERSIONS_PATH,
	docsPagePath,
	listDocVersions,
	planDocsVersion
} from './lib/doc-versions.mjs';
import { README_PATH, renderDocsPage } from './lib/docs-page.mjs';

const { positionals, values } = parseArgs({
	allowPositionals: true,
	options: { released: { type: 'string' } }
});
const version = positionals[0]?.replace(/^v/, '');
if (!version) {
	console.error('Usage: node scripts/docs-version.mjs <x.y.z> [--released <x.y.z>]');
	process.exit(1);
}

try {
	const plan = planDocsVersion(listDocVersions(), version, values.released?.replace(/^v/, ''));
	const to = join(DOC_VERSIONS_PATH, `v${version}`);
	if (plan.action === 'none') {
		console.log(`Docs for v${version} already exist.`);
	} else if (plan.action === 'rename') {
		renameSync(join(DOC_VERSIONS_PATH, `v${plan.from}`), to);
		console.log(`Renamed the unreleased docs v${plan.from} to v${version}.`);
	} else {
		cpSync(join(DOC_VERSIONS_PATH, `v${plan.from}`), to, { recursive: true });
		console.log(`Started the docs for v${version} from v${plan.from}.`);
	}
	// The new folder is the coming release's: its page always follows README.md.
	if (plan.action !== 'none' || values.released) {
		const path = docsPagePath(version);
		writeFileSync(path, await renderDocsPage(path));
		console.log(`Wrote ${path} from ${README_PATH}.`);
	}
} catch (error) {
	console.error(/** @type {Error} */ (error).message);
	process.exit(1);
}
