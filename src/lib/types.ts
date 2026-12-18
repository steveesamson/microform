import type { Params } from './internal.svelte.js';

export type Validator =
	| `max:${number}`
	| `min:${number}`
	| `len:${number}`
	| `minlen:${number}`
	| `maxlen:${number}`
	| `file-size-mb:${number}`
	| `match:${string}`
	| 'required'
	| 'email'
	| 'integer'
	| 'number'
	| 'alpha'
	| 'alphanum'
	| 'url'
	| 'ip';

export type ValidatorKey =
	| 'required'
	| 'email'
	| 'integer'
	| 'number'
	| 'alpha'
	| 'alphanum'
	| 'url'
	| 'ip'
	| `max`
	| `min`
	| `len`
	| `minlen`
	| `maxlen`
	| `file-size-mb`
	| `match`;

export type InputTypes =
	| 'text'
	| 'number'
	| 'color'
	| 'time'
	| 'date'
	| 'range'
	| 'email'
	| 'hidden'
	| 'password'
	| 'tel'
	| 'file'
	| 'url';

export type FieldProps = {
	name: string;
	value: string;
	label: string;
	node?: HTMLElement;
	values: Params;
	parts?: string[];
};
export type ValidatorType = (props: FieldProps) => string;
export type ValidatorMap<T> = { [VAL in ValidatorKey]: T };
export type FieldType = HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement;
export type InputType = HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement;

export interface ValidateArgs {
	name: string;
	value: string;
	label: string;
	validations?: Validator[];
	node?: HTMLElement;
}

export type FormReturn = {
	destroy: () => void;
};

export type ValidateEvent = 'input' | 'change' | 'keyup' | 'blur' | 'keydown';

export type FormValues = Params;
export type FormErrors = Params;
export type Dirty = boolean; //Writable<boolean>;

export type ActionOptions = {
	validateEvent?: ValidateEvent;
	name?: string;
	label?: string;
	validations?: Validator[];
	node?: HTMLElement;
	html?: boolean;
};

export type FormAction = (node: HTMLElement, eventProps?: ActionOptions) => void;

export type FormSubmitEvent = SubmitEvent & {
	currentTarget: EventTarget & HTMLFormElement;
};
/** The files a submit handler gets to upload. */
export type SubmittedFiles = {
	/**
	 * The media items whose files are still to upload, by `blob:` URL, each with its `file`,
	 * in list order: `pendings[item.url].file` is the item's File.
	 */
	readonly pendings: Record<string, PreviewableMedia>;
	/** Cleans up once uploads are done: frees every `blob:` preview URL and forgets the files. */
	clear: () => void;
};
/** What a submit handler receives. */
export type FormSubmitData = {
	/** The form's values. `media`, when the form has one, lists each item once (matched by url). */
	data: FormValues;
	/** Present only when the form has files picked from the device still to upload. */
	files?: SubmittedFiles;
};
export type FormSubmit = (submitted: FormSubmitData) => void | Promise<void>;

export type FormOptions = {
	validateEvent?: ValidateEvent;
	validators?: Partial<ValidatorMap<ValidatorType>>;
	fieldWaitTimeInMilliSecond?: number;
	debug?: boolean;
};

export type MicroFormProps = {
	data?: Params;
	options?: FormOptions;
};
export type FormSanity = {
	ok: boolean;
};
/** Manages the form's media list, kept in `values.media`. */
export type PendingUploads = {
	/**
	 * Appends to `values.media`. A File is kept until submit (undefined if a file of that name was
	 * already added, or it is empty); its kind and fileType are worked out from the file unless `kind` is given.
	 * A URL string is added as a link, with nothing to upload.
	 */
	add: {
		(file: File, kind?: MediaKind): PreviewableMedia | undefined;
		(url: string, kind: MediaKind, fileType?: string): PreviewableMedia;
	};
	/** Removes an item from `values.media` (matched by url) and forgets its file, if any. */
	remove: (m: PreviewableMedia) => void;
	/**
	 * Cleans up: frees every pending file's `blob:` preview URL and forgets the files.
	 * `values.media` and the fields are left as they are; use `reset()` for those.
	 */
	clear: () => void;
};
export type MicroFormReturn = {
	values: FormValues;
	errors: FormErrors;
	sanity: FormSanity;
	form: (node: HTMLElement, eventProps?: ActionOptions) => void;
	submit: (formNode: HTMLFormElement, handler: FormSubmit) => void;
	onsubmit: (handler: FormSubmit) => (e: Event) => void;
	/**
	 * Puts the form back to its starting `data`: clears the errors, empties the file inputs and
	 * frees their `blob:` previews. Given `data`, it first makes that the new starting data, so it
	 * also loads values that arrive after the form is made (later resets return to them).
	 */
	reset: (data?: Params) => void;
	files: PendingUploads;
};
export type Microform = (props?: MicroFormProps) => MicroFormReturn;

export type MediaKind = 'video' | 'image' | 'doc' | 'avatar' | 'hero';
export type MediaType = 'file' | 'url';

export type PreviewableMedia = {
	url: string;
	type: MediaType;
	kind: MediaKind;
	fileType: string;
	fileName?: string;
	file?: File;
};
