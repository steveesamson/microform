import { describe, expect, it } from 'vitest';
import { useValidator } from './form-validators.js';
import type { Validator } from './types.js';
import type { Params } from './internal.svelte.js';

/** Validates one field as the form action does, returning its error ('' when it passes). */
const check = async (
	value: string,
	validations: Validator[],
	values: Params = {},
	label = 'Field'
) => {
	const errors: Params = {};
	const { validate } = useValidator(errors, values);
	await validate({ name: 'f', label, value, validations });
	return errors.f ?? '';
};

describe('validations', () => {
	it('check required first, and stop at the first failure', async () => {
		expect(await check('', ['email', 'required'])).toBe('Field is mandatory.');
		expect(await check('x', ['minlen:3', 'email'])).toMatch(/at least 3/);
	});

	it('build their messages from the label', async () => {
		expect(await check('nope', ['email'], {}, 'Email Account')).toBe(
			'Email Account should be a valid email.'
		);
	});

	it('skip empty values, except required', async () => {
		for (const rule of [
			'email',
			'url',
			'ip',
			'number',
			'integer',
			'alpha',
			'alphanum',
			'len:3',
			'min:1',
			'max:1'
		] as Validator[]) {
			expect(await check('', [rule])).toBe('');
		}
	});

	it('alpha allows letters and spaces only', async () => {
		expect(await check('Ada Lovelace', ['alpha'])).toBe('');
		expect(await check('Ada1', ['alpha'])).not.toBe('');
	});

	it('alphanum needs letters and digits, starting with a letter', async () => {
		expect(await check('ab12', ['alphanum'])).toBe('');
		expect(await check('1ab', ['alphanum'])).not.toBe('');
	});

	it('min and max compare the value as a whole number', async () => {
		expect(await check('18', ['min:18'])).toBe('');
		expect(await check('17', ['min:18'])).toMatch(/not be less than 18/);
		expect(await check('25', ['max:25'])).toBe('');
		expect(await check('26', ['max:25'])).toMatch(/not be greater than 25/);
	});

	it('len, minlen and maxlen check the length', async () => {
		expect(await check('abc', ['len:3'])).toBe('');
		expect(await check('ab', ['len:3'])).not.toBe('');
		expect(await check('abcdefg', ['maxlen:6'])).not.toBe('');
	});

	it('match compares with the named field in values', async () => {
		expect(await check('s3cret', ['match:password'], { password: 's3cret' })).toBe('');
		expect(
			await check('other', ['match:password'], { password: 's3cret' }, 'Confirm Password')
		).toBe('Confirm Password does not match Password.');
	});

	it('number, integer, url and ip', async () => {
		expect(await check('-1.5', ['number'])).toBe('');
		expect(await check('1.5', ['integer'])).not.toBe('');
		expect(await check('https://example.com', ['url'])).toBe('');
		expect(await check('example', ['url'])).not.toBe('');
		expect(await check('192.168.0.1', ['ip'])).toBe('');
		expect(await check('300.1.1.1', ['ip'])).not.toBe('');
	});
});
