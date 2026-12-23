import { DEV } from 'esm-env';
import { untrack } from 'svelte';
import { useValidator } from './form-validators.js';
import {
	debounce,
	getEditableContent,
	makeName,
	isField,
	isCheckbox,
	isExcluded,
	isRadio,
	isFileInput,
	fileNames
} from './utils.js';
import type {
	ActionOptions,
	FormOptions,
	InputType,
	FormAction,
	FieldAttachment,
	FieldElement,
	ValidateArgs,
	ValidatorKey,
	FormValues,
	FormErrors
} from './types.js';

import type { Params } from './internal.svelte.js';

// Buttons look like inputs but hold no value to edit.
const BUTTON_TYPES = ['submit', 'button', 'reset', 'image'];

/** Why `form` can do nothing with this element, or '' when it can. */
const unsupported = (node: HTMLElement): string => {
	if (node instanceof HTMLInputElement && BUTTON_TYPES.includes(node.type.toLowerCase()))
		return `an <input type="${node.type}"> has no value to edit`;
	if (isField(node)) return '';
	const editable = node.getAttribute('contenteditable');
	if (node.isContentEditable || (editable !== null && editable.toLowerCase() !== 'false'))
		return '';
	return `a <${node.localName}> is not a field: use it on an input, select, textarea or contenteditable element`;
};

const checkFormFitness = (
	values: FormValues,
	validationMap: Params,
	validate: (vargs: ValidateArgs) => Promise<void>
) => {
	for (const [name, { validations, label }] of Object.entries(validationMap)) {
		validate({ name, label, value: values[name], validations });
	}
};

export const formAction = (
	values: FormValues,
	errors: FormErrors,
	unfits: FormErrors,
	onSanity: (sanity: boolean) => void,
	options: FormOptions,
	validationMap: Params,
	/**
	 * Called with a file input's picked files, and the input, whenever they change: a `multiple`
	 * input adds them, a single one replaces. Returns the field's value: the attached file names.
	 */
	onFiles?: (name: string, files: File[], input: HTMLInputElement) => string
): FormAction => {
	const { validators: customValidators } = options;
	const { validate, validators } = useValidator(errors, values);

	// override
	if (customValidators) {
		for (const [key, val] of Object.entries(customValidators)) {
			validators[key as ValidatorKey] = val;
		}
	}

	const hasError = (next: string) => !!next;
	let canWatch = false; // $state(false);
	const evaluateSanity = () => {
		const { validate: validateUnfit } = useValidator(unfits, values, validators);
		checkFormFitness(values, validationMap, validateUnfit);
		const withErrors = Object.values(errors).some(hasError);
		const withUnfits = Object.values(unfits).some(hasError);
		onSanity(!withErrors && !withUnfits && canWatch);
	};
	$effect(() => {
		if (options.debug) {
			console.log('values changed...');
		}
		Object.values(values);
		// evaluateSanity();
		untrack(() => evaluateSanity());
	});
	// The nodes mounted under each name: radios and checkboxes share one name across several nodes.
	const mounted: Record<string, HTMLElement[]> = {};
	// When a field leaves the page, its rules and errors go with it, so a hidden field can't keep the form invalid.
	// Its value stays in `values`.
	const unregister = (name: string, node: HTMLElement) => {
		const nodes = mounted[name]?.filter((other) => other !== node);
		if (!nodes) return;
		mounted[name] = nodes;
		if (nodes.length) {
			// Others in the group are still mounted: keep the rules, pointed at one of them.
			if (validationMap[name]?.nodeRef === node) {
				validationMap[name].nodeRef = nodes[0];
			}
			return;
		}
		delete mounted[name];
		delete validationMap[name];
		delete errors[name];
		delete unfits[name];
		evaluateSanity();
	};
	const start = debounce(() => {
		canWatch = true;
		if (options.debug) {
			console.log('microform initialized...');
		}
	}, options.fieldWaitTimeInMilliSecond!);

	const setup = (node: HTMLElement, eventProps?: ActionOptions): (() => void) => {
		start();
		const nodeName = isField(node) ? node.name : '';
		const { name: dsname = nodeName } = node.dataset || {};

		const {
			name = dsname,
			validations = [],
			validateEvent = options.validateEvent,
			html = false
		} = eventProps || {};
		// Made from the resolved name, so a field named only through the `name` option gets one too.
		const label = eventProps?.label ?? makeName(name);
		validationMap[name] = { validations, label, html, nodeRef: node };
		(mounted[name] ??= []).push(node);

		const storedValue = values[name] || '';
		let defValue = storedValue;

		if (isFileInput(node)) {
			// A file input's value can only be set to '' by script, so the stored names stay in values only.
			defValue = fileNames(node) || storedValue;
		} else if (isField(node) && !isExcluded(node)) {
			defValue = node.value || storedValue;
			node.value = defValue;
		} else if (node.isContentEditable) {
			defValue = node.innerHTML || storedValue;
			node.innerHTML = defValue;
		}
		values[name] = defValue;
		// A field added after start-up (e.g. shown by an {#if}) may make the form invalid again.
		if (canWatch) untrack(() => evaluateSanity());

		const updateNode = (e: Event) => {
			if (isFileInput(node)) {
				// pickFiles has already set the value: the names of the input's attached files.
			} else if (isField(node) && !isExcluded(node)) {
				const value = (e.target as InputType).value || '';
				values[name] = value;
			} else if (node.isContentEditable) {
				const { value: htm, text } = getEditableContent({ target: node }, html);
				values[name] = htm;
				values[`${name}-text`] = text;
			} else if (isCheckbox(node)) {
				const { checked, value: val } = node as HTMLInputElement;
				const fieldValue: string = String(values[name] ?? '');
				let current = fieldValue?.split(',');
				if (checked) {
					current.push(val);
				} else {
					current = current.filter((next: string) => next !== val);
				}
				values[name] = current.filter((next, i) => current.indexOf(next) === i).join(',');
			} else if (isRadio(node)) {
				const { value: fvalue } = node as HTMLInputElement;
				values[name] = fvalue;
			}

			validate({ name, label, value: values[name], validations, node });
		};

		// Picking files always updates the media list, whatever event the field validates on.
		// A `multiple` input adds each pick to its files; a single one replaces its file.
		const pickFiles = () => {
			if (!isFileInput(node)) return;
			const chosen = Array.from(node.files ?? []);
			values[name] = onFiles ? onFiles(name, chosen, node) : fileNames(node);
		};

		// pickFiles goes first, so a field validated on change sees the new files.
		node.addEventListener('change', pickFiles);
		node.addEventListener(validateEvent!, updateNode);
		return () => {
			node.removeEventListener(validateEvent!, updateNode);
			node.removeEventListener('change', pickFiles);
			unregister(name, node);
		};
	};

	// Sets up a field. Untracked: an attachment re-runs when state read inside it changes, and this
	// reads `values`, so without it every keystroke would tear the field down and set it up again.
	const attach = (node: FieldElement, eventProps?: ActionOptions): (() => void) => {
		if (DEV) {
			const reason = unsupported(node);
			if (reason) console.warn(`microform: form() can do nothing here, as ${reason}.`, node);
		}
		const detach = untrack(() => setup(node, eventProps));
		return () => untrack(detach);
	};

	// `{@attach form({...})}` re-runs when the attachment it gets is a new function. Handing back the
	// same function for the same options keeps a field from being set up again when the expression
	// is re-evaluated (e.g. options built from state) but the options come out the same.
	// A plain Map on purpose: a cache, not reactive state.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const attachments = new Map<string, FieldAttachment>();
	const optionsKey = (eventProps?: ActionOptions): string | undefined => {
		if (!eventProps) return '';
		// An element in the options can't be part of a key: don't cache those.
		if (eventProps.node) return undefined;
		const { name, label, validateEvent, html, validations } = eventProps;
		return JSON.stringify([name, label, validateEvent, html, validations]);
	};

	return (eventProps?: ActionOptions): FieldAttachment => {
		const key = optionsKey(eventProps);
		const cached = key === undefined ? undefined : attachments.get(key);
		if (cached) return cached;
		const attachment: FieldAttachment = (node) => attach(node, eventProps);
		if (key !== undefined) attachments.set(key, attachment);
		return attachment;
	};
};
