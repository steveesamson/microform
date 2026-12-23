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

/**
 * An element `form` can register: an input (text, password, tel, email, number, date, checkbox,
 * radio, file…), a select, a textarea, or a contenteditable div.
 */
export type FieldElement =
	| HTMLInputElement
	| HTMLSelectElement
	| HTMLTextAreaElement
	| HTMLDivElement;

/** What `form(options)` returns: an attachment, for `{@attach form(options)}`. */
export type FieldAttachment = (node: FieldElement) => () => void;

/**
 * Registers a field with the form: `{@attach form({ validations: ['required'] })}`, or
 * `{@attach form()}` without options. Needs Svelte 5.29+.
 *
 * The same options give back the same attachment, so the field is not set up again when the
 * options are re-evaluated but come out the same.
 */
export type FormAction = (eventProps?: ActionOptions) => FieldAttachment;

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

/** What `submit` goes on: a form submits on `submit`, a button on `click`. */
export type SubmitTarget = HTMLFormElement | HTMLButtonElement;
/** What `submit(handler)` returns: an attachment, for `{@attach submit(handler)}`. */
export type SubmitAttachment = (node: SubmitTarget) => () => void;
/**
 * Submits the form to your handler, when it is valid. It stops the page from reloading.
 *
 * - `<form {@attach submit(save)}>`: on the form's submit, e.g. from a `type="submit"` button or
 *   Enter in a field.
 * - `<button type="button" {@attach submit(save)}>`: on the button's click.
 */
export type FormSubmitter = (handler: FormSubmit) => SubmitAttachment;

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
	/** Registers a field: `{@attach form({ ... })}`. */
	form: FormAction;
	/**
	 * Submits to your handler, when the form is valid: `<form {@attach submit(handler)}>`, or on a
	 * button, `<button type="button" {@attach submit(handler)}>`. Needs Svelte 5.29+.
	 */
	submit: FormSubmitter;
	/**
	 * Takes your submit handler and returns an event listener, for wiring it yourself:
	 * `<form onsubmit={onsubmit(handler)}>`, or `onclick` on a button.
	 */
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
