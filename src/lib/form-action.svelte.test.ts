import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import Fixture from './form-action.test.svelte';
import type { FormSubmitData, MicroFormReturn } from './types.js';

// Validation is async and the form starts watching after a (here 0 ms) delay: let both settle.
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

const setup = async (
	props: {
		showA?: boolean;
		showR2?: boolean;
		withFile?: boolean;
		fileMultiple?: boolean;
		withNamed?: boolean;
		submitOn?: 'form' | 'button';
	} = {}
) => {
	let instance!: MicroFormReturn;
	const onsave = vi.fn();
	const view = render(Fixture, {
		...props,
		onsave,
		expose: (f: MicroFormReturn) => (instance = f)
	});
	await settle();
	return { view, onsave, instance };
};

const fill = async (label: string, value: string) => {
	const input = screen.getByLabelText(label) as HTMLInputElement;
	input.value = value;
	await fireEvent.blur(input);
	await settle();
};
const pick = async (label: string) => {
	const radio = screen.getByLabelText(label) as HTMLInputElement;
	radio.checked = true;
	await fireEvent.blur(radio);
	await settle();
};
const submit = async () => {
	await fireEvent.submit(screen.getByRole('form'));
	await settle();
};

describe('reset with new data', () => {
	it('writes it into the mounted fields and re-checks validity', async () => {
		const { instance, onsave } = await setup();
		instance.reset({ a: 'x', b: 'loaded', r: '1' });
		await settle();
		expect((screen.getByLabelText('b') as HTMLInputElement).value).toBe('loaded');
		expect((screen.getByLabelText('a') as HTMLInputElement).value).toBe('x');
		expect(instance.errors).toEqual({});
		expect(instance.sanity.ok).toBe(true);
		await submit();
		expect(onsave).toHaveBeenCalledWith({ data: { a: 'x', b: 'loaded', r: '1' } });
	});

	it('goes back to the loaded data on a later reset', async () => {
		const { instance } = await setup();
		instance.reset({ a: 'x', b: 'loaded', r: '1' });
		await settle();
		await fill('b', 'edited');
		expect(instance.values.b).toBe('edited');
		instance.reset();
		await settle();
		expect(instance.values.b).toBe('loaded');
		expect((screen.getByLabelText('b') as HTMLInputElement).value).toBe('loaded');
	});
});

describe('form validity', () => {
	it('starts invalid and blocks submit', async () => {
		const { instance, onsave } = await setup();
		expect(instance.sanity.ok).toBe(false);
		await submit();
		expect(onsave).not.toHaveBeenCalled();
	});

	it('becomes valid once every required field is filled, then submits', async () => {
		const { instance, onsave } = await setup();
		await fill('b', 'hello');
		await fill('a', 'x');
		expect(instance.sanity.ok).toBe(false);
		await pick('r1');
		expect(instance.sanity.ok).toBe(true);
		await submit();
		expect(onsave).toHaveBeenCalledWith({ data: { a: 'x', b: 'hello', r: '1' } });
	});

	it('records a required error on blur', async () => {
		const { instance } = await setup();
		await fill('b', '');
		expect(instance.errors.b).toBeTruthy();
	});
});

describe('fields that leave the page', () => {
	it('drop their rules and errors, so a hidden field cannot block submit', async () => {
		const { view, instance, onsave } = await setup();
		await fill('b', 'hello');
		await pick('r1');
		await fill('a', '');
		expect(instance.errors.a).toBeTruthy();
		expect(instance.sanity.ok).toBe(false);

		await view.rerender({ showA: false });
		await settle();
		expect(instance.sanity.ok).toBe(true);
		expect(instance.errors).not.toHaveProperty('a');
		await submit();
		expect(onsave).toHaveBeenCalledOnce();
	});

	it('keep their value in values', async () => {
		const { view, instance } = await setup();
		await fill('a', 'kept');
		await view.rerender({ showA: false });
		await settle();
		expect(instance.values.a).toBe('kept');
	});

	it('count again when they come back empty', async () => {
		// `a` was on the page before, so its empty value is already in `values`:
		// showing it again changes no value, and only the recheck on mount catches it.
		const { view, instance, onsave } = await setup();
		await fill('b', 'hello');
		await pick('r1');
		await view.rerender({ showA: false });
		await settle();
		expect(instance.sanity.ok).toBe(true);

		await view.rerender({ showA: true });
		await settle();
		expect(instance.sanity.ok).toBe(false);
		await submit();
		expect(onsave).not.toHaveBeenCalled();
	});
});

describe('radio groups', () => {
	it('keep the group rule while any of its inputs is on the page', async () => {
		const { view, instance } = await setup();
		await fill('b', 'hello');
		await fill('a', 'x');
		await view.rerender({ showR2: false });
		await settle();
		expect(instance.sanity.ok).toBe(false);
		await pick('r1');
		expect(instance.sanity.ok).toBe(true);
	});
});

/** Picks files in a file input, as the browser's file dialog would. */
const choose = async (label: string, files: File[]) => {
	const input = screen.getByLabelText(label) as HTMLInputElement;
	const list = Object.assign([...files], { item: (i: number) => files[i] ?? null });
	Object.defineProperty(input, 'files', { value: list, configurable: true });
	await fireEvent.change(input);
	await settle();
};
const file = (name: string, size = 3, type = '') => new File(['x'.repeat(size)], name, { type });
const names = (media: { fileName?: string }[]) => media.map((m) => m.fileName);
/** The Files the last submit handed over, in the order of its pendings. */
const sent = (onsave: { mock: { calls: unknown[][] } }) => {
	const { files } = onsave.mock.calls.at(-1)![0] as FormSubmitData;
	return Object.values(files?.pendings ?? {}).map((m) => m.file);
};
const fillOthers = async () => {
	await fill('b', 'hello');
	await fill('a', 'x');
	await pick('r1');
};

describe('file inputs', () => {
	it('put picked files in the media list and the submitted files', async () => {
		const { instance, onsave } = await setup({ withFile: true });
		await fillOthers();
		const cv = file('cv.pdf', 3, 'application/pdf');
		const photo = file('me.png', 3, 'image/png');
		await choose('f', [cv, photo]);

		expect(instance.values.f).toBe('cv.pdf, me.png');
		expect(instance.sanity.ok).toBe(true);
		await submit();
		const { data } = onsave.mock.calls[0][0];
		expect(sent(onsave)).toEqual([cv, photo]);
		expect(data.f).toBe('cv.pdf, me.png');
		expect(data.media).toMatchObject([
			{ type: 'file', kind: 'doc', fileType: 'pdf', fileName: 'cv.pdf' },
			{ type: 'file', kind: 'image', fileType: 'png', fileName: 'me.png' }
		]);
	});

	it("add each pick to a multiple input's files", async () => {
		const { instance, onsave } = await setup({ withFile: true });
		await fillOthers();
		const first = file('one.png');
		const second = file('two.png');
		await choose('f', [first]);
		await choose('f', [second]);
		// The browser's own selection is only the last pick, but the field holds both.
		expect(instance.values.f).toBe('one.png, two.png');
		expect(names(instance.values.media)).toEqual(['one.png', 'two.png']);
		await submit();
		expect(sent(onsave)).toEqual([first, second]);
	});

	it("keep a multiple input's files when the dialog is cancelled", async () => {
		const { instance } = await setup({ withFile: true });
		await fillOthers();
		await choose('f', [file('one.png')]);
		await choose('f', []);
		expect(instance.values.f).toBe('one.png');
		expect(names(instance.values.media)).toEqual(['one.png']);
		expect(instance.sanity.ok).toBe(true);
	});

	it('replace what a single input picked before', async () => {
		const { instance, onsave } = await setup({ withFile: true, fileMultiple: false });
		await fillOthers();
		await choose('f', [file('old.pdf')]);
		const next = file('new.pdf');
		await choose('f', [next]);

		expect(names(instance.values.media)).toEqual(['new.pdf']);
		expect(instance.values.f).toBe('new.pdf');
		await submit();
		expect(sent(onsave)).toEqual([next]);
	});

	it("drop a single input's file when it is cleared, and require one again", async () => {
		const { instance, onsave } = await setup({ withFile: true, fileMultiple: false });
		await fillOthers();
		await choose('f', [file('cv.pdf')]);
		await choose('f', []);

		expect(instance.values.media).toEqual([]);
		expect(instance.values.f).toBe('');
		expect(instance.errors.f).toBeTruthy();
		expect(instance.sanity.ok).toBe(false);
		await submit();
		expect(onsave).not.toHaveBeenCalled();
	});

	it('update the field when one of its files is removed from the list', async () => {
		const { instance } = await setup({ withFile: true });
		await fillOthers();
		await choose('f', [file('one.png'), file('two.png')]);
		instance.files.remove(instance.values.media[0]);
		await settle();
		expect(instance.values.f).toBe('two.png');
		expect(names(instance.values.media)).toEqual(['two.png']);
		instance.files.remove(instance.values.media[0]);
		await settle();
		expect(instance.values.f).toBe('');
		expect(instance.values.media).toEqual([]);
		expect(instance.sanity.ok).toBe(false);
	});

	it('are let go by files.clear, which leaves the field as it is', async () => {
		const { instance, onsave } = await setup({ withFile: true });
		await fillOthers();
		await choose('f', [file('one.png'), file('two.png')]);

		instance.files.clear();
		await settle();
		expect(instance.values.f).toBe('one.png, two.png');
		expect(names(instance.values.media)).toEqual(['one.png', 'two.png']);
		await submit();
		expect(onsave.mock.calls[0][0]).not.toHaveProperty('files');
	});

	it('keep applying the file size rule', async () => {
		const { instance } = await setup({ withFile: true });
		await fillOthers();
		await choose('f', [file('huge.pdf', 2 * 1024 * 1024)]);
		expect(instance.errors.f).toMatch(/larger/);
		expect(instance.sanity.ok).toBe(false);
	});

	it('are emptied by reset', async () => {
		const { instance } = await setup({ withFile: true });
		await choose('f', [file('cv.pdf')]);
		instance.reset();
		await settle();
		// reset() puts values back to the starting data, which had neither.
		expect(instance.values.media).toBeUndefined();
		expect(instance.values.f).toBeUndefined();
		expect((screen.getByLabelText('f') as HTMLInputElement).value).toBe('');
		await choose('f', [file('cv.pdf')]);
		expect(instance.values.media).toHaveLength(1);
	});
});

describe('labels', () => {
	it('are made from the name option when the element has no name', async () => {
		const { instance } = await setup({ withNamed: true });
		await fill('named', '');
		expect(instance.errors.supper_time).toBe('Supper Time is mandatory.');
	});

	it('use the label option when given', async () => {
		const { instance } = await setup({ withNamed: true });
		await fill('labelled', '');
		expect(instance.errors.nick).toBe('Your nickname is mandatory.');
	});
});

describe('attachments', () => {
	it('are not set up again when their values change', async () => {
		const { instance } = await setup();
		const b = screen.getByLabelText('b') as HTMLInputElement;
		const listen = vi.spyOn(b, 'addEventListener');
		await fill('b', 'x');
		await fill('b', 'y');
		await fill('a', 'z');
		expect(listen).not.toHaveBeenCalled();
		expect(instance.values).toMatchObject({ a: 'z', b: 'y' });
	});
});

describe('submit', () => {
	it('on a form, submits on its submit event once the form is valid', async () => {
		const { onsave } = await setup();
		await submit();
		expect(onsave).not.toHaveBeenCalled();
		await fill('a', 'x');
		await fill('b', 'y');
		await pick('r1');
		const event = new Event('submit', { cancelable: true });
		screen.getByRole('form').dispatchEvent(event);
		await settle();
		expect(event.defaultPrevented).toBe(true);
		expect(onsave).toHaveBeenCalledExactlyOnceWith({ data: { a: 'x', b: 'y', r: '1' } });
	});

	it('on a button, submits on its click once the form is valid', async () => {
		const { onsave } = await setup({ submitOn: 'button' });
		const save = screen.getByRole('button', { name: 'Save' });
		await fireEvent.click(save);
		expect(onsave).not.toHaveBeenCalled();
		await fill('a', 'x');
		await fill('b', 'y');
		await pick('r1');
		await fireEvent.click(save);
		await settle();
		expect(onsave).toHaveBeenCalledExactlyOnceWith({ data: { a: 'x', b: 'y', r: '1' } });
	});

	it("on a button, doesn't listen to the form's submit event", async () => {
		const { onsave } = await setup({ submitOn: 'button' });
		await fill('a', 'x');
		await fill('b', 'y');
		await pick('r1');
		await submit();
		expect(onsave).not.toHaveBeenCalled();
	});
});
