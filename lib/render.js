'use strict';

const { quote, signature, request, fixture } = require('./request');

const base = `import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export const BASE_URL = new InjectionToken<string>('BaseService URL');

@Injectable({ providedIn: 'root' })
export class BaseService {
  protected baseUrl: string;

  constructor(
    @Inject(HttpClient) protected http: HttpClient,
    @Optional() @Inject(BASE_URL) baseUrl: string
  ) {
    this.baseUrl = baseUrl || '';
  }
}
`;

function service(op) {
  const { lines, body, headers } = request(op, 'this.baseUrl', true);
  const response = op.declarations ? '<' + op.name + 'Response>' : '';
  const options = headers ? ', { headers }' : '';
  if (['post', 'put', 'patch'].includes(op.method)) {
    lines.push(`return this.http.${op.method}${response}(url, ${body || 'null'}${options});`);
  } else if (body || op.method === 'trace') {
    const fields = [body && 'body: ' + body, headers && 'headers'].filter(Boolean);
    lines.push(`return this.http.request${response}('${op.method.toUpperCase()}', url, { ${fields.join(', ')} });`);
  } else {
    lines.push(`return this.http.${op.method}${response}(url${options});`);
  }
  return `import { Inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BaseService } from './base.service';

${op.declarations}@Injectable({ providedIn: 'root' })
export class ${op.name}Service extends BaseService {
  constructor(@Inject(HttpClient) http: HttpClient) {
    super(http, ${quote(op.base)});
  }

  ${op.method}(${signature(op.params, true)}) {
    ${lines.join('\n    ')}
  }
}
`;
}

function spec(op, vitest) {
  const { args, url } = fixture(op);
  const name = op.name + 'Service';
  const imports = vitest
    ? `import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';`
    : `import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';`;
  const setup = vitest
    ? `providers: [provideHttpClient(), provideHttpClientTesting(), ${name}]`
    : `imports: [HttpClientTestingModule],
      providers: [${name}]`;
  return `${imports}
import { ${name} } from './${op.name}.service';

describe('${name}', () => {
  let service: ${name};
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      ${setup}
    });
    service = TestBed.inject(${name});
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends ${op.method.toUpperCase()} to the configured endpoint', () => {
    service.${op.method}(${args}).subscribe();
    const req = http.expectOne(r => r.url.split('?')[0] === ${url});
    expect(req.request.method).toBe('${op.method.toUpperCase()}');
    req.flush({});
  });
});
`;
}

function render(operations, options) {
  const files = [['base.service.ts', base]];
  for (const op of operations) {
    files.push([op.name + '.service.ts', service(op)]);
    if (options.test) files.push([op.name + '.service.spec.ts', spec(op, options.vitest)]);
  }
  return files;
}

module.exports = { render };
