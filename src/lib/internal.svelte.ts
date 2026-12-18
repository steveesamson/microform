import type { FormValues, FormErrors, FormSanity } from './types.js';
import { isExcluded, isField, isFileInput, resetObject } from './utils.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Params<T = any> = {
	[key: string | number | symbol]: T;
};

export type Primitive = string | number | boolean | string[] | number[] | boolean[];

export type FormState = {
	values: FormValues;
	errors: FormErrors;
	sanity: FormSanity;
	unfits: FormErrors;
};
export type FormStore = FormState & {
	validationMap: Params;
	/** Puts the form back to its starting data, or makes `next` the new starting data and loads it. */
	reset: (next?: Params) => void;
};
export const formStore = (data: Params): FormStore => {
	const validationMap: Params = {};
	// What reset() puts the form back to: the starting data, until reset(next) replaces it.
	let baseline: Params = { ...data };
	// form state
	const state: FormValues = $state<FormState>({
		values: { ...data },
		errors: {},
		unfits: {},
		sanity: { ok: false }
	});

	return {
		validationMap,
		get values() {
			return state.values;
		},
		get errors() {
			return state.errors;
		},
		get unfits() {
			return state.unfits;
		},
		get sanity() {
			return state.sanity;
		},
		reset(next?: Params) {
			if (next) baseline = { ...next };
			resetObject(state.values, baseline);
			resetObject(state.errors);
			resetObject(state.unfits);
			state.sanity.ok = false;
			const nodeEntries = Object.entries(validationMap).filter(
				([, { nodeRef }]: [string, Params]) => !!nodeRef
			);
			for (const [name, { nodeRef, html }] of nodeEntries) {
				if (nodeRef) {
					if (nodeRef.isContentEditable) {
						nodeRef[html ? 'innerHTML' : 'textContent'] = baseline[name] || '';
					} else if (isFileInput(nodeRef)) {
						// Only '' can be written into a file input.
						nodeRef.value = '';
					} else if (isField(nodeRef) && !isExcluded(nodeRef)) {
						nodeRef['value'] = baseline[name] || '';
					}
				}
			}
		}
	};
};
