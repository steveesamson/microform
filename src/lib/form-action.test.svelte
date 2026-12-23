<!--
	Test fixture for form-action.svelte.test.ts. Named *.test.svelte so the package's
	"files" rule (!dist/**/*.test.*) keeps it out of the published package.
-->
<script lang="ts">
	import microform from './index.svelte.js';
	import type { FormSubmit, MicroFormReturn } from './types.js';

	type Props = {
		/** Show the required text field `a`. */
		showA?: boolean;
		/** Show the second option of the required radio group `r`. */
		showR2?: boolean;
		/** Add a required file input `f`, up to 1 MB. */
		withFile?: boolean;
		/** Whether `f` takes several files (each pick adds) or one (each pick replaces). */
		fileMultiple?: boolean;
		/** Add a required field named only through the `name` option, as a contenteditable would be. */
		withNamed?: boolean;
		/** Where `submit` goes: on the form, or on a `type="button"` button. */
		submitOn?: 'form' | 'button';
		onsave: FormSubmit;
		/** Hands the form instance to the test. */
		expose: (form: MicroFormReturn) => void;
	};
	let {
		showA = true,
		showR2 = true,
		withFile = false,
		fileMultiple = true,
		withNamed = false,
		submitOn = 'form',
		onsave,
		expose
	}: Props = $props();

	const instance = microform({ options: { fieldWaitTimeInMilliSecond: 0 } });
	// svelte-ignore state_referenced_locally
	expose(instance);
	const { form, submit } = instance;
	const noop = () => {};
</script>

<form {@attach submitOn === 'form' ? submit(onsave) : noop} aria-label="test form">
	<input name="b" aria-label="b" {@attach form({ validations: ['required'] })} />
	{#if showA}
		<input name="a" aria-label="a" {@attach form({ validations: ['required'] })} />
	{/if}
	<input
		type="radio"
		name="r"
		value="1"
		aria-label="r1"
		{@attach form({ validations: ['required'] })}
	/>
	{#if showR2}
		<input
			type="radio"
			name="r"
			value="2"
			aria-label="r2"
			{@attach form({ validations: ['required'] })}
		/>
	{/if}
	{#if withFile}
		<input
			type="file"
			name="f"
			aria-label="f"
			multiple={fileMultiple}
			{@attach form({ validateEvent: 'change', validations: ['required', 'file-size-mb:1'] })}
		/>
	{/if}
	{#if withNamed}
		<input aria-label="named" {@attach form({ name: 'supper_time', validations: ['required'] })} />
		<input
			aria-label="labelled"
			{@attach form({ name: 'nick', label: 'Your nickname', validations: ['required'] })}
		/>
	{/if}
	{#if submitOn === 'button'}
		<button type="button" {@attach submit(onsave)}>Save</button>
	{/if}
</form>
