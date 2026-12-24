# Portfolio of Anas Haj Naeif

[![Five small machines on one laboratory table](og.jpg)](https://anas9-8.github.io/)

**[Open the site](https://anas9-8.github.io/)** (German and English)

Five projects from lab data to automation. Each one is a small 3D machine you can try: change the input, follow it through every step, and see the real result of the project's own rules.

| Demo | Where the answer comes from | Code |
|---|---|---|
| [ARIA](https://anas9-8.github.io/aria/) | six quality rules, calculated live in the browser | [repository](https://github.com/Anas9-8/ARIA-Automated-Root-cause-Intelligence-for-Analytical-Laboratories) |
| [biosamples-mcp](https://anas9-8.github.io/biosamples/) | text parser live in the browser, searches are recorded and labelled | [repository](https://github.com/Anas9-8/biosamples-mcp) |
| [HealthAlliance](https://anas9-8.github.io/healthalliance/) | the trained model with 100 trees, calculated live in the browser | [repository](https://github.com/Anas9-8/HealthAlliance-DataSpace-MLOps) |
| [Sovereign Document Agent](https://anas9-8.github.io/dokumente/) | recorded real answers of a local language model, labelled | [repository](https://github.com/Anas9-8/sovereign-document-agent) |
| [Formular-Eingang](https://anas9-8.github.io/formular/) | the nine rules of the UiPath robot, calculated live in the browser | [repository](https://github.com/Anas9-8/form-intake-automation) |

## Run it

Plain HTML, CSS and JavaScript, no build step: `python -m http.server 8000`, then open http://localhost:8000.

- `npm test` checks that the rules in the browser give the same results as the original projects.
- `tests/browser.mjs` checks every page in a real browser: inputs, wrong values, phone width, keyboard, missing data, no 3D. It needs Playwright.

## Limitations

- All people, companies, documents and measurements in the examples are invented, except the public research records shown by biosamples-mcp and the public training data of HealthAlliance.
- Nothing here is in productive or clinical use.

Built with the help of AI tools. 3D library: three.js (MIT). Font: Archivo (OFL).
