import type {
	FormOptions,
	FormSubmit,
	MediaKind,
	Microform,
	MicroFormProps,
	MicroFormReturn,
	PreviewableMedia,
	ValidatorMap,
	ValidatorType
} from './types.js';
import { formStore } from './internal.svelte.js';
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
	}
	const { options: userOptions = {}, data = {} } = props || {};
	const options: FormOptions = { ...defaultOptions, ...userOptions };
	// form state
	const { values, errors, unfits, reset: resetStore, sanity, validationMap } = formStore(data);

	const form = formAction(values, errors, unfits, (_sanity: boolean) => {
		sanity.ok = _sanity;
	}, options, validationMap);
	const pendingFiles = createFileRegistry();

	const handleSubmit = (e: Event, handler: FormSubmit) => {
		e.preventDefault();
		if (!sanity.ok) return;
		const data = $state.snapshot(values);
		let files: File[] = [];
		if (Array.isArray(data[MEDIA_KEY])) {
			const media = uniqueByUrl(data[MEDIA_KEY]);
			data[MEDIA_KEY] = media;
			// Only files still in the media list: a removed item's file isn't sent.
			files = pendingFiles.pending(media.map((m) => m.url));
		}
		handler({ data, files });

	};

	const onsubmit = (handler: FormSubmit) => {
		return (e: Event) => {
			handleSubmit(e, handler);
		};
	};

	const submit = (formNode: HTMLFormElement, handler: FormSubmit) => {

		$effect(() => {
			const localHandler = (e: SubmitEvent) => {
				handleSubmit(e, handler);
			};
			formNode.addEventListener('submit', localHandler);
			return () => formNode.removeEventListener('submit', localHandler);
		})

	};

	// values.media is the only record of the form's media; the registry just holds the File objects.
	const mediaList = (): PreviewableMedia[] => {
		if (!Array.isArray(values[MEDIA_KEY])) values[MEDIA_KEY] = [];
		return values[MEDIA_KEY];
	};
	function add(file: File, kind?: MediaKind): PreviewableMedia | undefined;
	function add(url: string, kind: MediaKind, fileType?: string): PreviewableMedia;
	function add(source: File | string, kind?: MediaKind, fileType?: string): PreviewableMedia | undefined {
		const list = mediaList();
		if (typeof source !== 'string') {
			const media = pendingFiles.add(source, kind);
			if (media) list.push(media);
			return media;
		}
		const existing = list.find((item) => item.url === source);
		if (existing) return existing;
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
	const remove = (m:PreviewableMedia) => {
		if (m.type === 'file') pendingFiles.remove(m);
		const list = mediaList();
		const index = list.findIndex((item) => item.url === m.url);
		if (index !== -1) list.splice(index, 1);
	}
	const reset = () => {
		pendingFiles.clear();
		resetStore();
	}

	const files = { 
		add,
		remove
	}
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