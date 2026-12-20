# Zhylon API References

Statische Seite mit den API-Referenzen aller Zhylon-Produkte, dargestellt mit
[Scalar](https://github.com/scalar/scalar). Kein Build: Das Repo selbst ist die fertige Seite.

Die `openapi.json`-Dateien entstehen in den Produkten und werden vorerst von Hand hierher kopiert.

> `cloud/v2/openapi.json` ist noch eine **Beispieldatei**, nicht die echte API von Zhylon Cloud.

## Lokal starten

Benötigt Node.js 22 oder neuer.

```bash
npm install
npm run dev      # http://localhost:8080
npm run check    # prüft products.json und alle openapi.json
```

Anderer Port: `PORT=3000 npm run dev`. Vom Handy im selben Netz: `HOST=0.0.0.0 npm run dev`.

## Aufbau

| Datei                               | Zweck                                                               |
|-------------------------------------|---------------------------------------------------------------------|
| `products.json`                     | Liste aller Produkte, daraus entstehen Übersicht und Produktwechsel |
| `index.html`                        | Produktübersicht                                                    |
| `<produkt>/<version>/index.html`    | Produktseite, in jedem Ordner identisch                             |
| `<produkt>/<version>/openapi.json`  | Daten aus dem Produkt                                               |
| `assets/app.js`                     | Kopfzeile, Theme und die einzige Scalar-Konfiguration               |
| `assets/app.css`                    | Design-Tokens aus DESIGN.md (DECISION-013), auf Scalar übertragen   |
| `assets/scalar.js`, `assets/fonts/` | Kopien aus npm-Paketen, nicht von Hand ändern                       |

## openapi.json austauschen

1. Datei aus dem Produkt über die vorhandene kopieren, z. B. nach `cloud/v2/openapi.json`.
2. `npm run check` ausführen.

Die Prüfung warnt, solange eine Datei noch als Beispiel markiert ist (`info.x-zhylon-example`).

## Neues Produkt oder neue Version

1. Ordner anlegen und die Produktseite unverändert kopieren:
   ```bash
   mkdir -p captcha/v3
   cp cloud/v2/index.html captcha/v3/
   ```
2. `openapi.json` in den Ordner legen.
3. Eintrag in `products.json` ergänzen. Jede Version ist ein eigener Eintrag:
   ```json
   {
     "name": "Zhylon Captcha",
     "path": "captcha/v3",
     "version": "v3",
     "accent": "captcha",
     "guides": "https://example.com/guides"
   }
   ```
4. `npm run check` ausführen.

`guides` ist optional. `accent` ist der Name einer Akzentfarbe aus `assets/app.css`: `umbrella`
(Dachmarke, auch Cloud), `sitealarm`, `captcha` oder `realtime`. Eine neue Farbe zuerst in DESIGN.md
aufnehmen, dann in `assets/app.css` als `[data-product="…"]` ergänzen.

Der Pfad muss genau zwei Ebenen haben (`produkt/version`), weil die Produktseiten `../../assets/` laden.

## Scalar aktualisieren

```bash
npm install --save-dev --save-exact @scalar/api-reference@<version>
npm run assets   # kopiert Bundle, Schriften und Lizenzen nach assets/, erzeugt THIRD-PARTY-LICENSES.md
```

Danach im Browser prüfen:

- Übersicht, Produktwechsel, Suche, Direktlink auf einen Endpunkt
- Hell und dunkel, auch das Umschalten auf einer Produktseite, sowie die mobile Ansicht
- Netzwerk-Tab: beim Laden keine Anfragen an fremde Server
- Ask AI, MCP und Entwicklerleiste sind weiterhin aus

Schlägt etwas davon fehl, zuerst `SCALAR_CONFIG` in `assets/app.js` mit dem Changelog von Scalar vergleichen.

## Gut zu wissen

- „Test Request“ schickt Anfragen direkt aus dem Browser an die API, ohne den Proxy von Scalar.
  Die API muss dafür CORS für diese Seite erlauben.
- In der Suche wählt Enter erst nach „Pfeil runter“ einen Treffer aus. Das ist das Verhalten von Scalar.

## License

Der Code steht unter der [MIT-Lizenz](LICENSE.md). Für die mitgelieferten Fremddateien (Scalar, Schriften)
gelten deren eigene Lizenzen, siehe [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md). Die Datei wird von
`npm run assets` erzeugt, nicht von Hand ändern.

The Zhylon name, product names and logos are not covered by the MIT license.
