// Builds a docs page (src/doc-versions/v<x.y.z>/docs.md) from README.md,
// so the two never drift apart. README.md is the only file to edit.
import { readFile } from 'node:fs/promises';
import * as prettier from 'prettier';

export const README_PATH = 'README.md';

const HEAD = `<svelte:head>

<title>Microform Home</title>
<meta property="og:type" content="microform home" />
<meta property="og:title" content="Microform home" />
</svelte:head>

`;

const NOTICE = '<!-- Generated from README.md by `pnpm docs:sync`. Edit README.md instead. -->\n\n';

// Links that only make sense on GitHub: the docs site is where they point.
const SITE_LINK =
	/^\[(?:Docs|Demo|Demo and Docs)\]\(https:\/\/steveesamson\.github\.io\/microform[^)]*\)\n/gm;

// The docs site gives headings no ids, so in-page links would go nowhere.
const ANCHOR_LINK = /\[([^\]]+)\]\(#[^)]*\)/g;

/**
 * The docs page content for a README.
 * @param {string} readme
 * @returns {string}
 */
export const toDocsPage = (readme) => {
	const body = readme
		.replace(SITE_LINK, '')
		.replace(/\n{3,}/g, '\n\n')
		.replace(ANCHOR_LINK, '$1');
	return HEAD + NOTICE + body;
};

/**
 * The docs page for the current README.md, formatted with the repo's Prettier config as it
 * would be at `path`.
 * @param {string} path
 */
export const renderDocsPage = async (path) => {
	const readme = await readFile(README_PATH, 'utf8');
	const options = (await prettier.resolveConfig(path)) ?? {};
	return prettier.format(toDocsPage(readme), { ...options, filepath: path });
};
