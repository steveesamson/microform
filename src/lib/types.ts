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
	/**
	 * The URLs of uploaded media (items with `uploaded: true`) taken out of the form, to delete from
	 * storage once the save went through. Links and files never uploaded are not in it.
	 */
	readonly removed: ReadonlySet<string>;
	/**
	 * Cleans up once the save went through: frees every `blob:` preview URL, forgets the files and
	 * forgets the removed URLs.
	 */
	clear: () => void;
};
/** What a submit handler receives. */
export type FormSubmitData = {
	/** The form's values. `media`, when the form has one, lists each item once (matched by url). */
	data: FormValues;
	/** Present only when the form has files to upload (`pendings`) or uploaded media to delete (`removed`). */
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
	 * A URL string is added as a link, with nothing to upload. Adding back the URL of an uploaded
	 * item that was removed restores that item, so it is no longer in `files.removed` (e.g. on undo).
	 */
	add: {
		(file: File, kind?: MediaKind): PreviewableMedia | undefined;
		(url: string, kind: MediaKind, fileType?: string): PreviewableMedia;
	};
	/**
	 * Removes an item from `values.media` (matched by url) and forgets its file, if any. An uploaded
	 * item (`uploaded: true`) is noted in the submitted `files.removed`, until it is added back.
	 */
	remove: (m: PreviewableMedia) => void;
	/**
	 * Cleans up: frees every pending file's `blob:` preview URL, forgets the files and the removed URLs.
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
	/**
	 * Set by whatever uploaded the file, when it put the uploaded URL in place of the `blob:` one:
	 * the URL is in your storage, so removing the item lists it in `files.removed`. Links leave it unset.
	 */
	uploaded?: boolean;
};
