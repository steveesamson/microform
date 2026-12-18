/**
 * Core file handling for microform: works out what a picked file is, and keeps the
 * File objects behind `values.media` until submit. No uploading happens here.
 */
import type { MediaKind, PreviewableMedia } from './types.js';

/* ────────────────────────────────────────────────────────────────────────────
 * Media type detection
 * ──────────────────────────────────────────────────────────────────────────── */

/** Extension → MIME type, for files the browser reports without a type (or as octet-stream). */
const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
	// images
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	gif: 'image/gif',
	webp: 'image/webp',
	bmp: 'image/bmp',
	svg: 'image/svg+xml',
	avif: 'image/avif',
	heic: 'image/heic',
	heif: 'image/heif',
	ico: 'image/x-icon',
	tif: 'image/tiff',
	tiff: 'image/tiff',
	// video
	mp4: 'video/mp4',
	m4v: 'video/x-m4v',
	webm: 'video/webm',
	mov: 'video/quicktime',
	avi: 'video/x-msvideo',
	wmv: 'video/x-ms-wmv',
	mkv: 'video/x-matroska',
	mpeg: 'video/mpeg',
	mpg: 'video/mpeg',
	ogv: 'video/ogg',
	'3gp': 'video/3gpp',
	// documents
	pdf: 'application/pdf',
	doc: 'application/msword',
	docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	xls: 'application/vnd.ms-excel',
	xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	ppt: 'application/vnd.ms-powerpoint',
	pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
	odt: 'application/vnd.oasis.opendocument.text',
	ods: 'application/vnd.oasis.opendocument.spreadsheet',
	rtf: 'application/rtf',
	txt: 'text/plain',
	csv: 'text/csv',
	md: 'text/markdown',
	json: 'application/json',
	xml: 'application/xml',
	zip: 'application/zip',
	conf: 'text/plain',
	properties: 'text/plain'
};

/** MIME type → the extension people expect to see, for files with no usable extension. */
const EXTENSION_BY_MIME: Readonly<Record<string, string>> = Object.fromEntries(
	Object.entries(MIME_BY_EXTENSION)
		.filter(([ext]) => !['jpeg', 'mpg', 'tif', 'heif', 'conf', 'properties'].includes(ext))
		.map(([ext, mime]) => [mime, ext])
);

const GENERIC_MIME = new Set([
	'',
	'application/octet-stream',
	'binary/octet-stream',
	'application/unknown'
]);

/** Lower-cased extension of a file name or URL path, without the dot ('' if none). */
export const extensionOf = (name: string): string => {
	const path = name.split(/[?#]/)[0];
	const base = path.slice(path.lastIndexOf('/') + 1);
	const dot = base.lastIndexOf('.');
	return dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
};

export interface DetectedMedia {
	/** 'image', 'video' or 'doc' (anything that isn't an image or video). */
	kind: MediaKind;
	/** Short type for display and icons, e.g. 'png', 'mp4', 'pdf', 'docx'. */
	fileType: string;
	/** Best-known MIME type; also sent as the upload's Content-Type. */
	contentType: string;
}

/**
 * Works out what a file is from its MIME type, falling back to its extension when the
 * browser gives no type (or a generic one). The extension wins for fileType, since
 * MIME subtypes like "vnd.openxmlformats-officedocument.wordprocessingml.document" are useless for display.
 */
export function detectMedia(fileName: string, reportedType = ''): DetectedMedia {
	const ext = extensionOf(fileName);
	const reported = reportedType.toLowerCase().split(';')[0].trim();
	const contentType = GENERIC_MIME.has(reported)
		? (MIME_BY_EXTENSION[ext] ?? 'application/octet-stream')
		: reported;

	const [major, subtype = ''] = contentType.split('/');
	const kind: MediaKind = major === 'image' ? 'image' : major === 'video' ? 'video' : 'doc';
	const fileType =
		ext ||
		EXTENSION_BY_MIME[contentType] ||
		(GENERIC_MIME.has(contentType) ? '' : subtype.replace(/^(x-|vnd\.)/, '').split('+')[0]) ||
		'bin';

	return { kind, fileType, contentType };
}

/** Keeps each picked file's media item, with its File, by `blob:` URL, until it is removed or submitted. */
export const createFileRegistry = () => {
	let files: Record<string, PreviewableMedia> = {};
	let names: Record<string, true> = {};

	return {
		/** Registers a file and returns its media item; undefined if a file of that name is already in. */
		add(file: File, kind?: MediaKind): PreviewableMedia | undefined {
			if (names[file.name] || file.size === 0) return;
			const detected = detectMedia(file.name, file.type);
			const url = URL.createObjectURL(file);
			names[file.name] = true;
			// The list gets the item without its File, so values.media stays plain data.
			const previewable: PreviewableMedia = {
				url,
				type: 'file',
				kind: kind ?? detected.kind,
				fileType: detected.fileType,
				fileName: file.name
			};
			files[url] = { ...previewable, file };
			return previewable;
		},
		/** Forgets a file and frees its preview URL. */
		remove(m: PreviewableMedia) {
			if (files[m.url]) URL.revokeObjectURL(m.url);
			delete files[m.url];
			if (m.fileName) delete names[m.fileName];
		},
		/** The items held here, each with its `file`, by `blob:` URL. */
		get pending(): Record<string, PreviewableMedia> {
			return files;
		},
		/** Frees every preview URL and forgets all files. */
		clear() {
			for (const url of Object.keys(files)) URL.revokeObjectURL(url);
			files = {};
			names = {};
		}
	};
};
