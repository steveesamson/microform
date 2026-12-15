# Releasing

Publishing to npm is done by the [Publish to npm](.github/workflows/publish.yml) GitHub Action.

## One-time setup

On npmjs.com, open the `@steveesamson/microform` package → **Settings** → **Trusted Publisher**, and add a GitHub Actions publisher:

- Organization or user: `steveesamson`
- Repository: `microform`
- Workflow filename: `publish.yml`

No `NPM_TOKEN` secret is needed: the workflow signs in to npm through GitHub's OIDC token and publishes with provenance.

## Each release

1. Bump `version` in `package.json` and merge to `main`.
2. On GitHub, create a release with the tag `v<version>` (for example `v2.0.0`) and publish it.
3. The action checks that the tag matches `package.json`, runs `check` and the tests, then publishes.

Versions with a pre-release part (such as `2.1.0-beta.1`) are published under the `next` dist-tag; all others go to `latest`.
