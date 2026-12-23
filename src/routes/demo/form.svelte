<script lang="ts">
	import type { Params } from '#lib/internal.svelte.js';
	import type {
		FormAction,
		FormErrors,
		FormSanity,
		FormSubmit,
		FormSubmitter,
		FormValues
	} from '#lib/types.js';

	type Props = {
		form: FormAction;
		values: FormValues;
		errors: FormErrors;
		sanity: FormSanity;
		reset: () => void;
		submit: FormSubmitter;
		save: FormSubmit;
	};

	// values and errors are the $state proxies uform() returns: read them, never reassign them.
	let { form, values, errors, sanity, reset, submit, save }: Props = $props();

	const items: Params[] = [
		{ label: 'Coffee', value: 'coffee' },
		{ label: 'Tea', value: 'tea' },
		{ label: 'Milk', value: 'milk' }
	];

	const foods: Params[] = [
		{ label: 'Jollof rice', value: 'jrice' },
		{ label: 'Pando', value: 'pando' },
		{ label: 'Fried beans', value: 'fbeans' },
		{ label: 'Fried potatoes', value: 'fpotatoes' },
		{ label: 'Fried eggs', value: 'feggs' },
		{ label: 'Fried plantain', value: 'fplantain' }
	];
</script>

<form id="test-form" class="not-prose" {@attach submit(save)}>
	<h1>Microform demo</h1>

	<div>
		<label for="fullname">
			Name:
			<input
				type="text"
				name="fullname"
				id="fullname"
				{@attach form({ validations: ['required'] })}
			/>
			{#if errors.fullname}
				<small>{errors.fullname}</small>
			{/if}
		</label>
		<label for="dob">
			DOB:
			<input type="date" name="dob" id="dob" {@attach form({ validations: ['required'] })} />
			{#if errors.dob}
				<small>{errors.dob}</small>
			{/if}
		</label>
		<label for="supper_time">
			Supper time:
			<input
				type="time"
				name="supper_time"
				id="supper_time"
				{@attach form({ validations: ['required'] })}
			/>
			{#if errors.supper_time}
				<small>{errors.supper_time}</small>
			{/if}
		</label>
		<label for="password">
			Password:
			<input
				type="password"
				name="password"
				id="password"
				{@attach form({ validations: ['required'] })}
			/>
			{#if errors.password}
				<small>{errors.password}</small>
			{/if}
		</label>
		<label for="gender">
			Gender:
			<select
				name="gender"
				id="gender"
				value={values['gender']}
				{@attach form({ validateEvent: 'change', validations: ['required'] })}
			>
				<option value="">Select gender</option>
				<option value="M">Male</option>
				<option value="F">Female</option>
			</select>
			{#if errors.gender}
				<small>{errors.gender}</small>
			{/if}
		</label>
		<label for="email">
			Email:
			<input
				type="text"
				name="email"
				id="email"
				{@attach form({ validations: ['required', 'email'] })}
			/>
			{#if errors.email}
				<small>{errors.email}</small>
			{/if}
		</label>
		<label for="resume">
			Resume:
			<input
				type="file"
				name="resume"
				id="resume"
				{@attach form({
					validateEvent: 'change',
					validations: ['required', 'file-size-mb:3']
				})}
			/>
			{#if errors.resume}
				<small>{errors.resume}</small>
			{/if}
		</label>
		<label for="comment">
			Comment:
			<textarea name="comment" id="comment" {@attach form({ validations: ['required'] })}
			></textarea>
			{#if errors.comment}
				<small>{errors.comment}</small>
			{/if}
		</label>
		<label for="beverage">
			Beverage:
			{#each items as item (item.value)}
				<span>
					<input
						type="radio"
						name="beverage"
						value={item.value}
						{@attach form({ validateEvent: 'input', validations: ['required'] })}
						bind:group={values.beverage}
					/>
					{item.label}
				</span>
			{/each}
			{#if errors.beverage}
				<small>{errors.beverage}</small>
			{/if}
		</label>
		<label for="favfoods">
			Fav Foods:
			{#each foods as item (item.value)}
				<span>
					<input
						type="checkbox"
						name="favfoods"
						value={item.value}
						{@attach form({ validateEvent: 'change', validations: ['required'] })}
						bind:group={values['favfoods']}
					/>
					{item.label}
				</span>
			{/each}
			{#if errors.favfoods}
				<small>{errors.favfoods}</small>
			{/if}
		</label>
		<label for="story">
			Story:
			<div
				contenteditable="true"
				{@attach form({
					validateEvent: 'input',
					validations: ['required'],
					name: 'story',
					html: true
				})}
			></div>
			{#if errors.story}
				<small>{errors.story}</small>
			{/if}
		</label>
		<section>
			<button type="submit" disabled={!sanity.ok}>Submit</button>
			<button
				type="button"
				onclick={() => {
					values['gender'] = values['gender'] === 'M' ? 'F' : 'M';
				}}>Toggle gender</button
			>
			<button type="button" onclick={reset}> Reset </button>
		</section>
	</div>
</form>

<div class="spacer">&nbsp;</div>

<style>
	/* Plain-HTML demo styled with the site theme's colours (daisyUI variables). */
	form {
		width: min(100%, 28em);
		margin-inline: auto;
		background-color: var(--color-base-200);
		border: 1px solid var(--color-base-300);
		padding: 1rem;
		border-radius: var(--radius-box, 1rem);
	}
	form > div {
		padding: 1rem;
	}
	small {
		color: var(--color-error);
		font-size: 0.75rem;
	}
	label {
		display: grid;
		gap: 0.375rem;
		margin-block-end: 1rem;
		font-size: 0.875rem;
		font-weight: 600;
	}
	label span {
		font-weight: 400;
	}
	h1 {
		text-align: center;
		margin-block: 0.5rem 0;
		font-size: 1.5rem;
		font-weight: 700;
	}
	.spacer {
		margin: 1rem;
	}

	input:not([type='radio'], [type='checkbox']),
	textarea,
	select,
	[contenteditable='true'] {
		padding: 0.5rem 0.75rem;
		outline: none;
		border: 1px solid var(--color-base-300);
		border-radius: var(--radius-field, 0.5rem);
		color: var(--color-base-content);
		background-color: var(--color-base-100);
		font-weight: 400;
		min-width: 0;
		max-width: 100%;
	}
	input:not([type='radio'], [type='checkbox']):focus,
	textarea:focus,
	select:focus,
	[contenteditable='true']:focus {
		border-color: var(--color-primary);
	}

	section {
		display: flex;
		gap: 0.5rem;
		justify-content: flex-end;
	}
	button {
		font-size: 0.875rem;
		padding: 0.4em 1.2em;
		border: 1px solid var(--color-base-300);
		color: var(--color-base-content);
		background-color: var(--color-base-100);
		border-radius: var(--radius-field, 0.5rem);
		cursor: pointer;
	}

	button[type='submit'] {
		color: var(--color-primary-content);
		border-color: var(--color-primary);
		background-color: var(--color-primary);
	}

	button[type='submit']:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
