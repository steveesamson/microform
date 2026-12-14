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
		onsave: FormSubmit;
		/** Hands the form instance to the test. */
		expose: (form: MicroFormReturn) => void;
	};
	let { showA = true, showR2 = true, onsave, expose }: Props = $props();

	const instance = microform({ options: { fieldWaitTimeInMilliSecond: 0 } });
	// svelte-ignore state_referenced_locally
	expose(instance);
	const { form, submit } = instance;
</script>

<form use:submit={onsave} aria-label="test form">
	<input name="b" aria-label="b" use:form={{ validations: ['required'] }} />
	{#if showA}
		<input name="a" aria-label="a" use:form={{ validations: ['required'] }} />
	{/if}
	<input type="radio" name="r" value="1" aria-label="r1" use:form={{ validations: ['required'] }} />
	{#if showR2}
		<input type="radio" name="r" value="2" aria-label="r2" use:form={{ validations: ['required'] }} />
	{/if}
</form>
