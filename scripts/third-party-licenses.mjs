// Builds public/THIRD-PARTY-LICENSES.md from the license files of the installed npm packages.
// The source map of the Scalar bundle tells which packages are inside scalar.js.
import { readdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const modules = new URL('node_modules/', root);
const SCALAR = '@scalar/api-reference';

const FONTS = [
    { title: 'Inter', name: '@fontsource-variable/inter', prefix: 'fonts/inter-' },
    { title: 'DM Mono', name: '@fontsource/dm-mono', prefix: 'fonts/dm-mono-' },
];

const ICONS = { title: 'Bootstrap Icons', name: 'bootstrap-icons', usage: 'Icons in `assets/app.js`: moon, sun, chevron-down' };

// Icons that Scalar copied into its own code, so the source map does not show where they come from.
const SCALAR_ICONS = [
    { title: 'Phosphor Icons', name: '@phosphor-icons/vue', usage: 'Basis of the icons in `@scalar/icons`' },
    {
        // Not installed, because it would pull in several hundred packages. The license file is a copy from npm.
        title: 'Lobe Icons',
        name: '@lobehub/icons',
        usage: 'Grok icon',
        copy: { version: '6.21.0', license: 'MIT', file: 'public/assets/lobe-icons.LICENSE.txt' },
    },
];

const readText = async (path) => (await readFile(new URL(path, modules), 'utf8')).replaceAll('\r\n', '\n').trimEnd();
const readPackage = async (path) => JSON.parse(await readFile(new URL(`${path}/package.json`, modules), 'utf8'));
const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** License and notice texts in a package folder. */
async function readTexts(path) {
    const names = (await readdir(new URL(`${path}/`, modules))).sort(byName);
    const read = (pattern) => Promise.all(names.filter((name) => pattern.test(name)).map((name) => readText(`${path}/${name}`)));
    return {
        licenses: await read(/^(licen[cs]e|copying)([.-]|$)/i),
        notices: await read(/^(notice|third[-_]party|copyright)/i),
    };
}

/** All installed packages: name -> [{ path, version, license }]. */
async function readInstalled() {
    const { packages } = JSON.parse(await readFile(new URL('package-lock.json', root), 'utf8'));
    const installed = new Map();
    for (const [key, { version, license, optional }] of Object.entries(packages)) {
        if (!key.startsWith('node_modules/') || optional) continue;
        const path = key.slice('node_modules/'.length);
        const name = path.split('node_modules/').at(-1);
        installed.set(name, [...(installed.get(name) ?? []), { path, version, license }]);
    }
    return installed;
}

/** Packages inside scalar.js: name -> set of versions. */
async function readBundled(installed) {
    const { sources } = JSON.parse(await readText(`${SCALAR}/dist/browser/standalone.js.map`));
    const bundled = new Map();
    const add = (name, version) => bundled.set(name, (bundled.get(name) ?? new Set()).add(version));

    for (const source of sources) {
        const external = source.match(/\/\.pnpm\/([^/]+)\/node_modules\/((?:@[^/]+\/)?[^/]+)\//);
        const internal = source.match(/^(?:\.\.\/){3}([^./][^/]*)\//);
        if (external) {
            const [, folder, name] = external;
            add(name, folder.slice(name.length + 1).split(/[_(]/)[0]);
        } else if (internal && installed.has(`@scalar/${internal[1]}`)) {
            const name = `@scalar/${internal[1]}`;
            add(name, installed.get(name)[0].version);
        } else if (!source.startsWith('../../src/')) {
            throw new Error(`Cannot tell which package this bundled file belongs to: ${source}`);
        }
    }

    // Tailwind is part of the bundled CSS, which the source map does not cover.
    const tailwind = (await readText(`${SCALAR}/dist/browser/standalone.js`)).match(/tailwindcss v([\d.]+)/);
    if (tailwind) add('tailwindcss', tailwind[1]);
    return bundled;
}

const repositoryOf = ({ repository }) =>
    (repository?.url ?? repository ?? '').replace(/^git\+/, '').replace(/\.git$/, '');

/** License text of another package from the same repository, for packages published without one. */
async function readSiblingLicenses(path, installed) {
    const own = await readPackage(path);
    if (!repositoryOf(own)) return [];
    for (const candidate of [...installed.values()].flat()) {
        if (candidate.path === path || candidate.license !== own.license) continue;
        if (repositoryOf(await readPackage(candidate.path)) !== repositoryOf(own)) continue;
        const { licenses } = await readTexts(candidate.path);
        if (licenses.length) return licenses;
    }
    return [];
}

function block(text) {
    const longest = Math.max(2, ...(text.match(/`{3,}/g) ?? []).map((run) => run.length));
    const fence = '`'.repeat(longest + 1);
    return `${fence}text\n${text}\n${fence}\n`;
}

/** `assetFiles` are the copied files, relative to public/assets/. Returns the packages without a license text. */
export async function writeThirdPartyLicenses(assetFiles) {
    const installed = await readInstalled();
    const bundled = await readBundled(installed);
    const scalar = await readPackage(SCALAR);
    const scalarTexts = await readTexts(SCALAR);
    if (!scalarTexts.licenses.length) throw new Error(`${SCALAR} has no license file.`);

    const groups = new Map(); // license text -> packages
    const notices = [];
    const missing = [];
    for (const [name, versions] of [...bundled].sort(([a], [b]) => byName(a, b))) {
        const label = `\`${name}\` ${[...versions].sort(byName).join(', ')}`;
        const copies = installed.get(name);
        if (!copies) {
            // Code that Scalar ships itself is covered by its own notices.
            if (!scalarTexts.notices.some((text) => text.includes(name))) missing.push(label);
            continue;
        }
        const { path, license } = copies.find(({ version }) => versions.has(version)) ?? copies[0];
        const texts = await readTexts(path);
        const licenses = texts.licenses.length ? texts.licenses : await readSiblingLicenses(path, installed);
        if (!licenses.length) missing.push(label);
        for (const text of licenses) groups.set(text, [...(groups.get(text) ?? []), `${label} (${license})`]);
        for (const text of texts.notices) notices.push({ name, text });
    }

    const parts = [
        `# Third-Party Licenses

<!-- Generated by "npm run assets". Do not edit by hand. -->

This repository includes the third-party files and icons listed below. They are not covered by the license in
[LICENSE.md](../LICENSE.md), but by their own licenses. All license texts come from the npm packages.
`,
        `## Scalar API Reference

- Package: \`${SCALAR}\` ${scalar.version}
- License: ${scalar.license}
- File: \`assets/scalar.js\`
`,
        ...scalarTexts.licenses.map(block),
        ...scalarTexts.notices.flatMap((text) => ['### Third-party notices shipped with Scalar\n', block(text)]),
    ];

    for (const { title, name, prefix } of FONTS) {
        const { version, license } = await readPackage(name);
        const { licenses } = await readTexts(name);
        if (!licenses.length) throw new Error(`${name} has no license file.`);
        const files = assetFiles.filter((file) => file.startsWith(prefix) && file.endsWith('.woff2'));
        parts.push(
            `## ${title}\n\n- Package: \`${name}\` ${version}\n- License: ${license}\n- Files:\n${files.map((file) => `  - \`assets/${file}\``).join('\n')}\n`,
            ...licenses.map(block),
        );
    }

    const icons = await readPackage(ICONS.name);
    const iconTexts = await readTexts(ICONS.name);
    if (!iconTexts.licenses.length) throw new Error(`${ICONS.name} has no license file.`);
    parts.push(
        `## ${ICONS.title}\n\n- Package: \`${ICONS.name}\` ${icons.version}\n- License: ${icons.license}\n- ${ICONS.usage}\n`,
        ...iconTexts.licenses.map(block),
    );

    parts.push(`## Libraries bundled in Scalar

\`assets/scalar.js\` contains code from the packages below. The versions are those in the bundle. If another
version is installed, the license text comes from the installed one. Packages published without a license file
are listed with the text of another package from the same repository.
`);
    for (const [text, packages] of groups) {
        parts.push(`${packages.map((entry) => `- ${entry}`).join('\n')}\n`, block(text));
    }
    for (const { name, text } of notices) parts.push(`### Notices shipped with ${name}\n`, block(text));
    for (const { title, name, usage, copy } of SCALAR_ICONS) {
        const { version, license } = copy ?? (await readPackage(name));
        const licenses = copy
            ? [(await readFile(new URL(copy.file, root), 'utf8')).trimEnd()]
            : (await readTexts(name)).licenses;
        if (!licenses.length) throw new Error(`${name} has no license file.`);
        parts.push(
            `### ${title}\n\n- Package: \`${name}\` ${version}\n- License: ${license}\n- Used in Scalar: ${usage}\n`,
            ...licenses.map(block),
        );
    }
    if (missing.length) {
        parts.push(`### Without a license text\n\n${missing.map((entry) => `- ${entry}`).join('\n')}\n`);
    }

    await writeFile(new URL('public/THIRD-PARTY-LICENSES.md', root), parts.join('\n'));
    return missing;
}
