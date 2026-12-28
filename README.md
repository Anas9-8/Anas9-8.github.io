<a href="https://anas9-8.github.io/"><img src="og.jpg" width="100%" alt="A modern building by the river in the evening with six lit windows"></a>

# Portfolio of Anas Haj Naeif

**[Open the site](https://anas9-8.github.io/)** (German and English)

> [!IMPORTANT]
> **These are working programs, not only 3D pictures.**
> Open a project, scroll below the 3D room, enter your own data and get a result. No sign-up.
> **[▶ Try the projects](https://anas9-8.github.io/#projekte)**

A building with seven windows. Behind each one is the room of one project. In every room you can change the input, follow it from station to station, see the real result of the project's own rules, and set the light yourself.

| Room | Question | Where the answer comes from | Code |
|---|---|---|---|
| [Invoice intake](https://anas9-8.github.io/rechnungen/) | Which invoice is forged? | the nine rules of the UiPath and n8n process, live in the browser | [repository](https://github.com/Anas9-8/invoice-intake-automation) |
| [Virtual Lab](https://anas9-8.github.io/labor/) | Where is the DNA? | reads protocol text live in the browser with fixed words | [labor/](labor) |
| [ARIA](https://anas9-8.github.io/aria/) | May this analyser measure today? | quality rules, calculated live in the browser | [repository](https://github.com/Anas9-8/ARIA-Automated-Root-cause-Intelligence-for-Analytical-Laboratories) |
| [Document Agent](https://anas9-8.github.io/dokumente/) | How does the AI know that? | recorded real answers of a local language model, labelled; number check and version search live | [repository](https://github.com/Anas9-8/sovereign-document-agent) |
| [biosamples-mcp](https://anas9-8.github.io/biosamples/) | What is in this tube? | reads the sentence live in the browser, archive numbers are recorded and labelled | [repository](https://github.com/Anas9-8/biosamples-mcp) |
| [HealthAlliance](https://anas9-8.github.io/healthalliance/) | Who gets the first call? | the trained model with 100 trees, live in the browser | [repository](https://github.com/Anas9-8/HealthAlliance-DataSpace-MLOps) |
| [Plan to Package](https://anas9-8.github.io/plan-to-package/) | Does the folder match the plan? | ten rules compare a data management plan with the files, live in the browser; one example is real public data | [plan-to-package/](plan-to-package) |

## Run it

Plain HTML, CSS and JavaScript, no build step: `python -m http.server 8000`, then open http://localhost:8000.

- `npm test` checks that the rules in the browser give the same results as the original projects.
- `tests/browser.mjs` checks every page in a real browser: every station, light, camera, wrong inputs, missing data, keyboard, phone width, no 3D, both languages. It needs Playwright.
- `tools/bpmn.mjs` writes the blueprints of all projects as BPMN 2.0 files and pictures, in German and English.

## Files and folders

```text
index.html, home.js, house.js   the start page and its building
aria/ … rechnungen/             one folder for each project page
assets/lab.js                   room, light, camera and reflections
assets/photo.js                 lets the picture develop like a photograph when nothing moves
assets/tour.js                  stations, map, light switches, reading aloud
assets/rooms/                   the rooms and the building with their calculated light
```

## How the rooms are made

Rooms, furniture and tools are built in Blender. Sun, evening sky, ceiling light and lamps are calculated one by one and stored as pictures. The browser adds them up live, so light and reflections change together. Phones get smaller pictures.

## Limits

- All people, companies, documents and measurements in the examples are invented, except the public research records shown by biosamples-mcp, the TREC tables in Plan to Package and the public training data of HealthAlliance.
- Nothing here is in productive or clinical use.

Built with the help of AI tools. 3D: three.js and meshoptimizer (MIT), Blender, surfaces and light from Poly Haven (CC0). Window view of Plan to Package: photos of Heidelberg from Wikimedia Commons by salomon10 (evening, CC BY 2.0) and Stephan van Helden (day, CC BY-SA 4.0), adjusted. Font: Archivo (OFL).
