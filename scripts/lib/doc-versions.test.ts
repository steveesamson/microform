// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { draftDocsVersion, planDocsVersion } from './doc-versions.mjs';

describe('planDocsVersion', () => {
	it('does nothing when the version has docs', () => {
		expect(planDocsVersion(['2.3.0', '2.3.1'], '2.3.1')).toEqual({ action: 'none' });
	});

	it('copies the newest version, not the highest string', () => {
		expect(planDocsVersion(['2.9.0', '2.10.0'], '2.10.1')).toEqual({
			action: 'copy',
			from: '2.10.0'
		});
	});

	it('renames a draft started under another number at release', () => {
		expect(planDocsVersion(['2.3.0', '2.3.1'], '2.4.0', '2.3.0')).toEqual({
			action: 'rename',
			from: '2.3.1'
		});
	});

	it('copies at release when there is no draft', () => {
		expect(planDocsVersion(['2.3.0'], '2.3.1', '2.3.0')).toEqual({
			action: 'copy',
			from: '2.3.0'
		});
	});

	it('refuses several drafts', () => {
		expect(() => planDocsVersion(['2.3.0', '2.3.1', '2.4.0'], '3.0.0', '2.3.0')).toThrow(
			/Several unreleased/
		);
	});

	it('refuses a version older than the newest docs', () => {
		expect(() => planDocsVersion(['2.4.0'], '2.3.5')).toThrow(/older/);
	});
});

describe('draftDocsVersion', () => {
	it('is the newest folder when it is newer than the last release', () => {
		expect(draftDocsVersion(['2.3.0', '2.10.0'], '2.3.0')).toBe('2.10.0');
	});

	it('is none when the newest folder is the last release', () => {
		expect(draftDocsVersion(['2.2.0', '2.3.0'], '2.3.0')).toBeUndefined();
	});

	it('is none when there are no folders', () => {
		expect(draftDocsVersion([], '2.3.0')).toBeUndefined();
	});
});
