// Copies the Scalar bundle and the fonts from node_modules to public/assets/ and updates public/THIRD-PARTY-LICENSES.md.
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { writeThirdPartyLicenses } from './third-party-licenses.mjs';

const root = new URL('../', import.meta.url);
const modules = new URL('node_modules/', root);
const assets = new URL('public/assets/', root);

const files = {
    '@scalar/api-reference/dist/browser/standalone.js': 'scalar.js',
    '@scalar/api-reference/LICENSE': 'scalar.LICENSE.txt',
    '@scalar/api-reference/THIRD_PARTY_NOTICES': 'scalar.THIRD_PARTY_NOTICES.txt',
    '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2': 'fonts/inter-latin.woff2',
    '@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2': 'fonts/inter-latin-ext.woff2',
    '@fontsource-variable/inter/LICENSE': 'fonts/inter.LICENSE.txt',
    '@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2': 'fonts/dm-mono-latin-400.woff2',
    '@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2': 'fonts/dm-mono-latin-500.woff2',
    '@fontsource/dm-mono/files/dm-mono-latin-ext-400-normal.woff2': 'fonts/dm-mono-latin-ext-400.woff2',
    '@fontsource/dm-mono/files/dm-mono-latin-ext-500-normal.woff2': 'fonts/dm-mono-latin-ext-500.woff2',
    '@fontsource/dm-mono/LICENSE': 'fonts/dm-mono.LICENSE.txt',
};

await mkdir(new URL('fonts/', assets), { recursive: true });
for (const [from, to] of Object.entries(files)) {
    await copyFile(new URL(from, modules), new URL(to, assets));
}

const { version } = JSON.parse(await readFile(new URL('@scalar/api-reference/package.json', modules), 'utf8'));
console.log(`Copied ${Object.keys(files).length} files to public/assets/ (Scalar ${version}).`);

const missing = await writeThirdPartyLicenses(Object.values(files));
console.log('Updated public/THIRD-PARTY-LICENSES.md.');
if (missing.length) console.warn(`Warning: no license text found for ${missing.join(', ')}`);
