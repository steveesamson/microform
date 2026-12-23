<svelte:head>

<title>Microform Home</title>
<meta property="og:type" content="microform home" />
<meta property="og:title" content="Microform home" />
</svelte:head>

<!-- Generated from README.md by `pnpm docs:sync`. Edit README.md instead. -->

# microform

`microform` is a tiny library for managing forms in `svelte/sveltekit`.

## Installation

```bash
# In your project directory
npm install @steveesamson/microform
```

or

```bash
# In your project directory
yarn add @steveesamson/microform
```

## Attachments instead of actions

Svelte 5.29 added [attachments](https://svelte.dev/docs/svelte/@attach) as the successor to actions, so fields now register with `{@attach form({ ... })}` and forms submit with `{@attach submit(handler)}`:

```html
<!-- before -->
<form use:submit={onSubmit}>
	<input name="email" use:form={{ validations: ['required', 'email'] }} />
</form>

<!-- now -->
<form {@attach submit(onSubmit)}>
	<input name="email" {@attach form({ validations: ['required', 'email'] })} />
</form>
```

- **`use:submit` is gone.** Put `{@attach submit(handler)}` on the form, or on a `type="button"` button to submit on its click. To wire the listener yourself, `onsubmit={onsubmit(handler)}` still works, on any Svelte 5.
- **`use:form` is gone.** Use `{@attach form({ ... })}`, with the same options, or `{@attach form()}` without any. It goes on an input, a select, a textarea or a contenteditable `div`; elsewhere, `svelte-check` reports a type error, and in development microform warns in the console.

`{@attach ...}` needs Svelte 5.29 or later.

## Upgrading from 1.x

2.0.0 changes what a submit handler receives:

- **Handlers get `{ data, files }`** instead of the form values. `data` is what the handler used to get; `files`, there only when the form has files to upload, holds them in `files.pendings`. Change `save(values)` to `save({ data })`, or `save({ data, files })` to handle uploads.
- **File inputs give file names.** A file input's value in `data` is the picked file names, e.g. `'cv.pdf'`, instead of the browser's fake path (`C:\fakepath\cv.pdf`). The files themselves are in `files.pendings` and `data.media` (see “File attachments and media” below).
- **New: file attachments.** File inputs attach their files to `values.media` on their own, and `files` (`add`, `remove`, `clear`) manages that list.
- **Hidden fields no longer block submit.** When a field leaves the page (e.g. inside an `{#if}`), its validations go with it. If you relied on a hidden required field keeping the form invalid, it no longer does.
- `svelte` 5 is a peer dependency.

## Usage

Once you've added `microform` to your project, use it as shown below, in your view(`.svelte` files):

### In the view Script

```ts
<script>
import uform, { type FormSubmitData } from "@steveesamson/microform";
// default form data, probably passed as props
let defaultData:any = $props();

// Instantiate microform
const { form, values, errors, submit, onsubmit, sanity, reset, files } = uform({
    // Set default form data
    data:{...defaultData},
    options:{
        // Default event that triggers validation; can be overridden on each field.
        // Possible values: blur, change, input, keyup, keydown. Default is blur.
        validateEvent:'blur',
        // Override built-in validators here (see "Overriding validators")
        validators:{},
        // Default false, set to true to log when values change.
        debug: false,
        // How long, in milliseconds, to wait for fields to register before the
        // form can become valid; default is 200 - raise it for slower fields.
        fieldWaitTimeInMilliSecond: 200
    }
});

// Submit handler, called with { data, files }:
// - data is the collected form data. If the form has a `media` list, each item appears once.
// - files is there only when there is storage work to do:
//   files.pendings maps each blob: URL of a file still to upload to the item with its File,
//   files.removed holds the URLs of uploaded media taken out of the form, to delete, and
//   files.clear() frees the previews and forgets both once you're done.
// Only called when the form is valid: every registered field passes its validations
// (and the start-up wait, fieldWaitTimeInMilliSecond, has passed).
const onSubmit = ({ data, files }: FormSubmitData) => {
    console.log(data, files);
}
</script>
```

On the instantiation of `microform`, we have access to:

- `values`, a `FormValues`, which represents form data.
- `errors`, a `FormErrors`, which represents form errors.
- `form`, which registers a field with the form and does the `microform` magic: `{@attach form({ ... })}` (see “Field options” below).
- `sanity`, a `FormSanity`, whose `ok` property is `true` when every registered field passes its validations.
- `reset`, a function that puts the form back to its starting `data`: it clears the errors, empties the file inputs and frees their `blob:` previews. Given new data, `reset(data)` first makes that the starting data, so it loads values that arrive after the form is made, such as a record fetched for an edit form. Later resets return to it.

  ```ts
  const { reset } = uform({ data: { name: '', email: '' } });
  const user = await fetchUser(id);
  reset(user); // the fields show the user; Cancel (reset()) comes back here
  ```

  An event is ignored, so `onclick={reset}` still just resets.

- `submit`, which submits the form to your handler: `{@attach submit(handler)}`. On a `<form>` it listens for the form's submit; on a `<button>`, for its click. It stops the page from reloading and calls your handler only when the form is valid.
- `onsubmit`, which takes your submit handler and returns an event listener, for wiring it yourself: `<form onsubmit={onsubmit(handler)}>`, or `onclick` on a button.
- `files`, with `add`, `remove` and `clear`, to manage the form's media list (see “File attachments and media” below).

### In the view Html

```html
    <form {@attach submit(onSubmit)}>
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
			<input
			type="date"
			name="dob"
			id="dob"
			{@attach form({ validations: ['required'] })}
			/>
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
					validateEvent:'change',
					validations: ['required', 'file-size-mb:3']
				})}
			/>
			{#if errors.resume}
				<small>{errors.resume}</small>
			{/if}
		</label>
		<label for="comment">
			Comment:
			<textarea
			name="comment"
			id="comment"
			{@attach form({ validations: ['required'] })}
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

        <button
        type='submit'
        disabled={!sanity.ok}>
            Submit form
        </button>
    </form>
```

`submit` also goes on a button, for a form submitted from a button instead. It then submits on the button's click:

```html
<form>
	<label for="password">
		Password:
		<input
            type="text"
            name="password"
            id="password"
            {@attach form({
				validations: ['required']
            })}
        />
		{#if errors.password}
		<small>{errors.password}</small>
		{/if}
	</label>
	<label for="confirm_password">
		Confirm password:
		<input
			type="text"
			name="confirm_password"
			id="confirm_password"
			{@attach form({
				validations: ['required','match:password'],
            })}
		/>
		{#if errors.confirm_password}
		<small>{errors.confirm_password}</small>
		{/if}
	</label>

	<button type="button" disabled={!sanity.ok} {@attach submit(onSubmit)}>Submit form</button>
</form>
```

## microform Features

### Field options

`microform` performs its magic through `form`. It can optionally take the following options:

```ts
<input
	{@attach form({
		// an optional list of validations
		// default is [] - no validations
		validations: ['email', 'len:20'],
		// an optional event that triggers validation:
		// any of blur, change, input, keyup, keydown.
		// default is the validateEvent option given to microform (blur)
		validateEvent: 'input',
		// an optional field name, the key in values and errors
		// especially useful for contenteditables
		// that have no native name attribute
		// default is the element's data-name, then its name attribute
		name: '',
		// an optional boolean indicating
		// whether content should be treated as plain text or html
		// also useful for contenteditables
		// default is false
		html: true,
		// an optional label used in error messages,
		// e.g. 'Email should be a valid email.'
		// default is made from the field's name,
		// e.g. 'Email Account' for email_account
		label: 'Email'
	})}
/>
```

You need not bind the `values` to your fields except when there is a definite need for it as `form` will coordinate all value changes based on the `data` passed at instantiation, if any. Therefore, constructs like the following might not be necessary:

```html
<input ... value="{values.email_account}" />
```

A field is set up once. `form({ ... })` gives back the same attachment for the same options, so the field is not set up again when the options are re-evaluated but come out the same. It is set up again only when its options actually change, e.g. `validations: strict ? ['required', 'email'] : ['email']` when `strict` changes; its value is kept.

### 1. Validations

`validations` is an array of validations to check field values against for correctness, given through the `validations` option of `form`. `required` is always checked first, and checking stops at the first failing validation, whose message goes into `errors`. For instance, the following:

```html
<input
    type='text'
    name='email_account'
    id='email_account'
    {@attach form({
        validations:[ 'required', 'email' ]
    })}
/>
```

### 2. Validation Event

Validation event is to configure the event that should trigger validations. It can be changed/specified on a per-field basis. For instance, in our example, the global `validateEvent` was set to `blur` but we changed it on the select field to `change` like so:

```html
<select
    name='gender'
    id='gender'
    {@attach form({
        validations:['required'],
        validateEvent:'change'
    })}>
        <option value=''>Gender please</option>
        <option value='F'>Female</option>
        <option value='M'>Male</option>
</select>
```

### 3. Supports for contenteditable

`microform` supports `contenteditable` out-of-box:

```html
<form {@attach submit(onSubmit)}>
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
</form>
```

### 4. File attachments and media

A file input registered with `form` attaches the files you pick. There is nothing else to wire up:

```html
<input type="file" name="resume" multiple {@attach form({ validateEvent: 'change', validations: ['required', 'file-size-mb:3'] })} />
```

When files are picked:

- each one is added to `values.media`, the form's media list, as `{ url, type: 'file', kind, fileType, fileName }`. `url` is a local `blob:` preview URL, `kind` is `image`, `video` or `doc`, and `fileType` is a short type such as `pdf` or `png`.
- `values.resume` holds the names of the files the input has attached, e.g. `'cv.pdf, photo.png'`, so `required` works as for any other field.
- with `multiple`, each pick adds to the input's files, so people can pick from several folders, and cancelling the file dialog keeps them. Without it, picking again replaces the file, and clearing the input removes it.
- `files.remove(item)` also takes the file's name out of the field's value.

On submit, the handler gets `files` when there are files to upload or uploaded media to delete, and leaves it out when there are neither. `files.pendings` maps each item's `blob:` URL to the item with its `File`, in list order, so `files.pendings[item.url].file` is the `File` behind an item of `data.media`. `files.removed` holds the URLs of uploaded media taken out of the form (see “Uploaded media” below). `files.clear()` frees the previews and forgets both once you're done.

```ts
const onSubmit = async ({ data, files }: FormSubmitData) => {
	for (const item of data.media ?? []) {
		const file = files?.pendings[item.url]?.file;
		if (!file) continue;
		// your upload, e.g. to S3: swap the blob: preview for the stored URL, and mark it as yours
		Object.assign(item, { url: await upload(file), type: 'url', uploaded: true, file: undefined });
	}
	await save(data);
	if (files) await deleteFiles([...files.removed]); // only once the save went through
	files?.clear(); // done: free the blob: previews
};
```

#### Uploaded media

Once a file is uploaded, its item in `data.media` should carry the stored URL and `uploaded: true`, as in the example above, and be saved that way. The flag tells microform the URL is in your storage, not a link to someone else's:

- `files.remove(item)` on an uploaded item lists its URL in the submitted `files.removed`, so you can delete the file once the save goes through. Links (no `uploaded`) and files never uploaded are just taken out.
- Adding the URL back with `files.add(url, kind)`, e.g. on undo, restores the item, flag included, and takes it out of `files.removed`. A URL that is back in `data.media` by other means is left out too.
- `files` is sent even when only `removed` has URLs, so an edit that only deletes media still reaches your handler with them. Read `files?.pendings` and `files?.removed` rather than assuming either is non-empty.
- `files.clear()` and `reset()` forget the removed URLs. Media saved without the flag is never listed, so nothing is deleted by mistake.

You can also manage the list yourself with `files`, for a custom picker or for links:

```ts
const { files } = uform();

files.add(file); // a File: kept until submit, its kind and type worked out from the file
files.add('https://youtu.be/abc', 'video'); // a link: added once, nothing to upload
files.remove(item); // takes an item out of values.media, with its file; an uploaded item goes in files.removed
files.clear(); // cleans up: frees every blob: URL, forgets the files and removed URLs; values stay as they are
```

A second file with the same name as one already in the list is turned away, and so are empty files.

Each picked file has a `blob:` preview URL, which holds the file in memory until it is freed. `files.remove`, `files.clear` (also given to the submit handler) and `reset()` free them. `files.clear()` only cleans up, like a dispose: call it once your uploads are done, or when the form goes away. To also empty the list and the fields, use `reset()`, which cleans up and puts the form back to its starting data.

### 5. Provides usable default validations

`microform` provides a set of usable validations out-of-box. The following is a list of provided validations:

- `required`: Usage, `validations:['required']`
- `email`: Usage, `validations:['email']`
- `url`: Usage, `validations:['url']`
- `ip`: Usage, `validations:['ip']`
- `len:<number>`: Usage, `validations:['len:40']`
- `number`: Usage, `validations:['number']`
- `integer`: Usage, `validations:['integer']`
- `alpha`: Usage, `validations:['alpha']` - only letters and spaces
- `alphanum`: Usage, `validations:['alphanum']` - letters and digits, starting with a letter
- `match:<field-name>`: Usage, `validations:['match:<name-of-field-to-match>']` - the value must equal that field's value in `values`. For instance, this is shown in our example with the `password` and `confirm_password` fields
- `minlen:<number>`: Usage, `validations:['minlen:6']`
- `maxlen:<number>`: Usage, `validations:['maxlen:15']`
- `min:<number>`: Usage, `validations:['min:18']` - the value as a whole number must be at least this
- `max:<number>`: Usage, `validations:['max:25']` - the value as a whole number must be at most this
- `file-size-mb:<number>`: Usage, `validations:['file-size-mb:30']` - for file inputs: each picked file must be at most this many MB

Every validation listed above also comes with a default error message, built from the field's label.

Finally, the validations can be combined to form a complex graph of validations based on use cases by combining them in a single array of validations. For instance, a required field that also should be an email field could be configured thus:

```html
<input
	type="text"
	name="email_account"
	id="email_account"
    {@attach form({
        validations:['required','email']
    })}
/>
```

### 6. Helpers

Besides `microform` itself (the default export) and its types, the package exports a few helpers:

```ts
import { isURL, detectMedia, extensionOf } from '@steveesamson/microform';

isURL('https://example.com'); // truthy for a valid http(s) or ftp URL, as the `url` validation checks
detectMedia('cv.pdf', 'application/pdf'); // { kind: 'doc', fileType: 'pdf', contentType: 'application/pdf' }
extensionOf('photo.PNG'); // 'png' (lower-cased, without the dot; '' when there is none)
```

# Overriding validators

Any of the built-in validators listed above can be overridden, to change how it validates and/or its message. For instance, let us override the `len` validation rule. Every non-empty string/message returned from a validator's call becomes the error to be displayed to the user; and it shows up in the `errors` keyed by the field name.

### Approach 1

```ts
<script>
import uform, { type FieldProps } from "@steveesamson/microform";
// default form data, probably passed as props
let defaultData:any = $props();

// Instantiate microform
const { form, values, errors, submit, sanity } = uform({
    // Set default form data
    data:{...defaultData},
    // Set a global event for validation, can be overridden on each field.
    // Possible values: blur, change, input, keyup, keydown
    options:{
        // Default event that triggers validation
        validateEvent:'blur',
        // Configure validators here
        validators:{
            len:({value, label, parts}:FieldProps) =>{
                if (!parts || parts.length < 2) {
                    return `${label}: length validation requires length.`;
                }
                const extra = parts[1].trim();
                return !!value && value.length !== parseInt(parts[1], 10) ?  `${label} must exactly be ${extra} characters long.` : "";
            }
        }
    }
});
</script>
```

Instead of using the literal validation keys like `len`, `required` etc., while overriding validators, the exported key names could be used. The key names are:

- IS_REQUIRED = `required`
- IS_EMAIL = `email`
- IS_URL = `url`
- IS_IP = `ip`
- IS_INTEGER = `integer`
- IS_NUMBER = `number`
- IS_ALPHA = `alpha`
- IS_ALPHANUM = `alphanum`
- IS_MIN_LEN = `minlen`
- IS_MAX_LEN = `maxlen`
- IS_LEN = `len`
- IS_MIN = `min`
- IS_MAX = `max`
- IS_MATCH_FOR = `match`
- IS_MAX_FILE_SIZE = `file-size-mb`

Therefore, the following is equivalent to the configuration in `Approach 1`:

### Approach 2

```ts
<script>
import uform, { type FieldProps, IS_LEN } from "@steveesamson/microform";
// default form data, probably passed as props
let defaultData:any = $props();

// Instantiate microform
const { form, values, errors, submit, sanity } = uform({
    // Set default form data
    data:{...defaultData},
    // Set a global event for validation, can be overridden on each field.
    // Possible values: blur, change, input, keyup, keydown
    options:{
        // Default event that triggers validation
        validateEvent:'blur',
        // Configure validators here
        validators:{
            [IS_LEN]:({value, label, parts}:FieldProps) =>{
                if (!parts || parts.length < 2) {
                    return `${label}: length validation requires length.`;
                }
                const extra = parts[1].trim();
                return !!value && value.length !== parseInt(parts[1], 10) ?  `${label} must exactly be ${extra} characters long.` : "";
            }
        }
    }
});
</script>
```

The validation will be used on the view as below:

```html
<input
	type="text"
	name="comment"
	id="comment"
    {@attach form({
        validations:['required','len:30']
    })}
/>
```
