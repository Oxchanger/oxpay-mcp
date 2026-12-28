import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const binPath = path.resolve(__dirname, '..', 'bin', 'oxpay-mcp.mjs');

const proc = spawn(process.execPath, [binPath], { stdio: ['pipe', 'pipe', 'inherit'] });
const rl = readline.createInterface({ input: proc.stdout });
const pending = new Map();

rl.on('line', (line) => {
  const msg = JSON.parse(line);
  if (msg.id && pending.has(msg.id)) {
    const { resolve } = pending.get(msg.id);
    pending.delete(msg.id);
    resolve(msg);
  }
});

let seq = 1;
function rpc(method, params) {
  const id = seq++;
  proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  return new Promise((resolve) => pending.set(id, { resolve }));
}

try {
  // 1. Initialize
  const init = await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'smoke', version: '1.0' } });
  assert.equal(init.result.serverInfo.name, 'oxpay-mcp');

  // 2. Tools list
  const list = await rpc('tools/list', {});
  assert.equal(list.result.tools.length, 11);

  // 3. Resources list
  const rlist = await rpc('resources/list', {});
  assert.equal(rlist.result.resources.length, 3);

  // 4. Advisor tool
  const rec = await rpc('tools/call', {
    name: 'oxpay_recommend_solution',
    arguments: { useCase: 'ecommerce', platform: 'WooCommerce', needsCardCheckout: true, monthlyVolumeUsd: 20000 },
  });
  const recData = JSON.parse(rec.result.content[0].text);
  assert.equal(recData.matchedPlugin.slug, 'woocommerce');
  assert.equal(recData.estimatedMonthlySavingsUsd.oxpayVaultCostUsd, 100);

  // 5. Offline HMAC-SHA256 webhook verifier
  const rawBody = '{"event":"invoice.paid","invoice":{"invoiceCode":"INV-TEST"}}';
  const ts = '1766940000000';
  const secret = 'whsec_test_123';
  const sig = crypto.createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
  const verOk = await rpc('tools/call', {
    name: 'oxpay_verify_webhook_signature',
    arguments: { rawBody, timestamp: ts, signature: sig, secret },
  });
  assert.equal(JSON.parse(verOk.result.content[0].text).valid, true);
  const verBad = await rpc('tools/call', {
    name: 'oxpay_verify_webhook_signature',
    arguments: { rawBody, timestamp: ts, signature: '0'.repeat(64), secret },
  });
  assert.equal(JSON.parse(verBad.result.content[0].text).valid, false);

  // 6. Snippet generator
  const snip = await rpc('tools/call', {
    name: 'oxpay_generate_integration_snippet',
    arguments: { language: 'python', amount: '99.00' },
  });
  assert.ok(JSON.parse(snip.result.content[0].text).code.includes('/v1/pay/invoices'));

  // 7. Live read-only call to https://oxwallet.app/v1/pay/assets
  const assets = await rpc('tools/call', { name: 'oxpay_list_assets', arguments: { filter: 'USDT' } });
  const assetsData = JSON.parse(assets.result.content[0].text);
  assert.ok(assetsData.assets.length >= 5, `expected >=5 USDT assets, got ${assetsData.assets.length}`);

  // 8. Live read-only call to https://oxwallet.app/v1/pay/plugins
  const plugins = await rpc('tools/call', { name: 'oxpay_list_plugins', arguments: { query: 'whmcs' } });
  const pluginsData = JSON.parse(plugins.result.content[0].text);
  assert.ok(pluginsData.count >= 1);

  console.log('ALL 8 MCP SMOKE TESTS PASSED!');
  console.log(`Live assets (USDT filter): ${assetsData.assets.length}, Live plugins (whmcs filter): ${pluginsData.count}`);
} finally {
  proc.kill();
}
