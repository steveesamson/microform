import { describe, expect, it } from 'vitest';
import { detectMedia, extensionOf } from './media-files.js';

describe('extensionOf', () => {
	it.each([
		['photo.PNG', 'png'],
		['archive.tar.gz', 'gz'],
		['https://x.com/a/clip.mp4?t=1#top', 'mp4'],
		['https://x.com/a.b/readme', ''],
		['.env', ''],
		['notes', '']
	])('%s → %j', (name, ext) => {
		expect(extensionOf(name)).toBe(ext);
	});
});

describe('detectMedia', () => {
	it('uses the reported MIME type for the kind', () => {
		expect(detectMedia('a.png', 'image/png')).toEqual({
			kind: 'image',
			fileType: 'png',
			contentType: 'image/png'
		});
		expect(detectMedia('a.webm', 'video/webm').kind).toBe('video');
		expect(detectMedia('a.pdf', 'application/pdf').kind).toBe('doc');
	});

	it('falls back to the extension when the type is missing or generic', () => {
		expect(detectMedia('photo.JPG', '')).toMatchObject({
			kind: 'image',
			fileType: 'jpg',
			contentType: 'image/jpeg'
		});
		expect(detectMedia('b.pdf', 'application/octet-stream')).toMatchObject({
			kind: 'doc',
			contentType: 'application/pdf'
		});
	});

	it('prefers the extension over a long MIME subtype for fileType', () => {
		const docx = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
		expect(detectMedia('cv.docx', docx).fileType).toBe('docx');
	});

	it('names files without an extension from their MIME type', () => {
		expect(detectMedia('notes', 'text/plain').fileType).toBe('txt');
		expect(detectMedia('clip', 'video/x-matroska').fileType).toBe('mkv');
		expect(detectMedia('data', 'application/vnd.acme+json').fileType).toBe('acme');
	});

	it('ignores MIME parameters and case', () => {
		expect(detectMedia('page', 'Text/Plain; charset=utf-8').contentType).toBe('text/plain');
	});

	it('gives up gracefully on unknown files', () => {
		expect(detectMedia('blob', '')).toEqual({
			kind: 'doc',
			fileType: 'bin',
			contentType: 'application/octet-stream'
		});
	});
});
