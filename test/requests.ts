import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { GetProjectService } from './GetProject.service';
import { UpdateProjectService } from './UpdateProject.service';
import { LookUpService } from './LookUp.service';
import { RemoveService } from './Remove.service';
import { SearchService } from './Search.service';

describe('HTTP contract', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('encodes path segments, repeated query values and headers', () => {
    const result = { name: 'Roadmap' };
    TestBed.inject(GetProjectService).get('a/ñ', ['a+b', 'x& y'], '42')
      .subscribe(value => expect(value).toEqual(result));
    const req = http.expectOne('https://api.example.com/v1/projects/a%2F%C3%B1?tag=a%2Bb&tag=x%26%20y');
    expect(req.request.headers.get('X-Trace')).toBe('42');
    req.flush(result);
  });

  it('omits absent values and propagates errors', () => {
    let status = 0;
    TestBed.inject(GetProjectService).get('42').subscribe({ error: e => status = e.status });
    const req = http.expectOne('https://api.example.com/v1/projects/42');
    expect(req.request.headers.has('X-Trace')).toBe(false);
    req.flush({}, { status: 404, statusText: 'Not Found' });
    expect(status).toBe(404);
  });

  it('sends the body as JSON', () => {
    const body = { name: 'New' };
    TestBed.inject(UpdateProjectService).patch('42', body).subscribe();
    const req = http.expectOne('https://api.example.com/v1/projects/42');
    expect(req.request.body).toEqual(body);
    expect(req.request.method).toBe('PATCH');
    req.flush(body);
  });

  it('preserves zero, false, array separators and inherited arguments', () => {
    TestBed.inject(LookUpService).get(0, ['a,b', 'c'], false, 'a b').subscribe();
    http.expectOne('https://library.example.com/api/books/a%20b?limit=0&include=a%2Cb,c&cached=false').flush({});
  });

  it('keeps DELETE bodies', () => {
    const body = { reason: 'duplicate' };
    TestBed.inject(RemoveService).delete(body, '123').subscribe();
    const req = http.expectOne('https://library.example.com/api/books/123');
    expect(req.request.body).toEqual(body);
    req.flush(null);
  });

  it('keeps object keys separate from headers and request bodies', () => {
    TestBed.inject(SearchService).post({ q: 'a/b' }, undefined, 'example').subscribe();
    const req = http.expectOne('/search?filter%5Bq%5D=a%2Fb');
    expect(req.request.headers.get('X-Api-Key')).toBe('example');
    expect(req.request.body).toBeNull();
    req.flush({});
  });
});
