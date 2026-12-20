# Zhylon API References

The source of the API reference site for Zhylon products. It is a plain static site: each product has an
OpenAPI document, and [Scalar](https://github.com/scalar/scalar) renders it in the browser.

## Running it locally

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

The site is then available at http://localhost:8080.

## How it is organized

The website is everything in `public`. The rest of the repository is only needed for development.

Each product version has its own folder, such as `public/cloud/v2`, with an `index.html` and an `openapi.json`.
The overview page and the product menu are built from `public/products.json`.

Everything shared lives in `public/assets`: `app.js` contains the header, the theme switch and the Scalar
configuration, `app.css` the styling. Scalar and the fonts are served from there too, so the pages don't load
anything from a CDN.

## Deployment

Serve the `public` folder as the web root. There is no build step: Scalar and the fonts are part of the
repository, so the server needs neither Node.js nor `npm install`.

## Contributing

Found a mistake or have an idea? Open an issue or a pull request.

The `openapi.json` files come from the products themselves, so changes made here would be overwritten. If an
endpoint is described incorrectly, please open an issue instead.

Run `npm run check` before you submit a pull request. It validates `products.json` and all OpenAPI documents.

### Adding a product

Copy `public/cloud/v2/index.html` into a new `public/product/version` folder, add the `openapi.json` next to it and list the
product in `public/products.json`:

```json
{
  "name": "Zhylon Captcha",
  "path": "captcha/v3",
  "version": "v3",
  "accent": "captcha",
  "guides": "https://example.com/guides"
}
```

`accent` selects one of the product colors defined in `public/assets/app.css`. `guides` is an optional link to further
documentation.

### Updating Scalar or the fonts

Scalar and the fonts are copied from npm packages into `public/assets`. After updating a package, run `npm run assets` to copy the
new files and regenerate `public/THIRD-PARTY-LICENSES.md`.

## License

The code is available under the [MIT license](LICENSE.md). Scalar, the fonts and the icons have their own
licenses, which are listed in [THIRD-PARTY-LICENSES.md](public/THIRD-PARTY-LICENSES.md).

The Zhylon name, product names and logos are not covered by the MIT license.
