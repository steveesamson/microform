<script lang="ts">
	import uform from '#lib/index.js';
	import type { FormSubmitData } from '#lib/types.js';
	import Form from './form.svelte';

	let { form, values, sanity, errors, submit, reset } = uform({
		data: {
			email: 'vee.sam@gmail.com',
			dob: '2023-02-06',
			supper_time: '13:35',
			favfoods: ['pando', 'jrice'],
			beverage: 'coffee', //'coffee,milk'
			comment: 'I shall.',
			story: '<p>It is a story</p>',
			fullname: 'Steve Samson',
			password: 'some-top-dark-secret'
		},
		options: {
			validateEvent: 'input',
			debug: true
		}
	});

	const save = ({ data, files }: FormSubmitData) => {
		// File objects print as {} in JSON: show each pending file's name and size instead.
		const pending = Object.values(files?.pendings ?? {}).map(
			({ file }) => `${file?.name} (${file?.size} bytes)`
		);
		alert(JSON.stringify({ data, files: pending }, null, 2));
		// Shown, so done with them: free their blob: previews.
		files?.clear();
	};
</script>

<Form bind:values bind:errors {...{ form, sanity, submit, reset, onsubmit: save }} />
