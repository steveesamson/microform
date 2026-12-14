import { afterEach, describe, expect, it, vi } from 'vitest';
import microform from './index.svelte.js';
import type { FormSubmitData, MicroFormReturn, PreviewableMedia } from './types.js';
import type { Params } from './internal.svelte.js';

// microform() sets up effects, so it has to run inside an effect root.
let cleanup: (() => void) | undefined;
const create = (data: Params = {}): MicroFormReturn => {
	let form!: MicroFormReturn;
	cleanup = $effect.root(() => {
		form = microform({ data });
	});
	return form;
};
afterEach(() => {
	cleanup?.();
	cleanup = undefined;
});

const file = (name: string, body = 'x', type = '') => new File([body], name, { type });

/** Submits as a valid form would, returning what the handler got. */
const submitValid = (form: MicroFormReturn) => {
	form.sanity.ok = true;
	const handler = vi.fn<(p: FormSubmitData) => void>();
	const event = new Event('submit', { cancelable: true });
	form.onsubmit(handler)(event);
	expect(event.defaultPrevented).toBe(true);
	expect(handler).toHaveBeenCalledOnce();
	return handler.mock.calls[0][0];
};
const media = (form: MicroFormReturn): PreviewableMedia[] => form.values.media;

describe('submit', () => {
	it('passes { data, files } with no files for a form without media', () => {
		const form = create({ title: 'Hello' });
		expect(submitValid(form)).toEqual({ data: { title: 'Hello' }, files: [] });
	});

	it('does not call the handler while the form is invalid', () => {
		const form = create({ title: 'Hello' });
		const handler = vi.fn();
		const event = new Event('submit', { cancelable: true });
		form.onsubmit(handler)(event);
		expect(event.defaultPrevented).toBe(true);
		expect(handler).not.toHaveBeenCalled();
	});

	it('hands over a plain snapshot, not the live values', () => {
		const form = create({ title: 'Hello' });
		const { data } = submitValid(form);
		data.title = 'changed';
		expect(form.values.title).toBe('Hello');
	});
});

describe('files.add', () => {
	it('adds a picked file as a pending media item', () => {
		const form = create();
		const item = form.files.add(file('cat.png', 'png', 'image/png'));
		expect(item).toMatchObject({ type: 'file', kind: 'image', fileType: 'png', fileName: 'cat.png' });
		expect(item?.url).toMatch(/^blob:/);
		expect(media(form)).toHaveLength(1);
	});

	it('lets the caller set the kind', () => {
		const form = create();
		expect(form.files.add(file('cat.png', 'png', 'image/png'), 'avatar')?.kind).toBe('avatar');
	});

	it('turns away a second file with the same name, and empty files', () => {
		const form = create();
		form.files.add(file('cat.png'));
		expect(form.files.add(file('cat.png', 'other bytes'))).toBeUndefined();
		expect(form.files.add(file('empty.txt', ''))).toBeUndefined();
		expect(media(form)).toHaveLength(1);
	});

	it('adds a link once, typed from its extension', () => {
		const form = create();
		const first = form.files.add('https://x.com/clip.mp4?t=1', 'video');
		const again = form.files.add('https://x.com/clip.mp4?t=1', 'video');
		expect(first).toEqual({ url: 'https://x.com/clip.mp4?t=1', type: 'url', kind: 'video', fileType: 'mp4' });
		expect(again).toEqual(first);
		expect(media(form)).toHaveLength(1);
	});

	it('uses the given fileType, or the kind, for links without an extension', () => {
		const form = create();
		expect(form.files.add('https://youtu.be/abc', 'video').fileType).toBe('video');
		expect(form.files.add('https://x.com/doc', 'doc', 'pdf').fileType).toBe('pdf');
	});
});

describe('files.remove', () => {
	it('drops the item and its file, and frees the preview URL', () => {
		const form = create();
		const item = form.files.add(file('cat.png'))!;
		form.files.remove(item);
		expect(media(form)).toHaveLength(0);
		expect(URL.revokeObjectURL).toHaveBeenCalledWith(item.url);
		expect(submitValid(form).files).toEqual([]);
	});

	it('lets a removed file be picked again', () => {
		const form = create();
		form.files.remove(form.files.add(file('cat.png'))!);
		expect(form.files.add(file('cat.png'))).toBeDefined();
	});

	it('removes links too', () => {
		const form = create();
		const link = form.files.add('https://x.com/a.png', 'image');
		form.files.remove(link);
		expect(media(form)).toHaveLength(0);
	});
});

describe('submit with media', () => {
	it('sends each media item once and each pending file once, in list order', () => {
		const form = create();
		const a = file('a.png');
		const b = file('b.pdf');
		const c = file('c.txt');
		form.files.add(a);
		const itemB = form.files.add(b)!;
		form.files.add('https://x.com/v.mp4', 'video');
		form.files.add(c);
		form.files.remove(itemB);
		// A duplicate that got into the list some other way.
		form.values.media.push({ ...media(form)[0] });

		const { data, files } = submitValid(form);
		expect(data.media.map((m: PreviewableMedia) => m.fileName ?? m.url)).toEqual([
			'a.png',
			'https://x.com/v.mp4',
			'c.txt'
		]);
		expect(files).toEqual([a, c]);
		expect(files[0]).toBe(a);
		// The live list is left as it was.
		expect(media(form)).toHaveLength(4);
	});

	it('matches each file to its item by name', () => {
		const form = create();
		form.files.add(file('cv.pdf'));
		const { data, files } = submitValid(form);
		expect(files[0].name).toBe(data.media[0].fileName);
	});

	it('leaves out media items without a url', () => {
		const form = create({ media: [{ url: '', type: 'url', kind: 'image', fileType: 'png' }] });
		expect(submitValid(form).data.media).toEqual([]);
	});
});

describe('reset', () => {
	it('clears the media list and the pending files', () => {
		const form = create({ title: 'Hello' });
		const item = form.files.add(file('cat.png'))!;
		form.values.title = 'changed';
		form.reset();
		expect(form.values.title).toBe('Hello');
		expect(form.values.media).toBeUndefined();
		expect(URL.revokeObjectURL).toHaveBeenCalledWith(item.url);
		expect(submitValid(form).files).toEqual([]);
		expect(form.files.add(file('cat.png'))).toBeDefined();
	});
});

describe('package entry', () => {
	it('exports microform and the helpers the UI kit needs', async () => {
		const entry = await import('./index.js');
		expect(entry.default).toBe(microform);
		expect(entry.isURL('https://example.com')).toBeTruthy();
		expect(entry.isURL('nope')).toBeFalsy();
		expect(entry.extensionOf('a/b.PDF')).toBe('pdf');
		expect(entry.detectMedia('a.png', 'image/png').kind).toBe('image');
		expect(entry.IS_URL).toBe('url');
	});
});
