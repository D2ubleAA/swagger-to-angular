# swagger-to-angular

[![npm version](https://img.shields.io/npm/v/swagger-to-angular)](https://www.npmjs.com/package/swagger-to-angular)
[![Tests](https://github.com/D2ubleAA/swagger-to-angular/actions/workflows/test.yml/badge.svg)](https://github.com/D2ubleAA/swagger-to-angular/actions/workflows/test.yml)
[![ISC license](https://img.shields.io/badge/license-ISC-blue.svg)](./LICENSE)

Turn a local **Swagger 2** or **OpenAPI 3** document into injectable Angular services that use HttpClient. Each operation gets its own file, named export and optional Angular test. The generated code runs without the generator.

## Try it in an Angular project

Use an Angular project with HttpClient configured. For standalone apps, register `provideHttpClient()` in your application providers.

```sh
npm install --save-dev swagger-to-angular@1.1.13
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

## CLI

| Option | Meaning |
| --- | --- |
| `-i`, `--input` | Required local `.json`, `.yaml` or `.yml` file |
| `-o`, `--output` | Required destination. Missing directories are created |
| `-t`, `--test` | Generate Angular HTTP tests using Jasmine-compatible globals |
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

Bundle external references into one document first. This tool does not validate the full specification, generate response models, configure authentication, handle cookie parameters, or implement every media type and serialization style. Review multipart files, nested objects and non-JSON responses manually.

Generated tests use `HttpClientTestingModule` for compatibility with existing Angular setups. The integration suite runs them through Vitest with Angular TestBed and also runs the Angular compiler with strict dependency checks.

## Development

Use Node.js 24.15+ within the 24.x line or Node.js 26 and npm.

```sh
npm ci --ignore-scripts
npm test
npm run test:pack
```

The last command installs the npm tarball into an empty directory, runs the installed CLI and checks the output. Integration tests make no calls to the example servers.

[Changelog](./CHANGELOG.md) · [Report an issue](https://github.com/D2ubleAA/swagger-to-angular/issues) · [AlexGF](https://github.com/D2ubleAA) · [ISC](./LICENSE)
