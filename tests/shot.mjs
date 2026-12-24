// Takes pictures for the eye: node tests/shot.mjs base out "path|name|WxH|javascript;waitMs" ...
import { createRequire } from 'node:module';
const { chromium } = createRequire(`${process.env.PW_DIR}/`)('playwright');
const [base, out, ...shots] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const s of shots) {
  const [path, name, size, js = '', wait = '1500'] = s.split('|'), [width, height] = size.split('x').map(Number);
  const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => console.log(name, 'ERROR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.text().slice(0, 200)));
  await p.goto(base + path); await p.waitForTimeout(1500); if (js) await p.evaluate(js); await p.waitForTimeout(Number(wait));
  await p.screenshot({ path: `${out}/${name}.png` }); await p.close();
}
await b.close();
