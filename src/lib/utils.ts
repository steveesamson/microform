import type { Params } from './internal.svelte.js';
import type { FormValues, FieldType } from './types.js';

type TEvent = {
	target: HTMLElement;
};
export const getEditableContent = (e: TEvent, isHtml: boolean) => {
	const el = e.target;
	const text = el.textContent?.trim() || '';
	if (!isHtml) {
		return { text, value: text };
	}
	if (!text) {
		el.innerHTML = '';
		return { value: '', text };
	}

	let htm = el.innerHTML;
	htm = htm.trim();
	htm = htm.replace(/<br>/g, '');
	htm = htm.replace(/<div><\/div>/g, '');
	htm = htm.replace(/<p><\/p>/g, '');
	htm = htm.replace(/<div>/g, '<p>');
	htm = htm.replace(/<\/div>/g, '</p>');
	htm = htm.trim() ? (htm.indexOf('<p>') === -1 ? `<p>${htm}</p>` : htm) : htm;

	return { value: htm.trim(), text };
};

export const makeName = function (str: string) {
	const index = str.indexOf('_');
	if (index < 0) {
		return str === 'id' ? str.toUpperCase() : str.charAt(0).toUpperCase() + str.substring(1);
	}
	const names = str.split('_');
	let new_name = '';

	names.forEach(function (s) {
		new_name += new_name.length > 0 ? ' ' + makeName(s) : makeName(s);
	});

	return new_name;
};

export const isValidFileSize = (node: HTMLInputElement | undefined, maxFileSizeInMB: number) => {
	if (!node) return '';
	const { files } = node;
	if (!files) return `${node.name} is required`;

	const max = maxFileSizeInMB * 1024 * 1024;
	for (const file of files) {
		if (file.size > max) {
			return `File '${file.name}' is larger the ${maxFileSizeInMB}MB.`;
		}
	}
	return '';
};

export const resetObject = (target: FormValues, data: Params | undefined = undefined): void => {
	if (data) {
		const defaultKeys = Object.keys({ ...data });
		for (const [key] of Object.entries(target)) {
			if (!defaultKeys.includes(key)) delete target[key];
		}
		// Every key in data, including any the target doesn't have yet.
		for (const key of defaultKeys) {
			target[key] = data[key];
		}
	} else {
		for (const [key] of Object.entries(target)) {
			target[key] = '';
		}
	}
};

export const debounce = <A extends unknown[]>(
	func: (...args: A) => unknown,
	delay: number = 1000
) => {
	let timeoutId: ReturnType<typeof setTimeout>;
	return function (this: unknown, ...par: A) {
		clearTimeout(timeoutId);
		// Arrow function keeps the caller's `this` without aliasing it.
		timeoutId = setTimeout(() => func.apply(this, par), delay);
	};
};

export const isField = (node: unknown): node is FieldType => {
	return (
		node instanceof HTMLSelectElement ||
		node instanceof HTMLInputElement ||
		node instanceof HTMLTextAreaElement
	);
};

export const isExcluded = (node: unknown) => {
	return (
		node instanceof HTMLInputElement && ['radio', 'checkbox'].includes(node.type.toLowerCase())
	);
};

export const isCheckbox = (node: unknown) => {
	return node instanceof HTMLInputElement && ['checkbox'].includes(node.type.toLowerCase());
};

export const isRadio = (node: unknown) => {
	return node instanceof HTMLInputElement && ['radio'].includes(node.type.toLowerCase());
};

export const isFileInput = (node: unknown): node is HTMLInputElement => {
	return node instanceof HTMLInputElement && node.type.toLowerCase() === 'file';
};

/** The names of the files picked in a file input, as a field value: '' when none. */
export const fileNames = (node: HTMLInputElement): string =>
	Array.from(node.files ?? [], (file) => file.name).join(', ');
