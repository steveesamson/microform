// The docs folders: src/doc-versions/v<x.y.z>/docs.md, one per release.
import { existsSync, readdirSync } from 'node:fs';
import { parse } from './semver.mjs';

export const DOC_VERSIONS_PATH = 'src/doc-versions';

/** @param {string} version without the `v` */
export const docsPagePath = (version) => `${DOC_VERSIONS_PATH}/v${version}/docs.md`;

/**
 * @param {string} a
 * @param {string} b
 */
const compare = (a, b) => {
	const [x, y] = [parse(a), parse(b)];
	for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
	return 0;
};

/**
 * The versions that have a docs folder, without the `v`.
 * @param {string} [root]
 */
export const listDocVersions = (root = DOC_VERSIONS_PATH) =>
	existsSync(root)
		? readdirSync(root, { withFileTypes: true })
				.filter((entry) => entry.isDirectory() && /^v\d+\.\d+\.\d+$/.test(entry.name))
				.map((entry) => entry.name.slice(1))
		: [];

/**
 * What to do so that `version` has a docs folder.
 *
 * - Its folder exists: nothing.
 * - With `released` (the last released version): one folder newer than it is a draft for the
 *   coming release, started under another number (e.g. v2.3.1 when the release is v2.4.0).
 *   Rename that one. Two or more drafts are an error: a person picks one.
 * - Otherwise copy the newest folder, so the old one is kept as it is.
 *
 * @param {string[]} existing versions that have a folder, without the `v`
 * @param {string} version the version that needs one
 * @param {string} [released]
 * @returns {{ action: 'none' } | { action: 'copy' | 'rename', from: string }}
 */
export const planDocsVersion = (existing, version, released) => {
	parse(version);
	if (existing.includes(version)) return { action: 'none' };
	if (existing.length === 0) throw new Error('No docs version to start from.');
	const sorted = [...existing].sort(compare);
	if (released) {
		const drafts = sorted.filter((v) => compare(v, released) > 0);
		if (drafts.length > 1) {
			throw new Error(
				`Several unreleased docs versions (${drafts.join(', ')}); keep one for v${version}.`
			);
		}
		if (drafts.length === 1) return { action: 'rename', from: drafts[0] };
	}
	const from = sorted[sorted.length - 1];
	if (compare(from, version) > 0) {
		throw new Error(`v${version} is older than the newest docs version, v${from}.`);
	}
	return { action: 'copy', from };
};

/**
 * The docs version that `pnpm docs:sync` writes from README.md: the newest folder, if it is
 * newer than `current` (package.json's version, the last release). The folder of a released
 * version is never rewritten, so with no newer folder there is none.
 *
 * @param {string[]} existing versions that have a folder, without the `v`
 * @param {string} current package.json's version
 * @returns {string | undefined}
 */
export const draftDocsVersion = (existing, current) => {
	const newest = [...existing].sort(compare).pop();
	return newest !== undefined && compare(newest, current) > 0 ? newest : undefined;
};
