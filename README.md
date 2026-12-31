# swagger-to-angular

[![Version](https://img.shields.io/npm/v/swagger-to-angular.svg?label=version&color=2563eb)](https://www.npmjs.com/package/swagger-to-angular)
[![Monthly npm downloads](https://img.shields.io/npm/dm/swagger-to-angular.svg?label=downloads&color=0f766e)](https://www.npmjs.com/package/swagger-to-angular)
[![Tests](https://img.shields.io/github/actions/workflow/status/D2ubleAA/swagger-to-angular/test.yml?branch=main&label=tests)](https://github.com/D2ubleAA/swagger-to-angular/actions/workflows/test.yml)
[![ISC license](https://img.shields.io/npm/l/swagger-to-angular.svg?label=license&color=6554c0)](https://github.com/D2ubleAA/swagger-to-angular/blob/main/LICENSE)

Turn a local **Swagger 2** or **OpenAPI 3** document into injectable Angular services that use HttpClient. Each operation gets its own file, named export and optional Angular test. The generated code runs without the generator.

## Try it in an Angular project

Use an Angular project with HttpClient configured. For standalone apps, register `provideHttpClient()` in your application providers.

```sh
npm install --save-dev swagger-to-angular
npx swagger-to-angular -i node_modules/swagger-to-angular/examples/projects.yaml -o src/api -t
```

The bundled [projects.yaml](./examples/projects.yaml) describes three operations. The command creates `base.service.ts`, `ListProjects.service.ts`, `GetProject.service.ts` and `UpdateProject.service.ts`, plus a `.service.spec.ts` file per operation.

```ts
// src/project-view.ts
import { inject, Injectable } from '@angular/core';
import { GetProjectService } from './api/GetProject.service';

@Injectable({ providedIn: 'root' })
export class ProjectView {
  private readonly projects = inject(GetProjectService);

  load(id: string) {
    return this.projects.get(id, ['active', 'frontend'], 'trace-42');
  }
}
```

Subscribe to the returned Observable or use the async pipe to start the request.

For `id = "A/B"` the request is

```http
GET /v1/projects/A%2FB?tag=active&tag=frontend HTTP/1.1
Host: api.example.com
X-Trace: trace-42
```

## Typed requests and Vitest

Add `--typed` to emit TypeScript request and response types. Add `--vitest` to generate Vitest tests using `provideHttpClient()` and `provideHttpClientTesting()`. These switches are independent. Use an Angular test environment that initializes TestBed, such as the Angular CLI Vitest setup.

```sh
npx swagger-to-angular -i node_modules/swagger-to-angular/examples/projects.yaml -o src/api --typed --vitest
```

For the update operation the service file exports these types alongside `UpdateProjectService`.

```ts
export type UpdateProjectRequest = { "name": string; "archived"?: boolean };
export type UpdateProjectResponse = { "name": string; "archived"?: boolean };
```

Calling `service.patch('42', { name: 'Roadmap' })` returns an `Observable<UpdateProjectResponse>`. Omitting `name` or passing a number for `archived` fails type checking. Required bodies and inherited parameters are enforced only when you choose `--typed`.

### Prevent stale files in CI

Use the same options for generation and verification. For a committed `api.yaml`, the following commands list the expected files and then check what is on disk.

```sh
npx swagger-to-angular -i api.yaml -o src/api --typed --dry-run
npx swagger-to-angular -i api.yaml -o src/api --typed --check
```

Both commands leave the working tree unchanged. `--check` ignores CRLF differences and extra files, and exits with status 1 when an expected file is missing or stale. To target a staging server, include the same `--base-url https://staging.example.com/v1` in both generation and verification.

### Catch removed operations

Use one output directory per API. Opt into tracking by generating the current contract with `--manifest` **before** deleting or renaming an operation. Commit the generated files and `.swagger-to-angular.json` together.

```sh
npx swagger-to-angular -i api.yaml -o src/api --typed --vitest --manifest
npx swagger-to-angular -i api.yaml -o src/api --typed --vitest --check-strict
```

Strict verification is read-only and exits with 1 on missing, changed or obsolete outputs. If old services remain, both tracking and strict verification list them for manual review. Move or remove obsolete files yourself, then regenerate with `--manifest`. The generator never deletes files. Extra files outside the manifest are ignored.

## CLI

A standard install supports JSON and YAML (`.yaml` or `.yml`).

**JSON only.** Starting with 1.4.0, the generator loads `js-yaml` only when reading YAML. To run it with Node alone, install the package with `--omit=optional` and try [books.json](./examples/books.json). Use a separate tools directory because npm applies the flag to the whole project.

| Option | Meaning |
| --- | --- |
| `-i`, `--input` | Required local `.json`, `.yaml` or `.yml` file |
| `-o`, `--output` | Required destination. Missing directories are created |
| `-t`, `--test` | Generate Angular HTTP tests using Jasmine-compatible globals |
| `--typed` | Infer TypeScript models and enforce required body and inherited arguments |
| `--vitest` | Generate Vitest tests. Implies `-t` |
| `--base-url` | Override servers with a URL or path without a query or fragment |
| `--dry-run` | List files without writing |
| `--check` | Verify existing files without writing |
| `--manifest` | Record generated file names. Combine with `--check` for strict verification |
| `--check-strict` | Check files against the contract and the previous manifest without writing |
| `-v`, `--version` | Show the generator version |
| `-h`, `--help` | Print help |

Use a dedicated directory and review changes in version control. **Existing generated file names are overwritten**, including edits made by hand. Unrelated or obsolete files are left in place. Invalid input, unresolved operation references and file collisions return a nonzero exit code.

## How inputs map to services

- A valid `operationId` such as `GetProject` becomes the named export `GetProjectService`. An absent ID uses the HTTP verb and path. Invalid identifier characters become underscores.
- Arguments follow operation parameter order. Inherited path-item parameters follow, except those overridden by name and location. The OpenAPI request body comes last. Pass `undefined` to skip an optional position before later arguments.
- For [books.json](./examples/books.json), `LookUpService (an injected instance)` exposes `get(limit, include, cached, isbn)`. The inherited `isbn` goes into the URL. The `include` list uses Swagger CSV encoding.
- The first server at operation, path or document level wins. Variables use defaults. Swagger uses the first declared scheme, a protocol-relative address when only the host is set, or a relative path without a host.
- Use Angular HTTP interceptors for auth, retries and app-specific configuration. The CLI never needs your API keys.

## Scope of 1.x

The tested inputs cover Swagger 2.0 and OpenAPI 3.0/3.1, JSON bodies, scalar paths and headers, common array query styles, and local JSON Pointer references for routes, parameters and request bodies. Supported verbs are GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS and TRACE. Browser restrictions still apply to TRACE.

In typed mode, exported models describe common JSON bodies and success responses. They do not validate runtime data. The generator represents recursive edges, deeply nested types and unsupported schema shapes as `unknown`. Multiple documented success types form a union, with `void` for 204 or 205. TypeScript represents `oneOf` and `anyOf` as unions without enforcing exclusivity.

Bundle external references into one document first. This tool does not validate the full specification, configure authentication, handle cookie parameters, or implement every media type and serialization style. Review multipart files, nested objects and non-JSON responses manually.

With `-t` alone, generated tests use `HttpClientTestingModule` for compatibility with existing Angular setups. The integration suite runs them through Vitest with Angular TestBed and also runs the Angular compiler with strict dependency checks.

## Development

Use Node.js 24.15+ within the 24.x line or Node.js 26 and npm.

```sh
npm ci --ignore-scripts
npm test
npm run test:pack
```

The last command installs the npm tarball into an empty directory, runs the installed CLI and checks the output. The transport tests exercise real GET and PATCH requests and a 404 response on a temporary loopback HTTP server. They make no calls to the example hosts.

[Changelog](./CHANGELOG.md) · [Report an issue](https://github.com/D2ubleAA/swagger-to-angular/issues) · [AlexGF](https://github.com/D2ubleAA) · [ISC](./LICENSE)

---

If you got to skip an afternoon of writing services by hand, you can buy me a coffee. ☕

[![Sponsor Alex on GitHub](https://raw.githubusercontent.com/D2ubleAA/D2ubleAA/main/assets/sponsor.svg)](https://github.com/sponsors/D2ubleAA)
