/*
 * Shared by the overview and every product page: theme, header, product list
 * and the one and only Scalar configuration.
 *
 * Loaded without defer in <head>, so the saved theme applies before first paint.
 */
(() => {
    'use strict';

    const SITE_ROOT = new URL('../', document.currentScript.src);
    const THEME_KEY = 'zh-theme';
    const html = document.documentElement;

    const SCALAR_CONFIG = {
        // Turned off on purpose
        agent: { disabled: true },
        mcp: { disabled: true },
        hideOpenInAiLinks: true,
        telemetry: false,
        showDeveloperTools: 'never',
        withDefaultFonts: false,
        hideClientButton: true,
        // Empty = "Test request" talks to the API directly, never through proxy.scalar.com
        proxyUrl: '',

        // Colors and fonts come from app.css, the theme toggle from our header
        theme: 'none',
        hideDarkModeToggle: true,
    };

    /* ---------- Theme ---------- */

    function readTheme() {
        try {
            return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
        } catch {
            return 'light';
        }
    }

    function setTheme(theme) {
        html.dataset.bsTheme = theme;
        try {
            localStorage.setItem(THEME_KEY, theme);
        } catch { /* storage blocked: theme lasts for this page only */ }
        syncScalarTheme();
    }

    html.dataset.bsTheme = readTheme();

    /* ---------- Products ---------- */

    const productUrl = (product) => new URL(`${product.path}/`, SITE_ROOT);

    const isCurrent = (product) =>
        productUrl(product).pathname === location.pathname.replace(/index\.html$/, '');

    async function loadProducts() {
        const response = await fetch(new URL('products.json', SITE_ROOT), { cache: 'no-cache' });
        if (!response.ok) throw new Error(`products.json: HTTP ${response.status}`);
        return response.json();
    }

    /* ---------- DOM ---------- */

    function el(tag, props = {}, ...children) {
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
        node.append(...children);
        return node;
    }

    // Bootstrap Icons (MIT): moon, sun, chevron-down
    const ICONS = {
        moon: 'M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278M4.858 1.311A7.27 7.27 0 0 0 1.025 7.71c0 4.02 3.279 7.276 7.319 7.276a7.32 7.32 0 0 0 5.205-2.162q-.506.063-1.029.063c-4.61 0-8.343-3.714-8.343-8.29 0-1.167.242-2.278.681-3.286',
        sun: 'M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6m0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708',
        chevron: 'M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708',
    };

    function icon(name) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        for (const [key, value] of Object.entries({ viewBox: '0 0 16 16', width: 16, height: 16, fill: 'currentColor', 'aria-hidden': 'true' })) {
            svg.setAttribute(key, value);
        }
        path.setAttribute('d', ICONS[name]);
        svg.append(path);
        return svg;
    }

    function themeToggle() {
        const button = el('button', { type: 'button', class: 'zy-icon-btn' });
        const render = () => {
            const dark = html.dataset.bsTheme === 'dark';
            button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
            button.replaceChildren(icon(dark ? 'sun' : 'moon'));
        };
        button.addEventListener('click', () => {
            setTheme(html.dataset.bsTheme === 'dark' ? 'light' : 'dark');
            render();
        });
        render();
        return button;
    }

    const versionBadge = (product) => el('span', { class: 'zy-version' }, product.version);

    function productSwitch(products, current) {
        const menu = el('details', { class: 'zy-switch' },
            el('summary', {},
                el('span', { class: 'zy-switch-label' }, current ? current.name : 'Products'),
                ...(current ? [versionBadge(current)] : []),
                icon('chevron')),
            el('nav', { 'aria-label': 'Products' }, ...products.map((product) =>
                el('a', {
                    href: productUrl(product).href,
                    'data-product': product.accent,
                    ...(product === current ? { 'aria-current': 'page' } : {}),
                }, el('span', {}, product.name), versionBadge(product)))));

        document.addEventListener('click', (event) => {
            if (!menu.contains(event.target)) menu.open = false;
        });
        menu.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && menu.open) {
                menu.open = false;
                menu.querySelector('summary').focus();
            }
        });
        return menu;
    }

    function header(products, current) {
        return el('header', { class: 'zy-header' },
            el('a', { class: 'zy-brand', href: SITE_ROOT.href, 'aria-label': 'Zhylon API References' },
                'Zhylon', el('span', {}, 'API')),
            ...(products.length ? [productSwitch(products, current)] : []),
            el('div', { class: 'zy-header-end' },
                ...(current?.guides ? [el('a', { class: 'zy-header-link', href: current.guides }, 'Guides')] : []),
                themeToggle()));
    }

    function card(product) {
        return el('article', { class: 'zy-card', 'data-product': product.accent },
            el('h2', {},
                el('a', { href: productUrl(product).href }, product.name),
                versionBadge(product)),
            el('p', { class: 'zy-card-links' },
                el('span', { 'aria-hidden': 'true' }, 'API reference'),
                ...(product.guides ? [el('a', { href: product.guides }, 'Guides')] : [])));
    }

    const errorMessage = (text) => el('p', { class: 'zy-error', role: 'alert' }, text);

    /* ---------- Scalar ---------- */

    // Scalar reads forceDarkModeState only once, at mount. Later it would also rewrite
    // the class when the system theme changes, so we keep the class in sync ourselves.
    function syncScalarTheme() {
        const dark = html.dataset.bsTheme === 'dark';
        document.body.classList.toggle('dark-mode', dark);
        document.body.classList.toggle('light-mode', !dark);
    }

    function mountReference(target) {
        if (!window.Scalar) {
            target.append(errorMessage('assets/scalar.js is missing. Run "npm run assets".'));
            return;
        }
        window.Scalar.createApiReference(target, {
            ...SCALAR_CONFIG,
            url: new URL('openapi.json', location.href).href,
            forceDarkModeState: html.dataset.bsTheme,
        });
        syncScalarTheme();
        new MutationObserver(syncScalarTheme).observe(document.body, { attributeFilter: ['class'] });
    }

    /* ---------- Start ---------- */

    document.addEventListener('DOMContentLoaded', async () => {
        const list = document.getElementById('products');
        const target = document.getElementById('reference');

        let products = [];
        try {
            products = await loadProducts();
        } catch (error) {
            console.error(error);
            list?.append(errorMessage('The product list could not be loaded.'));
        }

        const current = products.find(isCurrent);
        if (current) {
            html.dataset.product = current.accent;
            document.title = `${current.name} API ${current.version}`;
        }

        document.body.prepend(header(products, current));
        list?.append(...products.map(card));
        if (target) mountReference(target);
    });
})();
