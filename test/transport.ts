import { createServer } from 'node:http';
import { once } from 'node:events';
import { expect, test } from 'vitest';
import { GetProjectService } from './GetProject.service';
import { UpdateProjectService } from './UpdateProject.service';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

// Exercise the real transport. All requests are redirected to an ephemeral
// loopback port before leaving the client.
test('sends and receives JSON over HTTP, including a non-2xx response', async () => {
  const events: Array<{ method?: string; url?: string; trace?: string | string[]; body: string }> = [];
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    events.push({ method: req.method, url: req.url, body, trace: req.headers['x-trace'] });
    res.writeHead(req.url?.endsWith('/missing') ? 404 : 200, { 'Content-Type': 'application/json' });
    res.end(body || '{"name":"Project"}');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No test port');
  const local = (url: string) => {
    const target = new URL(url);
    expect(target.origin).toBe('https://api.example.com');
    return 'http://127.0.0.1:' + address.port + target.pathname + target.search;
  };
  TestBed.configureTestingModule({
    providers: [provideHttpClient(withFetch(), withInterceptors([
      (req, next) => next(req.clone({ url: local(req.url) }))
    ]))]
  });
  const get = (...args: Parameters<GetProjectService['get']>) =>
    firstValueFrom(TestBed.inject(GetProjectService).get(...args));
  const patch = (...args: Parameters<UpdateProjectService['patch']>) =>
    firstValueFrom(TestBed.inject(UpdateProjectService).patch(...args));
  try {
    expect(await get('a/b', ['one', 'a+ñ'], 'trace')).toEqual({ name: 'Project' });
    expect(events[0]).toMatchObject({
      method: 'GET', url: '/v1/projects/a%2Fb?tag=one&tag=a%2B%C3%B1', trace: 'trace'
    });
    const data = { name: 'Edición', archived: false };
    expect(await patch('42', data)).toEqual(data);
    expect(events[1].method).toBe('PATCH');
    expect(JSON.parse(events[1].body)).toEqual(data);
    await expect(get('missing')).rejects.toMatchObject({ status: 404 });
    expect(events).toHaveLength(3);
  } finally {
    server.close();
    server.closeAllConnections();
    await once(server, 'close');
  }
});
