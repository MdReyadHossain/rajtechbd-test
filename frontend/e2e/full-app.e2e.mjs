import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const APP_URL = process.env.E2E_APP_URL || 'http://127.0.0.1:5173/';

function resolveChromiumBinary() {
    const candidates = [
        process.env.CHROME_BIN,
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ].filter(Boolean);

    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
            return candidate;
        }
    }
    throw new Error(
        'No Chromium/Chrome/Edge executable found. Set CHROME_BIN to run E2E tests.',
    );
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const BROWSER_BIN = resolveChromiumBinary();
const PORT = 9240 + Math.floor(Math.random() * 400);
const USER_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'coldchain-e2e-'));

const browser = spawn(
    BROWSER_BIN,
    [
        '--headless',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        `--remote-debugging-port=${PORT}`,
        '--remote-allow-origins=*',
        `--user-data-dir=${USER_DATA_DIR}`,
        '--window-size=1440,1080',
        APP_URL,
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
);

let browserWsUrl = null;
browser.stderr.on('data', (buf) => {
    const m = buf.toString().match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (m && !browserWsUrl) browserWsUrl = m[1];
});

const bootDeadline = Date.now() + 15000;
while (!browserWsUrl && Date.now() < bootDeadline) {
    await sleep(150);
}
if (!browserWsUrl) {
    browser.kill();
    throw new Error('Failed to connect to headless browser DevTools WebSocket');
}

const ws = new WebSocket(browserWsUrl);
await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
});

let nextId = 1;
const pending = new Map();
const consoleErrors = [];
const jsExceptions = [];

ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
        jsExceptions.push(
            msg.params?.exceptionDetails?.text || JSON.stringify(msg.params),
        );
    } else if (
        msg.method === 'Runtime.consoleAPICalled' &&
        msg.params?.type === 'error'
    ) {
        consoleErrors.push(
            (msg.params.args || [])
                .map((a) => a.value || a.description || '')
                .join(' '),
        );
    }
});

const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        const payload = { id, method, params };
        if (sessionId) payload.sessionId = sessionId;
        ws.send(JSON.stringify(payload));
    });

const { targetInfos } = await send('Target.getTargets');
const pageTarget = targetInfos.find((t) => t.type === 'page');
if (!pageTarget) throw new Error('No browser page target found');
const { sessionId } = await send('Target.attachToTarget', {
    targetId: pageTarget.targetId,
    flatten: true,
});

await send('Runtime.enable', {}, sessionId);
await send('Page.enable', {}, sessionId);

const evalJs = async (expression) => {
    const r = await send(
        'Runtime.evaluate',
        { expression, returnByValue: true, awaitPromise: true },
        sessionId,
    );
    if (r.exceptionDetails) {
        throw new Error(`Browser eval error: ${r.exceptionDetails.text}`);
    }
    return r.result?.value;
};

const waitFor = async (fnExpr, timeoutMs = 20000, label = 'condition') => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        const val = await evalJs(fnExpr);
        if (val) return val;
        await sleep(220);
    }
    throw new Error(`E2E timeout waiting for: ${label}`);
};

const clickSelector = async (selector, label = selector) => {
    await waitFor(
        `(() => {
            const el = document.querySelector(${JSON.stringify(selector)});
            return Boolean(el && !el.disabled);
        })()`,
        15000,
        `enabled ${label}`,
    );
    await evalJs(
        `document.querySelector(${JSON.stringify(selector)}).click()`,
    );
};

// In-browser scanner ensuring zero camelCase, PascalCase, snake_case, SCREAMING_SNAKE_CASE, SQL, HTTP routes, or raw JSON appear on the UI
const scanDomForDevJargon = async (checkpointName) => {
    const violations = await evalJs(`(() => {
        const chunks = [document.title];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
            const parentTag = node.parentElement ? node.parentElement.tagName : '';
            if (parentTag !== 'SCRIPT' && parentTag !== 'STYLE') {
                const v = (node.nodeValue || '').trim();
                if (v) chunks.push(v);
            }
            node = walker.nextNode();
        }
        document.querySelectorAll('[aria-label], [title]').forEach(el => {
            const a = el.getAttribute('aria-label');
            const t = el.getAttribute('title');
            if (a) chunks.push(a);
            if (t) chunks.push(t);
        });
        const text = chunks.join(' \\n ');
        const bad = new Set();

        if (/\\{\\s*"[a-zA-Z0-9_]+"\\s*:/.test(text)) {
            bad.add('Raw JSON object exposed');
        }

        const forbidden = [
            /\\bSELECT\\s+\\.\\.\\.\\s+FOR\\s+UPDATE\\b/i,
            /\\bFOR\\s+UPDATE\\b/,
            /\\bPOST\\s+\\/api\\//i,
            /\\bGET\\s+\\/api\\//i,
            /\\/api\\/[a-z-]+/i,
            /\\bX-Idempotent-Replay\\b/i,
            /\\bIdempotency-Key\\b/,
            /\\bHTTP\\s+\\d{3}\\b/,
            /\\b200\\s+OK\\b/,
            /\\b201\\s+CREATED\\b/i,
            /\\b409\\s+Conflict\\b/i,
            /\\bbooked\\s*<=\\s*total\\b/i,
        ];
        for (const p of forbidden) {
            const m = text.match(p);
            if (m) bad.add('Dev phrase: ' + m[0]);
        }

        const allowedUpper = new Set(['AI','ETA','ERP','B2B','KPI','IOT','MIN','MAX','UTC','AM','PM']);
        const tokens = text.split(/[\\s,.;:()[\\]\\/|"'“”‘’!?+·→✓✗]+/).filter(Boolean);
        for (const tok of tokens) {
            if (/^(TRK|HUB|SHP)-[A-Z0-9-]+$/.test(tok)) continue;
            if (/^#[A-Z0-9]+$/.test(tok)) continue;
            if (tok === 'mRNA') continue;
            if (/[°%]/.test(tok)) continue;
            // Allow live key input value if visible inside input (not innerText), check tokens
            if (/^booking-\\d+-/.test(tok)) continue;

            if (/^[A-Za-z0-9]+_[A-Za-z0-9_]+$/.test(tok)) {
                bad.add('Snake-case token: ' + tok);
                continue;
            }
            if (/^[a-z]+[A-Z][A-Za-z0-9]*$/.test(tok)) {
                bad.add('CamelCase token: ' + tok);
                continue;
            }
            if (/^[A-Z][a-z]+[A-Z][A-Za-z0-9]*$/.test(tok)) {
                bad.add('PascalCase token: ' + tok);
                continue;
            }
            if (/^[A-Z]{4,}$/.test(tok) && !allowedUpper.has(tok)) {
                bad.add('All-caps code token: ' + tok);
            }
        }

        return [...bad];
    })()`);

    if (violations.length > 0) {
        throw new Error(
            `UI Copy Audit failed at [${checkpointName}]: ${JSON.stringify(violations)}`,
        );
    }
};

try {
    // Clean baseline via API before starting interactive E2E walkthrough
    await fetch(new URL('/api/admin/reset', APP_URL), { method: 'POST' });

    // 1. Verify initial boot, SSE Connected (Live), 8 seeded trucks, 0 gradients
    await waitFor(
        `document.body.innerText.includes('Cold-Chain Operations Console') &&
         document.body.innerText.includes('Connected (Live)') &&
         document.body.innerText.includes('TRK-FRZ-01')`,
        20000,
        'Initial Operations Console boot',
    );

    const initialMetrics = await evalJs(`(() => {
        const gradients = [...document.querySelectorAll('*')]
            .filter(el => getComputedStyle(el).backgroundImage.includes('gradient')).length;
        const trucks = ['TRK-FRZ-01','TRK-FRZ-02','TRK-FRZ-03','TRK-FRZ-04','TRK-CHL-01','TRK-CHL-02','TRK-CHL-03','TRK-CHL-04']
            .filter(c => document.body.innerText.includes(c)).length;
        return { title: document.title, gradients, trucks };
    })()`);
    await scanDomForDevJargon('initial-boot');

    // 2. Manual Booking Drawer: Single booking + Key reuse Safe Replay
    await clickSelector('[data-testid="btn-open-manual-booking"]', 'Manual Split-Booking');
    await waitFor(
        `Boolean(document.querySelector('[data-testid="manual-booking-drawer"]'))`,
        10000,
        'Manual Booking Drawer open',
    );
    await scanDomForDevJargon('manual-drawer-open');

    await clickSelector('[data-testid="btn-confirm-booking"]', 'Confirm Atomic Booking');
    await waitFor(
        `document.querySelector('[data-testid="drawer-booking-result"]')?.innerText.includes('Booking Confirmed')`,
        15000,
        'Manual Booking Confirmed',
    );

    await clickSelector('[data-testid="btn-drawer-reuse-key"]', 'Reuse last key');
    await clickSelector('[data-testid="btn-confirm-booking"]', 'Confirm Replay Booking');
    await waitFor(
        `document.querySelector('[data-testid="drawer-booking-result"]')?.innerText.includes('Duplicate Request Replayed')`,
        15000,
        'Manual Booking Duplicate Replay',
    );
    await scanDomForDevJargon('manual-drawer-replay');

    // Close drawer cleanly & Reset Seed Data
    await clickSelector('[data-testid="btn-close-booking-drawer"]', 'Close Booking Drawer');
    await sleep(300);
    await clickSelector('[data-testid="btn-reset-seed"]', 'Reset Seed Data');
    await sleep(700);

    // 3. Scenario 1: 50-Request Flash-Surge & Split-Booking
    await clickSelector('[data-testid="btn-sim-1"]', 'Scenario 1');
    const sim1 = await waitFor(
        `document.querySelector('[data-testid="sim-1-result"]')?.innerText.trim() || null`,
        20000,
        'Scenario 1 result',
    );
    if (!sim1.includes('Oversold: 0')) {
        throw new Error(`Unexpected Scenario 1 output: ${sim1}`);
    }
    await scanDomForDevJargon('after-scenario-1');

    // Reset Seed Data before Scenario 2
    await clickSelector('[data-testid="btn-reset-seed"]', 'Reset after Scenario 1');
    await waitFor(
        `!document.querySelector('[data-testid="sim-1-result"]')`,
        15000,
        'Scenario 1 cleared on reset',
    );

    // 4. Scenario 2: 20x Duplicate Request Retry Storm
    await clickSelector('[data-testid="btn-sim-2"]', 'Scenario 2');
    const sim2 = await waitFor(
        `document.querySelector('[data-testid="sim-2-result"]')?.innerText.replace(/\\s+/g, ' ').trim() || null`,
        20000,
        'Scenario 2 result',
    );
    if (!sim2.includes('Executed Once: 1') || !sim2.includes('Double-Booked: 0')) {
        throw new Error(`Unexpected Scenario 2 output: ${sim2}`);
    }
    await scanDomForDevJargon('after-scenario-2');

    // 5. Scenario 3: Mid-Route Cooling Failure & Local AI Rescue Planner
    await clickSelector('[data-testid="btn-sim-3"]', 'Scenario 3');
    const sim3 = await waitFor(
        `(() => {
            const r = document.querySelector('[data-testid="sim-3-result"]')?.innerText.trim();
            const hasBadges = document.body.innerText.includes('Temperature Match') &&
                              document.body.innerText.includes('Capacity Verified') &&
                              document.body.innerText.includes('Arrives Before Spoilage');
            return r && hasBadges ? r : null;
        })()`,
        20000,
        'Scenario 3 cooling failure & ranked plans',
    );
    await scanDomForDevJargon('after-scenario-3');

    // 6. Scenario 4: Simultaneous Dispatcher Override Race
    await clickSelector('[data-testid="btn-sim-4"]', 'Scenario 4');
    const sim4 = await waitFor(
        `document.querySelector('[data-testid="sim-4-result"]')?.innerText.replace(/\\s+/g, ' ').trim() || null`,
        20000,
        'Scenario 4 override race result',
    );
    if (!sim4.includes('Approved:') || !sim4.includes('Blocked:')) {
        throw new Error(`Unexpected Scenario 4 output: ${sim4}`);
    }
    await scanDomForDevJargon('after-scenario-4');

    // 7. Audit Trail Filter Chips Verification
    const filtersToClick = [
        'BOOKING_CONFIRMED',
        'IDEMPOTENT_REPLAY',
        'INCIDENT_OPENED',
        'RESCUE_APPROVED',
        'OVERRIDE_CONFLICT_REJECTED',
        'ALL',
    ];
    for (const f of filtersToClick) {
        await clickSelector(`[data-testid="audit-filter-${f}"]`, `Audit filter ${f}`);
        await sleep(150);
        await scanDomForDevJargon(`audit-filter-${f}`);
    }

    // Final reset so live running stack stays pristine
    await clickSelector('[data-testid="btn-reset-seed"]', 'Final Reset Seed Data');
    await sleep(800);

    const summary = {
        status: 'PASSED',
        browser: path.basename(BROWSER_BIN),
        initialMetrics,
        sim1,
        sim2,
        sim3,
        sim4,
        uiCopyAudit: '0 camelCase / PascalCase / snake_case / SQL / raw-JSON violations across all states',
        jsExceptions,
        consoleErrors,
    };
    console.log(JSON.stringify(summary, null, 2));

    if (
        initialMetrics.gradients !== 0 ||
        initialMetrics.trucks !== 8 ||
        jsExceptions.length > 0 ||
        consoleErrors.length > 0
    ) {
        process.exitCode = 1;
    }
} finally {
    ws.close();
    browser.kill();
    try {
        fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
    } catch {
        // ignore temp cleanup lock on Windows
    }
}
