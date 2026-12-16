// node scripts/benchmarks/column-resize.mjs <base-commit>
// node column-resize.mjs <before-url> <after-url> '<resize handle CSS selector>'
// Set CHROME_PATH to the Chrome/Chromium executable if it isn't google-chrome.
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const [base, afterUrl, selector = '[data-id="c1"] .slick-resizable-handle'] = process.argv.slice(2);
if (!base) throw Error('Pass a base commit or two demo URLs and a resize handle selector.');
const dir = await mkdtemp(join(tmpdir(), 'column-resize-'));

async function fixture(label, revision) {
  const { build } = await import('esbuild');
  const entry = 'src/slick.grid.ts';
  await build({
    entryPoints: [entry],
    bundle: true,
    define: { IIFE_ONLY: 'false' },
    globalName: 'core',
    outfile: join(dir, label + '.js'),
    plugins: revision
      ? [
          {
            name: 'baseline',
            setup(builder) {
              builder.onLoad({ filter: /[\\/]slick\.(grid|interactions)\.ts$/ }, ({ path }) => ({
                contents: execFileSync('git', ['show', revision + ':' + relative(process.cwd(), path).replaceAll('\\', '/')]),
                loader: 'ts',
              }));
            },
          },
        ]
      : [],
  });
  const html = join(dir, label + '.html');
  await writeFile(
    html,
    `<!doctype html><link rel="stylesheet" href="theme.css">
    <div class="slickgrid-container"><div id="grid" style="width:980px;height:450px"></div></div>
    <script src="${label}.js"></script><script>
      const rows = Array.from({length:500}, (_,id)=>({id}));
      const columns = Array.from({length:9}, (_,i)=>({id:'c'+i, name:'Header '+i, field:'id', width:140}));
      new core.SlickGrid(document.querySelector('#grid'),rows,columns,{
        enableColumnReorder:false, showHeaderRow:true,
        pinning:{columns:{left:2,right:['c8']},rows:{top:[0,1,2],bottom:[498,499]}}
      });
    </script>`
  );
  return pathToFileURL(html).href;
}

let chrome;
try {
  let urls = [base, afterUrl];
  if (!afterUrl) {
    await copyFile('dist/styles/css/slick-alpine-theme.css', join(dir, 'theme.css'));
    urls = [await fixture('before', base), await fixture('after')];
  }

  // Drive Chrome through its private DevTools pipe, using the same tab for both builds.
  chrome = spawn(
    process.env.CHROME_PATH || 'google-chrome',
    ['--headless', '--disable-background-networking', '--remote-debugging-pipe', '--user-data-dir=' + join(dir, 'profile')],
    { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] }
  );
  await once(chrome, 'spawn');
  let id = 0,
    sessionId,
    buffer = '';
  const pending = new Map();
  chrome.stdio[4].setEncoding('utf8').on('data', (chunk) => {
    const messages = (buffer + chunk).split('\0');
    buffer = messages.pop();
    for (const message of messages) {
      const reply = JSON.parse(message);
      pending.get(reply.id)?.(reply);
      pending.delete(reply.id);
    }
  });
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Chrome timed out on ' + method)), 15000);
      pending.set(++id, (reply) => {
        clearTimeout(timeout);
        if (reply.error) reject(Error(reply.error.message));
        else resolve(reply.result);
      });
      chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }
  async function evaluate(expression) {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (reply.exceptionDetails) throw Error(reply.result.description);
    return reply.result.value;
  }
  console.log((await send('Browser.getVersion')).product);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Performance.enable');
  async function metrics() {
    return Object.fromEntries((await send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  }
  async function drag(url, rate) {
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await send('Page.navigate', { url });
    const query = 'document.querySelector(' + JSON.stringify(selector) + ')';
    for (let i = 0; i < 100; i++) {
      await delay(100);
      if (await evaluate("document.readyState==='complete' && !!" + query)) break;
    }
    await delay(250);
    const [x, y, width] = await evaluate(`(()=>{
      const handle=${query};
      const rect=handle.getBoundingClientRect();
      window.benchHeader=handle.closest('.slick-header-column');
      return [rect.x+rect.width/2,rect.y+rect.height/2,benchHeader.offsetWidth];
    })()`);
    await send('Emulation.setCPUThrottlingRate', { rate });
    const mouse = (type, dx) =>
      send('Input.dispatchMouseEvent', { type, x: x + dx, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
    await mouse('mousePressed', 0);
    const before = await metrics();
    // Sample inline widths without forcing layout. These are frame samples, not presented FPS.
    await evaluate(`(()=>{
      let last=benchHeader.style.width;
      window.changes=0;
      function sample(){
        const width=benchHeader.style.width;
        if(last!==width){changes++;last=width;}
        window.sampleId=requestAnimationFrame(sample);
      }
      sample();
    })()`);
    const moves = [];
    for (let i = 1; i <= 120; i++) {
      moves.push(mouse('mouseMoved', i <= 65 ? i : 130 - i));
      await delay(8);
    }
    await Promise.all(moves);
    await mouse('mouseReleased', 10);
    const [updates, finalWidth] = await evaluate('cancelAnimationFrame(sampleId); [changes,benchHeader.offsetWidth]');
    const after = await metrics();
    if (!updates || finalWidth !== width + 10)
      throw Error('Check the drag handle, available width and column constraints. Widths ' + width + ' -> ' + finalWidth);
    return {
      updates,
      layouts: after.LayoutCount - before.LayoutCount,
      styleMs: Math.round(1000 * (after.RecalcStyleDuration - before.RecalcStyleDuration)),
      elapsedMs: Math.round(1000 * (after.Timestamp - before.Timestamp)),
    };
  }
  for (const rate of [1, 3]) {
    const samples = [[], []];
    for (let round = 0; round <= 5; round++) {
      for (const i of round % 2 ? [1, 0] : [0, 1]) {
        const result = await drag(urls[i], rate);
        if (round) samples[i].push(result);
      }
    }
    console.log(JSON.stringify({ rate, samples }));
    console.table(
      samples.map((runs, i) => ({
        build: i ? 'after' : 'before',
        ...Object.fromEntries(Object.keys(runs[0]).map((k) => [k, runs.map((r) => r[k]).sort((a, b) => a - b)[2]])),
      }))
    );
  }
} finally {
  if (chrome?.pid && chrome.exitCode === null && chrome.kill()) await once(chrome, 'exit');
  await rm(dir, { recursive: true, force: true, maxRetries: 3 });
}
