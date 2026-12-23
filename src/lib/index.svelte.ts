import type {
	FormOptions,
	FormSubmit,
	MediaKind,
	Microform,
	MicroFormProps,
	MicroFormReturn,
	PendingUploads,
	PreviewableMedia,
	SubmitAttachment,
	ValidatorMap,
	ValidatorType
} from './types.js';
import { formStore, type Params } from './internal.svelte.js';
import { formAction } from './form-action.svelte.js';
import { createFileRegistry, extensionOf } from './media-files.js';

/** The key in `values` that holds the form's media list. */
const MEDIA_KEY = 'media';

/** Keeps the first item for each url. */
const uniqueByUrl = (media: PreviewableMedia[]): PreviewableMedia[] =>
	media.filter((m, i) => !!m?.url && media.findIndex((other) => other?.url === m.url) === i);

const microform: Microform = (props?: MicroFormProps): MicroFormReturn => {
	// form default values
	const defaultOptions: FormOptions = {
		validateEvent: 'blur',
		validators: {} as ValidatorMap<ValidatorType>,
		fieldWaitTimeInMilliSecond: 200,
		debug: false
	};
	const { options: userOptions = {}, data = {} } = props || {};
	const options: FormOptions = { ...defaultOptions, ...userOptions };
	// form state
	const { values, errors, unfits, reset: resetStore, sanity, validationMap } = formStore(data);

	const pendingFiles = createFileRegistry();
	// Uploaded items taken out of the list, by url, kept whole so adding one back restores it.
	let removedUploads: Record<string, PreviewableMedia> = {};
	// The media items each file input attached, by field name.
	let picked: Record<string, PreviewableMedia[]> = {};
	const attachedNames = (name: string) =>
		(picked[name] ?? []).map((item) => item.fileName).join(', ');
	// A `multiple` input adds to its files; a single one replaces its file. Returns the field's value.
	const pickFiles = (name: string, chosen: File[], input: HTMLInputElement) => {
		if (!input.multiple) for (const item of [...(picked[name] ?? [])]) remove(item);
		const added = chosen.map((file) => add(file)).filter((item) => item !== undefined);
		picked[name] = [...(picked[name] ?? []), ...added];
		return attachedNames(name);
	};

	const form = formAction(
		values,
		errors,
		unfits,
		(_sanity: boolean) => {
			sanity.ok = _sanity;
		},
		options,
		validationMap,
		pickFiles
	);

	const handleSubmit = (e: Event, handler: FormSubmit) => {
		e.preventDefault();
		if (!sanity.ok) return;
		const data = $state.snapshot(values);
		// The pending items still in the list, each once, in list order: a removed item's file isn't sent.
		const pendings: Record<string, PreviewableMedia> = {};
		const listed: Record<string, true> = {};
		if (Array.isArray(data[MEDIA_KEY])) {
			const media = uniqueByUrl(data[MEDIA_KEY]);
			data[MEDIA_KEY] = media;
			const { pending } = pendingFiles;
			for (const m of media) {
				listed[m.url] = true;
				if (m.url in pending) pendings[m.url] = pending[m.url];
			}
		}
		// Uploaded media taken out, unless it is back in the list.
		// A plain Set on purpose: a one-off snapshot for the handler, not reactive state.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const removed = new Set(Object.keys(removedUploads).filter((url) => !listed[url]));
		if (Object.keys(pendings).length || removed.size)
			handler({ data, files: { pendings, removed, clear } });
		else handler({ data });
	};

	const onsubmit = (handler: FormSubmit) => {
		return (e: Event) => {
			handleSubmit(e, handler);
		};
	};

	// The same handler gets back the same attachment, so `{@attach submit(save)}` is not
	// re-attached when its expression is re-evaluated.
	const submitters = new WeakMap<FormSubmit, SubmitAttachment>();
	const submit = (handler: FormSubmit): SubmitAttachment => {
		let attachment = submitters.get(handler);
		if (!attachment) {
			attachment = (node) => {
				// A form submits on `submit`; a button on `click`.
				const event = node.tagName === 'FORM' ? 'submit' : 'click';
				const listener = (e: Event) => handleSubmit(e, handler);
				node.addEventListener(event, listener);
				return () => node.removeEventListener(event, listener);
			};
			submitters.set(handler, attachment);
		}
		return attachment;
	};

	// values.media is the only record of the form's media; the registry just holds the File objects.
	const mediaList = (): PreviewableMedia[] => {
		if (!Array.isArray(values[MEDIA_KEY])) values[MEDIA_KEY] = [];
		return values[MEDIA_KEY];
	};
	function add(file: File, kind?: MediaKind): PreviewableMedia | undefined;
	function add(url: string, kind: MediaKind, fileType?: string): PreviewableMedia;
	function add(
		source: File | string,
		kind?: MediaKind,
		fileType?: string
	): PreviewableMedia | undefined {
		const list = mediaList();
		if (typeof source !== 'string') {
			const media = pendingFiles.add(source, kind);
			if (media) list.push(media);
			return media;
		}
		const existing = list.find((item) => item.url === source);
		const restored = removedUploads[source];
		delete removedUploads[source];
		if (existing) return existing;
		if (restored) {
			list.push(restored);
			return restored;
		}
		const linkKind: MediaKind = kind ?? 'doc';
		const media: PreviewableMedia = {
			url: source,
			type: 'url',
			kind: linkKind,
			fileType: fileType ?? (extensionOf(source) || linkKind)
		};
		list.push(media);
		return media;
	}
	const remove = (m: PreviewableMedia) => {
		if (m.type === 'file') pendingFiles.remove(m);
		else if (m.uploaded) removedUploads[m.url] = $state.snapshot(m) as PreviewableMedia;
		const list = mediaList();
		const index = list.findIndex((item) => item.url === m.url);
		if (index !== -1) list.splice(index, 1);
		// If a file input attached it, that field's value loses its name.
		for (const [field, items] of Object.entries(picked)) {
			const at = items.findIndex((item) => item.url === m.url);
			if (at === -1) continue;
			items.splice(at, 1);
			values[field] = attachedNames(field);
		}
	};
	// Frees every blob: URL, forgets the pending files and the removed uploads; values are left as they are.
	const clear = () => {
		pendingFiles.clear();
		picked = {};
		removedUploads = {};
	};
	// `next` becomes the new starting data. An Event is ignored, so `onclick={reset}` still just resets.
	const reset = (next?: Params) => {
		clear();
		resetStore(next instanceof Event ? undefined : next);
	};

	const files: PendingUploads = {
		add,
		remove,
		clear
	};
	return {
		values,
		errors,
		sanity,
		form,
		submit,
		onsubmit,
		reset,
		files
	};
};
export default microform;
