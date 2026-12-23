import { mdsvex, escapeSvelte } from 'mdsvex';
import adapter from '@sveltejs/adapter-static';
import shiki from 'shiki';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('mdsvex').MdsvexOptions} */
const mdsvexOptions = {
	extensions: ['.md'],
	highlight: {
		highlighter: async (code, lang) => {
			const highlighter = await shiki.getHighlighter({ theme: 'poimandres' });
			// const highlighter = await shiki.getHighlighter({ theme: 'one-dark-pro' })
			const html = escapeSvelte(highlighter.codeToHtml(code, { lang: lang ?? 'text' }));
			return `{@html \`${html}\` }`;
		}
	}
};
/**
 * SvelteKit's config. SvelteKit 3 no longer reads svelte.config.js: vite.config.ts passes this to
 * `sveltekit(...)`, and eslint.config.js reads it too.
 * @type {import('@sveltejs/kit/vite').Config}
 */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: [vitePreprocess(), mdsvex(mdsvexOptions)],
	extensions: ['.svelte', '.md'],

	adapter: adapter({
		// default options are shown
		pages: 'docs',
		assets: 'docs',
		precompress: false
	}),
	paths: {
		// change below to your repo name
		base: process.argv.includes('dev')
			? ''
			: /** @type {'' | `/${string}` | undefined} */ (process.env.BASE_PATH)
	}
};

export default config;
