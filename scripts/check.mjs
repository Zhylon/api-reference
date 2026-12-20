// Checks products.json, the files of every product and every openapi.json.
import { existsSync } from 'node:fs';
import { glob, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Validator } from '@seriousme/openapi-schema-validator';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const errors = [];
const warnings = [];

/** JSON pointers of all local $refs that point nowhere. */
function brokenRefs(document) {
    const broken = new Set();
    const resolves = (ref) => {
        let node = document;
        for (const part of ref.slice(2).split('/')) {
            const key = decodeURIComponent(part).replaceAll('~1', '/').replaceAll('~0', '~');
            if (node === null || typeof node !== 'object' || !Object.hasOwn(node, key)) return false;
            node = node[key];
        }
        return true;
    };
    const walk = (node) => {
        if (node === null || typeof node !== 'object') return;
        if (typeof node.$ref === 'string' && node.$ref.startsWith('#/') && !resolves(node.$ref)) broken.add(node.$ref);
        Object.values(node).forEach(walk);
    };
    walk(document);
    return [...broken];
}

async function checkOpenApi(path) {
    let document;
    try {
        document = JSON.parse(await read(path));
    } catch (error) {
        errors.push(`${path}: not valid JSON (${error.message})`);
        return;
    }
    const result = await new Validator().validate(structuredClone(document));
    if (!result.valid) {
        const details = Array.isArray(result.errors)
            ? result.errors.slice(0, 10).map((e) => `\n    ${e.instancePath || '/'} ${e.message}`).join('')
            : ` ${result.errors}`;
        errors.push(`${path}: not a valid OpenAPI document${details}`);
    }
    for (const ref of brokenRefs(document)) errors.push(`${path}: broken $ref ${ref}`);
    if (document.info?.['x-zhylon-example']) warnings.push(`${path}: still the example file, not the real API`);
}

let products = [];
try {
    products = JSON.parse(await read('products.json'));
    if (!Array.isArray(products)) throw new Error('must be a list');
    if (!products.length) errors.push('products.json: has no entries');
} catch (error) {
    errors.push(`products.json: ${error.message}`);
    products = [];
}

const accents = new Set([...(await read('assets/app.css')).matchAll(/\[data-product="([^"]+)"\]/g)].map((m) => m[1]));
const paths = new Set();

for (const [index, product] of products.entries()) {
    const label = `products.json, entry ${index + 1} (${product?.name ?? 'no name'})`;
    for (const key of ['name', 'path', 'version', 'accent']) {
        if (typeof product?.[key] !== 'string' || !product[key].trim()) errors.push(`${label}: "${key}" is missing`);
    }
    if (product?.accent && !accents.has(product.accent)) {
        errors.push(`${label}: accent "${product.accent}" is not defined in assets/app.css (${[...accents].join(', ')})`);
    }
    if (product?.guides !== undefined && !/^https:\/\//.test(product.guides)) {
        errors.push(`${label}: "guides" must be an https:// URL`);
    }
    if (typeof product?.path !== 'string') continue;
    // Exactly two levels, because the product pages load ../../assets/
    if (!/^[a-z0-9-]+\/[a-z0-9][a-z0-9.-]*$/.test(product.path)) {
        errors.push(`${label}: path "${product.path}" must look like "cloud/v2"`);
        continue;
    }
    if (paths.has(product.path)) errors.push(`${label}: path "${product.path}" is used twice`);
    paths.add(product.path);
    for (const file of ['index.html', 'openapi.json']) {
        if (!existsSync(new URL(`${product.path}/${file}`, root))) errors.push(`${label}: ${product.path}/${file} is missing`);
    }
}

for (const file of ['assets/scalar.js', 'assets/app.js', 'assets/app.css']) {
    if (!existsSync(new URL(file, root))) errors.push(`${file} is missing`);
}

// Every openapi.json in the repo, also those missing in products.json
let count = 0;
for await (const entry of glob('**/openapi.json', { cwd: fileURLToPath(root), exclude: (name) => name === 'node_modules' })) {
    const path = entry.replaceAll('\\', '/');
    count++;
    if (!paths.has(dirname(path))) errors.push(`${path}: folder has no entry in products.json`);
    await checkOpenApi(path);
}

warnings.forEach((text) => console.warn(`Warning: ${text}`));
errors.forEach((text) => console.error(`Error: ${text}`));
if (errors.length) {
    console.error(`\n${errors.length} error(s).`);
    process.exit(1);
}
console.log(`OK: ${products.length} product entries, ${count} openapi.json checked.`);
