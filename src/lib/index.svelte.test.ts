import { afterEach, describe, expect, it, vi } from 'vitest';
import microform from './index.svelte.js';
import type {
	FieldElement,
	FormSubmit,
	FormSubmitData,
	MicroFormReturn,
	PreviewableMedia
} from './types.js';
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

/** Dispatches a submit event on a form that has `submit(handler)` attached, as the browser would. */
const fireSubmit = (form: MicroFormReturn, handler: FormSubmit) => {
	const node = document.createElement('form');
	const detach = form.submit(handler)(node);
	const event = new Event('submit', { cancelable: true });
	node.dispatchEvent(event);
	detach();
	return event;
};

/** Submits as a valid form would, returning what the handler got. */
const submitValid = (form: MicroFormReturn) => {
	form.sanity.ok = true;
	const handler = vi.fn<(p: FormSubmitData) => void>();
	const event = fireSubmit(form, handler);
	expect(event.defaultPrevented).toBe(true);
	expect(handler).toHaveBeenCalledOnce();
	return handler.mock.calls[0][0];
};
const media = (form: MicroFormReturn): PreviewableMedia[] => form.values.media;
/** The Files a submit handler got, in the order of its pendings. */
const sentFiles = (submitted: FormSubmitData): (File | undefined)[] =>
	Object.values(submitted.files?.pendings ?? {}).map((m) => m.file);

describe('submit', () => {
	it('passes only { data } for a form without media', () => {
		const form = create({ title: 'Hello' });
		expect(submitValid(form)).toEqual({ data: { title: 'Hello' } });
	});

	it('does not call the handler while the form is invalid', () => {
		const form = create({ title: 'Hello' });
		const handler = vi.fn();
		const event = fireSubmit(form, handler);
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
		expect(item).toMatchObject({
			type: 'file',
			kind: 'image',
			fileType: 'png',
			fileName: 'cat.png'
		});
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
		expect(first).toEqual({
			url: 'https://x.com/clip.mp4?t=1',
			type: 'url',
			kind: 'video',
			fileType: 'mp4'
		});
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
		expect(submitValid(form)).not.toHaveProperty('files');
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

		const submitted = submitValid(form);
		const { data } = submitted;
		const files = sentFiles(submitted);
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

	it('keys each pending item by its url in data.media', () => {
		const form = create();
		const cv = file('cv.pdf');
		form.files.add(cv);
		const { data, files } = submitValid(form);
		expect(files?.pendings[data.media[0].url].file).toBe(cv);
	});

	it('leaves files out when nothing is pending', () => {
		const form = create();
		form.files.add('https://example.com/a.mp4', 'video');
		expect(submitValid(form)).not.toHaveProperty('files');
	});

	it('leaves out media items without a url', () => {
		const form = create({ media: [{ url: '', type: 'url', kind: 'image', fileType: 'png' }] });
		expect(submitValid(form).data.media).toEqual([]);
	});
});

describe('submitted files', () => {
	it("map each pending item's url to the item with its file", () => {
		const stored = {
			url: 'https://cdn.example.com/old.png',
			type: 'file',
			kind: 'image',
			fileType: 'png'
		};
		const form = create({ media: [stored] });
		const catFile = file('cat.png');
		const cat = form.files.add(catFile)!;
		form.files.add('https://example.com/a.mp4', 'video');
		// Links and already-stored files have nothing pending.
		expect(submitValid(form).files?.pendings).toEqual({ [cat.url]: { ...cat, file: catFile } });
		// The list itself keeps plain items, without the File.
		expect(media(form).find((m) => m.url === cat.url)).not.toHaveProperty('file');
	});

	it('follow the list order, not the order files were added', () => {
		const form = create();
		const catFile = file('cat.png');
		const dogFile = file('dog.png');
		const cat = form.files.add(catFile)!;
		const dog = form.files.add(dogFile)!;
		form.values.media = [dog, cat];
		expect(sentFiles(submitValid(form))).toEqual([dogFile, catFile]);
	});

	it('leave out removed files', () => {
		const form = create();
		const cat = form.files.add(file('cat.png'))!;
		const dog = form.files.add(file('dog.png'))!;
		form.files.remove(cat);
		expect(Object.keys(submitValid(form).files?.pendings ?? {})).toEqual([dog.url]);
	});

	it('clean up with their clear(), as files.clear() does', () => {
		const form = create();
		const cat = form.files.add(file('cat.png'))!;
		vi.mocked(URL.revokeObjectURL).mockClear();
		submitValid(form).files?.clear();
		expect(URL.revokeObjectURL).toHaveBeenCalledWith(cat.url);
		expect(submitValid(form)).not.toHaveProperty('files');
	});
});

describe('files.clear', () => {
	it('frees every pending preview URL and forgets the files', () => {
		const form = create();
		const cat = form.files.add(file('cat.png'))!;
		const link = form.files.add('https://example.com/a.mp4', 'video');
		const dog = form.files.add(file('dog.png'))!;
		vi.mocked(URL.revokeObjectURL).mockClear();

		form.files.clear();
		expect(URL.revokeObjectURL).toHaveBeenCalledWith(cat.url);
		expect(URL.revokeObjectURL).toHaveBeenCalledWith(dog.url);
		expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
		expect(submitValid(form)).not.toHaveProperty('files');
		// Only cleans up: the values stay as they are.
		expect(media(form)).toEqual([cat, link, dog]);
	});

	it('lets the same files be added again', () => {
		const form = create();
		form.files.add(file('cat.png'));
		form.files.clear();
		expect(form.files.add(file('cat.png'))).toBeDefined();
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
		expect(submitValid(form)).not.toHaveProperty('files');
		expect(form.files.add(file('cat.png'))).toBeDefined();
	});

	it('loads new data, which later resets return to', () => {
		const form = create({ title: 'Hello', draft: 'yes' });
		form.values.title = 'changed';
		form.reset({ title: 'Loaded', author: 'Ada' });
		// New keys are added and keys the new data doesn't have are dropped.
		expect(form.values).toEqual({ title: 'Loaded', author: 'Ada' });
		form.values.title = 'edited';
		form.reset();
		expect(form.values).toEqual({ title: 'Loaded', author: 'Ada' });
	});

	it('keeps its own copy of the new data', () => {
		const form = create();
		const loaded = { title: 'Loaded' };
		form.reset(loaded);
		loaded.title = 'mutated';
		form.values.title = 'edited';
		form.reset();
		expect(form.values.title).toBe('Loaded');
	});

	it('ignores an event, so it can be a click handler', () => {
		const form = create({ title: 'Hello' });
		form.values.title = 'changed';
		form.reset(new MouseEvent('click') as unknown as Params);
		expect(form.values).toEqual({ title: 'Hello' });
	});
});

describe('docs upload example', () => {
	it("swaps each pending item's blob: URL for the uploaded one, then cleans up", async () => {
		const form = create();
		const cv = form.files.add(file('cv.pdf'))!;
		const link = form.files.add('https://example.com/a.mp4', 'video');
		const upload = async (f: File) => `https://cdn.example.com/${f.name}`;
		let saved!: { media: PreviewableMedia[] };
		const onSubmit = async ({ data, files }: FormSubmitData) => {
			for (const item of data.media ?? []) {
				const f = files?.pendings[item.url]?.file;
				if (f) item.url = await upload(f);
			}
			saved = data as typeof saved;
			files?.clear();
		};
		vi.mocked(URL.revokeObjectURL).mockClear();
		form.sanity.ok = true;
		let done!: Promise<void>;
		fireSubmit(form, (p) => (done = onSubmit(p)));
		await done;
		expect(saved.media.map((m) => m.url)).toEqual(['https://cdn.example.com/cv.pdf', link.url]);
		expect(URL.revokeObjectURL).toHaveBeenCalledWith(cv.url);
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

	it('exports the helpers and key names as the docs list them', async () => {
		const entry = await import('./index.js');
		expect(entry.detectMedia('cv.pdf', 'application/pdf')).toEqual({
			kind: 'doc',
			fileType: 'pdf',
			contentType: 'application/pdf'
		});
		expect(entry.extensionOf('photo.PNG')).toBe('png');
		expect(entry.extensionOf('README')).toBe('');
		expect({
			IS_REQUIRED: entry.IS_REQUIRED,
			IS_EMAIL: entry.IS_EMAIL,
			IS_URL: entry.IS_URL,
			IS_IP: entry.IS_IP,
			IS_INTEGER: entry.IS_INTEGER,
			IS_NUMBER: entry.IS_NUMBER,
			IS_ALPHA: entry.IS_ALPHA,
			IS_ALPHANUM: entry.IS_ALPHANUM,
			IS_MIN_LEN: entry.IS_MIN_LEN,
			IS_MAX_LEN: entry.IS_MAX_LEN,
			IS_LEN: entry.IS_LEN,
			IS_MIN: entry.IS_MIN,
			IS_MAX: entry.IS_MAX,
			IS_MATCH_FOR: entry.IS_MATCH_FOR,
			IS_MAX_FILE_SIZE: entry.IS_MAX_FILE_SIZE
		}).toEqual({
			IS_REQUIRED: 'required',
			IS_EMAIL: 'email',
			IS_URL: 'url',
			IS_IP: 'ip',
			IS_INTEGER: 'integer',
			IS_NUMBER: 'number',
			IS_ALPHA: 'alpha',
			IS_ALPHANUM: 'alphanum',
			IS_MIN_LEN: 'minlen',
			IS_MAX_LEN: 'maxlen',
			IS_LEN: 'len',
			IS_MIN: 'min',
			IS_MAX: 'max',
			IS_MATCH_FOR: 'match',
			IS_MAX_FILE_SIZE: 'file-size-mb'
		});
	});
});

describe('removed uploads', () => {
	const uploaded = (url: string): PreviewableMedia => ({
		url,
		type: 'url',
		kind: 'image',
		fileType: 'png',
		uploaded: true
	});
	const editForm = () =>
		create({ media: [uploaded('https://cdn.test/a.png'), uploaded('https://cdn.test/b.png')] });

	it('lists an uploaded item taken out, and sends files for a removal alone', () => {
		const form = editForm();
		form.files.remove(media(form)[0]);
		const { data, files } = submitValid(form);
		expect(data.media.map((m: PreviewableMedia) => m.url)).toEqual(['https://cdn.test/b.png']);
		expect(files?.pendings).toEqual({});
		expect([...(files?.removed ?? [])]).toEqual(['https://cdn.test/a.png']);
	});

	it('leaves out links and files never uploaded', () => {
		const form = create();
		form.files.remove(form.files.add('https://x.com/a.png', 'image'));
		form.files.remove(form.files.add(file('cat.png'))!);
		expect(submitValid(form).files).toBeUndefined();
	});

	it('sends removed uploads alongside pending files', () => {
		const form = editForm();
		const cat = form.files.add(file('cat.png'))!;
		form.files.remove(media(form)[1]);
		const { files } = submitValid(form);
		expect(Object.keys(files?.pendings ?? {})).toEqual([cat.url]);
		expect([...(files?.removed ?? [])]).toEqual(['https://cdn.test/b.png']);
	});

	it('restores an uploaded item added back by url, flag included', () => {
		const form = editForm();
		form.files.remove(media(form)[0]);
		const back = form.files.add('https://cdn.test/a.png', 'image');
		expect(back).toEqual(uploaded('https://cdn.test/a.png'));
		expect(submitValid(form).files).toBeUndefined();
	});

	it('leaves out a removed url that is back in the list by other means', () => {
		const form = editForm();
		const a = media(form)[0];
		form.files.remove(a);
		form.values.media = [...media(form), { ...a }];
		expect(submitValid(form).files).toBeUndefined();
	});

	it('forgets removed uploads on clear and on reset', () => {
		const form = editForm();
		form.files.remove(media(form)[0]);
		submitValid(form).files?.clear();
		expect(submitValid(form).files).toBeUndefined();

		const other = editForm();
		other.files.remove(media(other)[0]);
		other.reset();
		expect(submitValid(other).files).toBeUndefined();
	});
});

describe('form', () => {
	it('gives the same attachment for the same options, so a field is not set up again', () => {
		const { form } = create();
		expect(form({ validations: ['required'] })).toBe(form({ validations: ['required'] }));
		expect(form({ validations: ['required'] })).not.toBe(form({ validations: ['email'] }));
		expect(form()).toBe(form());
	});

	const attachTo = (html: string) => {
		const { form } = create();
		const host = document.createElement('div');
		host.innerHTML = html;
		const node = host.firstElementChild as FieldElement;
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		form()(node)();
		const warned = warn.mock.calls.map(([message]) => String(message));
		warn.mockRestore();
		return warned;
	};

	it.each([
		'<input name="a">',
		'<input type="password" name="a">',
		'<input type="checkbox" name="a">',
		'<select name="a"></select>',
		'<textarea name="a"></textarea>',
		'<div contenteditable="true" data-name="a"></div>',
		'<div contenteditable data-name="a"></div>'
	])('does not warn about a field: %s', (html) => {
		expect(attachTo(html)).toEqual([]);
	});

	it.each([
		['<div data-name="a"></div>', 'a <div> is not a field'],
		['<div contenteditable="false" data-name="a"></div>', 'a <div> is not a field'],
		['<input type="submit" name="a">', 'an <input type="submit"> has no value to edit'],
		['<input type="button" name="a">', 'an <input type="button"> has no value to edit']
	])('warns in development when it can do nothing: %s', (html, reason) => {
		const warned = attachTo(html);
		expect(warned).toHaveLength(1);
		expect(warned[0]).toContain(reason);
	});
});

describe('submit', () => {
	it('gives the same attachment for the same handler, so it is not attached again', () => {
		const { submit } = create();
		const save = () => {};
		expect(submit(save)).toBe(submit(save));
		expect(submit(save)).not.toBe(submit(() => {}));
	});
});
