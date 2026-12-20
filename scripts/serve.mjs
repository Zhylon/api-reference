// Local preview: plain static file server for public/, without caching.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST ?? '127.0.0.1';

const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.woff2': 'font/woff2',
};

const server = createServer(async (request, response) => {
    const fail = (status, text) => response.writeHead(status, { 'Content-Type': 'text/plain' }).end(text);
    try {
        const { pathname, search } = new URL(request.url, 'http://localhost');
        let file = normalize(join(root, decodeURIComponent(pathname)));
        if (!file.startsWith(root) || file.slice(root.length).split(sep).some((part) => part.startsWith('.'))) {
            return fail(404, 'Not found');
        }
        if ((await stat(file)).isDirectory()) {
            if (!pathname.endsWith('/')) {
                return response.writeHead(301, { Location: `${pathname.replace(/^\/+/, '/')}/${search}` }).end();
            }
            file = join(file, 'index.html');
            await stat(file);
        }
        response.writeHead(200, {
            'Content-Type': types[extname(file)] ?? 'application/octet-stream',
            'Cache-Control': 'no-store',
        });
        createReadStream(file).pipe(response);
    } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return fail(404, 'Not found');
        console.error(error);
        fail(400, 'Bad request');
    }
});

server.listen(port, host, () => console.log(`Preview: http://${host === '127.0.0.1' ? 'localhost' : host}:${port}/`));
