# Changelog

Changes follow [Semantic Versioning](https://semver.org/). Dates are in UTC.
The 2023 entries summarize the notes distributed on npm. No source history
before the recovered npm archive is implied.

## Unreleased

- Read JSON files without any runtime dependencies. Standard installs still include `js-yaml` for `.yaml` and `.yml` files.
- Update the Angular test environment to jsdom 31 and the Jasmine 7 type definitions.

## 1.3.0 — 2026-12-29

- Track generated files with --manifest and detect stale outputs with --check-strict. Keep existing generation and --check behavior unchanged by default. Update js-yaml and Vitest.
- Standardize the README badges.

## [1.2.0] — 2026-12-29

### Added

- `--typed` generates exported TypeScript request and success-response types. It follows local references and understands arrays, required keys, enums, composition, nullability and read-only or write-only fields.
- `--vitest` emits tests with Angular HTTP providers and explicit Vitest imports. It implies `--test`.
- `--check` reports missing or outdated files without writing. `--dry-run` lists expected output. `--base-url` sets the server for one invocation.
- `-v` and `--version` print the installed generator version.

### Upgrading from 1.1.13

No command changes are required. The test suite compares default output for both bundled specs to the published 1.1.13 package byte for byte. The existing `-t` flag still emits Jasmine-compatible tests.

Opt into `--typed` in a clean output directory first. Required request bodies and inherited parameters become required arguments in this mode. Observable values now reflect documented success schemas, with `unknown` for unresolved shapes and `void` for 204 or 205 responses. Compile the consuming app and review the diff before adopting the stricter types.

[1.2.0]: https://github.com/D2ubleAA/swagger-to-angular/compare/v1.1.13...v1.2.0

## [1.1.13] — 2026-12-29

### Fixed

- Read YAML with either extension and handle uppercase extensions, UTF-8 byte order marks, nested output folders and empty server lists.
- Apply operation, path and root servers in order. Resolve server variable defaults and include Swagger schemes, host and base path without a duplicate slash.
- Generate one service per HTTP operation. Ignore path metadata and vendor extensions. Use stable names when IDs are missing or invalid identifiers.
- Resolve local JSON Pointer references for paths, parameters and request bodies. Preserve operation argument order and append inherited arguments after overrides.
- Interpolate path parameters, encode query values, send headers and preserve request bodies. Keep zero, false and empty strings distinct from missing values.
- Escape string literals and check for conflicting file names and linked outputs before writing.
- Import HttpClient, make BaseService injectable with a string token and keep its two-argument constructor. Generated tests now resolve dependencies, flush responses and verify requests without reading protected fields.

### Compatibility

The CLI flags, file suffixes, named exports, HTTP method names and Observable contract remain in place. The command still replaces same-named regular files. Corrected URLs, bodies and headers change requests that were malformed in 1.1.12. Review the generated diff if your application used a workaround. Keep custom code outside generated files.

## [1.1.12] — 2023-06-13

- Removed the swagger-js-codegen dependency.

## 1.1.11 — 2023-06-06

- Fixed a minor issue and updated documentation.

## 1.1.10 — 2023-06-06

- Created the output directory when missing.

## 1.1.9, 1.1.8 — 2023-06-06

- Minor fixes.

## 1.1.7 — 2023-06-06

- Standardized short and long arguments and added unit test generation.

## 1.1.6, 1.1.5 — 2023-06-06

- Minor fixes.

## 1.1.4 — 2023-06-06

- Logged generated names and elapsed time.

## 1.1.3 — 2023-06-06

- Supported path-level server overrides with operation precedence.

## 1.1.2 — 2023-06-06

- Supported operation-level server overrides.

## 1.1.1 — 2023-06-06

- Handled missing OpenAPI server URLs.

## 1.1.0 — 2023-06-06

- Distinguished Swagger 2 from OpenAPI 3 and detected base URLs.

## 1.0.0 — 2023-06-06

- Initial release.

[1.1.13]: https://github.com/D2ubleAA/swagger-to-angular/compare/v1.1.12...v1.1.13
[1.1.12]: https://www.npmjs.com/package/swagger-to-angular/v/1.1.12
