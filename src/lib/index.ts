export * from './types.js';
export {
	IS_EMAIL,
	IS_ALPHA,
	IS_ALPHANUM,
	IS_INTEGER,
	IS_IP,
	IS_LEN,
	IT_MATCHES as IS_MATCH_FOR,
	IS_MAX,
	IS_FILE_SIZE_MB as IS_MAX_FILE_SIZE,
	IS_MAX_LEN,
	IS_MIN,
	IS_MIN_LEN,
	IS_NUMBER,
	IS_REQUIRED,
	IS_URL,
	isURL
} from './form-validators.js';
export type { Params } from './internal.svelte.js';
export { detectMedia, extensionOf, type DetectedMedia } from './media-files.js';
import microform from './index.svelte.js';
export default microform;
