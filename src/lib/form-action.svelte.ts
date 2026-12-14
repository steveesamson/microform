import { onMount, untrack } from 'svelte';
import { useValidator } from './form-validators.js';
import { debounce, getEditableContent, makeName, isField, isCheckbox, isExcluded, isRadio } from './utils.js';
import type {
	ActionOptions,
	FormOptions,
	InputType,
	FormAction,
	ValidateArgs,
	ValidatorKey,
	FormValues,
	FormErrors,
} from './types.js';

import type { Params } from './internal.svelte.js';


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
	validationMap: Params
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
	let canWatch = false;// $state(false);
	const evaluateSanity = () => {
		const { validate: validateUnfit } = useValidator(unfits, values, validators);
		checkFormFitness(values, validationMap, validateUnfit);
		const withErrors = Object.values(errors).some(hasError);
		const withUnfits = Object.values(unfits).some(hasError);
		onSanity(!withErrors && !withUnfits && canWatch);
	}
	$effect(() => {
		if (options.debug) {
			console.log('values changed...')
		}
		Object.values(values);
		// evaluateSanity();
		untrack(() => evaluateSanity());
	})
	const start = debounce(() => {
		canWatch = true;
		if (options.debug) {
			console.log('microform initialized...')
		}
	}, options.fieldWaitTimeInMilliSecond!)

	return (node: HTMLElement, eventProps?: ActionOptions) => {
		start();
		const nodeName = isField(node) ? node.name : '';
		const { name: dsname = nodeName } = node.dataset || {};
		
		const {
			name = dsname,
			validations = [],
			validateEvent = options.validateEvent,
			html = false,
			label = makeName(dsname)
		} = eventProps || {};
		validationMap[name] = { validations, label, html, nodeRef: node };

		const storedValue = values[name] || '';
		let defValue = storedValue;

		if (isField(node) && !isExcluded(node)) {
			defValue = node.value || storedValue;
			// A file input's value can only be set to '' by script: writing a stored
			// file name into it throws and aborts the rest of Svelte's update.
			if (!(node instanceof HTMLInputElement && node.type === 'file')) {
				node.value = defValue;
			}
		} else if (node.isContentEditable) {
			defValue = node.innerHTML || storedValue;
			node.innerHTML = defValue;
		}
		values[name] = defValue;

		const updateNode = (e: Event) => {
			if (isField(node) && !isExcluded(node)) {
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

		onMount(() => {
			node.addEventListener(validateEvent!, updateNode);
			return () => {
				node.removeEventListener(validateEvent!, updateNode);
			}
		})
	};
};