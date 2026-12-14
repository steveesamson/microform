import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import Fixture from './form-action.test.svelte';
import type { MicroFormReturn } from './types.js';

// Validation is async and the form starts watching after a (here 0 ms) delay: let both settle.
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

const setup = async (props: { showA?: boolean; showR2?: boolean } = {}) => {
	let instance!: MicroFormReturn;
	const onsave = vi.fn();
	const view = render(Fixture, { ...props, onsave, expose: (f: MicroFormReturn) => (instance = f) });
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
		expect(onsave).toHaveBeenCalledWith({ data: { a: 'x', b: 'hello', r: '1' }, files: [] });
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
