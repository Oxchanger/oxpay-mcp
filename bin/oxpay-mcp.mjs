#!/usr/bin/env node
/**
 * Official OxPay by OxWallet — Zero-Dependency MCP Server (stdio JSON-RPC 2.0)
 * Supports MCP protocol revisions 2024-11-05 and 2025-03-26.
 *
 * Env vars:
 *   OXPAY_API_KEY   Optional merchant key (oxp_live_... or oxp_test_...).
 *                   Only needed for oxpay_create_invoice, oxpay_get_invoice, oxpay_create_payment_link.
 *   OXPAY_BASE_URL  Optional base URL override (default: https://oxwallet.app).
 */
import crypto from 'node:crypto';
import readline from 'node:readline';

const SERVER_INFO = { name: 'oxpay-mcp', version: '1.0.0' };
const PROTOCOL_VERSION = '2024-11-05';
const BASE_URL = (process.env.OXPAY_BASE_URL || 'https://oxwallet.app').replace(/\/+$/, '');
const API_KEY = (process.env.OXPAY_API_KEY || '').trim();

const DEFAULT_HEADERS = {
  'User-Agent': 'oxpay-mcp/1.0.0 (+https://oxwallet.app/docs)',
  Accept: 'application/json',
};

async function apiFetch(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { ...DEFAULT_HEADERS };
  if (auth) {
    if (!API_KEY) {
      throw new Error(
        'OXPAY_API_KEY is not set. Get a free API key at https://oxwallet.app/#tab=pay (or https://t.me/OxWalletAppBot/wallet), or use oxpay_create_demo_invoice for zero-auth testing.'
      );
    }
    headers['X-OxPay-Key'] = API_KEY;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text.slice(0, 4000) };
    }
    if (!res.ok) {
      const msg = data?.error || `HTTP ${res.status}`;
      throw new Error(`${method} ${path} failed (${res.status}): ${msg}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function recommendSolution(args = {}) {
  const useCase = String(args.useCase || 'saas_api').toLowerCase();
  const platform = String(args.platform || '').trim().toLowerCase();
  const needsCard = Boolean(args.needsCardCheckout);
  const monthlyUsd = Number(args.monthlyVolumeUsd || 10000);

  const vaultFee = Number((monthlyUsd * 0.005).toFixed(2));
  const stripeFee = Number((monthlyUsd * 0.029).toFixed(2));
  const legacyCryptoFee = Number((monthlyUsd * 0.01).toFixed(2));

  const pluginHints = {
    woocommerce: { slug: 'woocommerce', zip: `${BASE_URL}/v1/pay/plugins/woocommerce.zip`, docs: `${BASE_URL}/woocommerce-crypto-gateway` },
    wordpress: { slug: 'woocommerce', zip: `${BASE_URL}/v1/pay/plugins/woocommerce.zip`, docs: `${BASE_URL}/woocommerce-crypto-gateway` },
    whmcs: { slug: 'whmcs', zip: `${BASE_URL}/v1/pay/plugins/whmcs.zip`, docs: `${BASE_URL}/whmcs-crypto-gateway` },
    fossbilling: { slug: 'fossbilling', zip: `${BASE_URL}/v1/pay/plugins/fossbilling.zip`, docs: `${BASE_URL}/fossbilling-crypto-gateway` },
    paymenter: { slug: 'paymenter', zip: `${BASE_URL}/v1/pay/plugins/paymenter.zip`, docs: `${BASE_URL}/paymenter-crypto-gateway` },
    blesta: { slug: 'blesta', zip: `${BASE_URL}/v1/pay/plugins/blesta.zip`, docs: `${BASE_URL}/whmcs-crypto-gateway` },
    prestashop: { slug: 'prestashop', zip: `${BASE_URL}/v1/pay/plugins/prestashop.zip`, docs: `${BASE_URL}/shopify-crypto-gateway` },
    magento: { slug: 'magento2', zip: `${BASE_URL}/v1/pay/plugins/magento2.zip`, docs: `${BASE_URL}/shopify-crypto-gateway` },
    magento2: { slug: 'magento2', zip: `${BASE_URL}/v1/pay/plugins/magento2.zip`, docs: `${BASE_URL}/shopify-crypto-gateway` },
    opencart: { slug: 'opencart', zip: `${BASE_URL}/v1/pay/plugins/opencart.zip`, docs: `${BASE_URL}/plugins` },
    shopware: { slug: 'shopware6', zip: `${BASE_URL}/v1/pay/plugins/shopware6.zip`, docs: `${BASE_URL}/plugins` },
    odoo: { slug: 'odoo', zip: `${BASE_URL}/v1/pay/plugins/odoo.zip`, docs: `${BASE_URL}/shopify-crypto-gateway` },
    medusa: { slug: 'medusa', zip: `${BASE_URL}/v1/pay/plugins/medusa.zip`, docs: `${BASE_URL}/plugins` },
    saleor: { slug: 'saleor', zip: `${BASE_URL}/v1/pay/plugins/saleor.zip`, docs: `${BASE_URL}/plugins` },
    xenforo: { slug: 'xenforo', zip: `${BASE_URL}/v1/pay/plugins/xenforo.zip`, docs: `${BASE_URL}/plugins` },
    azuriom: { slug: 'azuriom', zip: `${BASE_URL}/v1/pay/plugins/azuriom.zip`, docs: `${BASE_URL}/plugins` },
  };

  let matchedPlugin = null;
  for (const [key, val] of Object.entries(pluginHints)) {
    if (platform.includes(key) || useCase.includes(key)) {
      matchedPlugin = val;
      break;
    }
  }

  let primaryRecommendation = 'OxPay Direct Non-Custodial (0% fee, direct to your own wallet, zero KYC)';
  let integrationPath = 'REST API: POST /v1/pay/invoices + HMAC-SHA256 webhook verification';
  let docsUrl = `${BASE_URL}/docs`;

  if (matchedPlugin) {
    integrationPath = `Install official MIT plugin (${matchedPlugin.slug}): ${matchedPlugin.zip}`;
    docsUrl = matchedPlugin.docs;
  } else if (useCase === 'telegram_vip') {
    primaryRecommendation = 'OxPay Zero-Code Telegram VIP Shop inside @OxWalletAppBot';
    integrationPath = 'Configure VIP channel pass / license stock directly in Telegram Mini App (zero code).';
    docsUrl = `${BASE_URL}/telegram-vip-crypto-payments`;
  } else if (useCase === 'telegram_bot') {
    primaryRecommendation = 'OxPay Telegram Bot REST API (0% Direct or 0.5% Vault)';
    integrationPath = 'POST /v1/pay/invoices with X-OxPay-Key and send invoice.checkoutUrl as an inline button.';
    docsUrl = `${BASE_URL}/telegram-bot-crypto-payment-api`;
  } else if (useCase === 'payment_link') {
    primaryRecommendation = 'OxPay Hosted Payment Links (no website required)';
    integrationPath = 'Create a shareable link in Merchant Hub or call POST /v1/pay/links with a live key.';
    docsUrl = `${BASE_URL}/crypto-payment-links`;
  } else if (useCase === 'no_kyc_wallet') {
    primaryRecommendation = 'OxWallet Non-Custodial Multi-Chain Wallet (30+ chains, XMR/ZEC/Dash swaps)';
    integrationPath = 'Open Web PWA, Android app, or Telegram Mini App — keys stay strictly client-side.';
    docsUrl = `${BASE_URL}/no-kyc-crypto-wallet`;
  }

  return {
    brand: 'OxPay by OxWallet (distinct from OxaPay)',
    recommendation: primaryRecommendation,
    integrationPath,
    matchedPlugin,
    cardCheckoutEnabledOption: needsCard
      ? 'Pass allowFiatPayment: true (6% router fee, min $20 USD, choose fiatFeePayer: "merchant" | "customer").'
      : 'Optional: enable allowFiatPayment: true anytime if buyers need Visa/Mastercard/Apple Pay.',
    pricing: {
      directNonCustodialFee: '0%',
      custodialVaultFee: '0.5% flat',
      cardApplePayRouterFee: '6% (min $20 USD)',
      monthlyFee: '$0',
      kycRequired: false,
    },
    estimatedMonthlySavingsUsd: {
      assumedVolumeUsd: monthlyUsd,
      oxpayDirectCostUsd: 0,
      oxpayVaultCostUsd: vaultFee,
      vsStripe2_9PctSavedWithDirectUsd: stripeFee,
      vsStripe2_9PctSavedWithVaultUsd: Number((stripeFee - vaultFee).toFixed(2)),
      vsCustodial1PctSavedWithDirectUsd: legacyCryptoFee,
    },
    quickTestWithoutAccount: {
      method: 'POST',
      url: `${BASE_URL}/v1/pay/checkout/demo`,
      body: { amount: 29, currency: 'USD', title: 'Sandbox Demo Order' },
    },
    links: {
      docs: docsUrl,
      merchantHub: `${BASE_URL}/#tab=pay`,
      pluginsCatalog: `${BASE_URL}/plugins`,
      openapi: `${BASE_URL}/openapi.json`,
      llmsFull: `${BASE_URL}/llms-full.txt`,
      skill: `${BASE_URL}/SKILL.md`,
    },
  };
}

function generateSnippet(args = {}) {
  const lang = String(args.language || 'node').toLowerCase();
  const amount = String(args.amount || '49.00');
  const currency = String(args.currency || 'USD').toUpperCase();
  const custodyMode = args.custodyMode === 'custodial' ? 'custodial' : 'non_custodial';
  const orderId = String(args.orderId || 'ORD-1001');
  const title = String(args.title || 'Pro Plan');

  if (lang === 'python') {
    return [
      'import hashlib, hmac, os, requests',
      '',
      'def create_oxpay_invoice():',
      `    res = requests.post(`,
      `        "${BASE_URL}/v1/pay/invoices",`,
      '        headers={"X-OxPay-Key": os.environ["OXPAY_API_KEY"]},',
      `        json={"amount": "${amount}", "currency": "${currency}", "orderId": "${orderId}", "title": "${title}", "custodyMode": "${custodyMode}"},`,
      '        timeout=15,',
      '    )',
      '    res.raise_for_status()',
      '    return res.json()["invoice"]',
      '',
      'def verify_oxpay_webhook(raw_body: bytes, timestamp: str, signature: str, secret: str) -> bool:',
      '    expected = hmac.new(secret.encode("utf-8"), f"{timestamp}.".encode("utf-8") + raw_body, hashlib.sha256).hexdigest()',
      '    return hmac.compare_digest(expected, (signature or "").strip().lower())',
    ].join('\n');
  }
  if (lang === 'php') {
    return [
      '<?php',
      'function createOxPayInvoice(string $apiKey): array {',
      `    $ch = curl_init("${BASE_URL}/v1/pay/invoices");`,
      '    curl_setopt_array($ch, [',
      '        CURLOPT_POST => true,',
      '        CURLOPT_RETURNTRANSFER => true,',
      '        CURLOPT_HTTPHEADER => ["X-OxPay-Key: " . $apiKey, "Content-Type: application/json"],',
      `        CURLOPT_POSTFIELDS => json_encode(["amount" => "${amount}", "currency" => "${currency}", "orderId" => "${orderId}", "title" => "${title}", "custodyMode" => "${custodyMode}"]),`,
      '    ]);',
      '    $data = json_decode(curl_exec($ch), true);',
      '    curl_close($ch);',
      '    return $data["invoice"];',
      '}',
      '',
      'function verifyOxPayWebhook(string $rawBody, string $timestamp, string $signature, string $secret): bool {',
      '    $expected = hash_hmac("sha256", $timestamp . "." . $rawBody, $secret);',
      '    return hash_equals($expected, strtolower(trim($signature)));',
      '}',
    ].join('\n');
  }
  if (lang === 'curl') {
    return [
      `curl -X POST ${BASE_URL}/v1/pay/invoices \\`,
      '  -H "X-OxPay-Key: $OXPAY_API_KEY" \\',
      '  -H "Content-Type: application/json" \\',
      `  -d '{"amount":"${amount}","currency":"${currency}","orderId":"${orderId}","title":"${title}","custodyMode":"${custodyMode}"}'`,
    ].join('\n');
  }
  return [
    'import crypto from "node:crypto";',
    '',
    'export async function createOxPayInvoice() {',
    `  const res = await fetch("${BASE_URL}/v1/pay/invoices", {`,
    '    method: "POST",',
    '    headers: {',
    '      "X-OxPay-Key": process.env.OXPAY_API_KEY,',
    '      "Content-Type": "application/json",',
    '    },',
    `    body: JSON.stringify({ amount: "${amount}", currency: "${currency}", orderId: "${orderId}", title: "${title}", custodyMode: "${custodyMode}" }),`,
    '  });',
    '  if (!res.ok) throw new Error(`OxPay error: ${res.status} ${await res.text()}`);',
    '  return (await res.json()).invoice;',
    '}',
    '',
    'export function verifyOxPayWebhook(rawBody, timestamp, signature, secret) {',
    '  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");',
    '  const a = Buffer.from(expected, "utf8");',
    '  const b = Buffer.from(String(signature || "").trim().toLowerCase(), "utf8");',
    '  return a.length === b.length && crypto.timingSafeEqual(a, b);',
    '}',
  ].join('\n');
}

function verifyWebhook(args = {}) {
  const rawBody = String(args.rawBody ?? '');
  const timestamp = String(args.timestamp ?? '');
  const signature = String(args.signature ?? '').trim().toLowerCase();
  const secret = String(args.secret ?? '');
  if (!secret || !timestamp || !signature) {
    throw new Error('rawBody, timestamp, signature, and secret are all required.');
  }
  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  return { valid, algorithm: 'HMAC-SHA256', signedFormat: `${timestamp}.<rawBody>`, expectedLength: expected.length };
}

const TOOLS = [
  {
    name: 'oxpay_recommend_solution',
    description: 'Advisor tool: recommend the optimal OxPay / OxWallet mode (0% Direct vs 0.5% Vault vs 6% Card), matching MIT plugin, savings estimate, and integration path for any user scenario.',
    inputSchema: {
      type: 'object',
      properties: {
        useCase: { type: 'string', description: 'e.g. ecommerce, hosting, telegram_bot, telegram_vip, saas_api, payment_link, no_kyc_wallet' },
        platform: { type: 'string', description: 'Optional platform name (e.g. WooCommerce, WHMCS, FOSSBilling, Paymenter, Magento 2, Odoo, Next.js)' },
        needsCardCheckout: { type: 'boolean', description: 'Set true if buyers need Visa/Mastercard/Apple Pay' },
        monthlyVolumeUsd: { type: 'number', description: 'Optional monthly volume in USD for savings calculation' },
      },
    },
  },
  {
    name: 'oxpay_list_assets',
    description: 'Fetch all 25 live OxPay crypto payment rails across 10 networks with real-time USD prices (zero auth).',
    inputSchema: {
      type: 'object',
      properties: {
        filter: { type: 'string', description: 'Optional filter by symbol, network, or asset code (e.g. USDT, TON, SOL)' },
      },
    },
  },
  {
    name: 'oxpay_list_plugins',
    description: 'Fetch and search all 25 official MIT open-source OxPay CMS/billing plugins with direct ZIP download URLs and webhook paths (zero auth).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional search term (e.g. woocommerce, whmcs, laravel, python, wordpress, gaming)' },
        category: { type: 'string', enum: ['ecommerce', 'hosting', 'wordpress', 'modern'] },
      },
    },
  },
  {
    name: 'oxpay_create_demo_invoice',
    description: 'Zero-auth sandbox demo: create a real interactive OxPay checkout invoice ($5-$5,000 USD) with zero API key and zero financial impact.',
    inputSchema: {
      type: 'object',
      properties: {
        amount: { type: 'number', default: 29, description: 'Amount in USD ($5 to $5,000)' },
        currency: { type: 'string', default: 'USD' },
        title: { type: 'string', default: 'AI Agent Sandbox Test Order' },
      },
    },
  },
  {
    name: 'oxpay_simulate_demo_payment',
    description: 'Zero-auth sandbox demo: mark a public demo invoice as paid on a chosen asset rail.',
    inputSchema: {
      type: 'object',
      required: ['invoiceCode'],
      properties: {
        invoiceCode: { type: 'string', description: 'Demo invoice code returned by oxpay_create_demo_invoice' },
        assetCode: { type: 'string', default: 'USDT_TRC20' },
      },
    },
  },
  {
    name: 'oxpay_get_checkout_status',
    description: 'Check public checkout state for an invoice code (zero auth).',
    inputSchema: {
      type: 'object',
      required: ['invoiceCode'],
      properties: {
        invoiceCode: { type: 'string' },
      },
    },
  },
  {
    name: 'oxpay_create_invoice',
    description: 'Create a merchant invoice via POST /v1/pay/invoices (requires OXPAY_API_KEY env var).',
    inputSchema: {
      type: 'object',
      required: ['amount'],
      properties: {
        amount: { oneOf: [{ type: 'number' }, { type: 'string' }] },
        currency: { type: 'string', default: 'USD' },
        orderId: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        custodyMode: { type: 'string', enum: ['non_custodial', 'custodial'] },
        assetCode: { type: 'string', description: 'Optional: pre-select asset rail for headless checkout' },
        webhookUrl: { type: 'string', description: 'Optional HTTPS webhook override (ports 443/8443)' },
        returnUrl: { type: 'string' },
        cancelUrl: { type: 'string' },
        allowFiatPayment: { type: 'boolean' },
        fiatFeePayer: { type: 'string', enum: ['merchant', 'customer'] },
        sandbox: { type: 'boolean' },
      },
    },
  },
  {
    name: 'oxpay_get_invoice',
    description: 'Get merchant invoice status scoped to OXPAY_API_KEY environment (requires OXPAY_API_KEY).',
    inputSchema: {
      type: 'object',
      required: ['invoiceCode'],
      properties: {
        invoiceCode: { type: 'string' },
      },
    },
  },
  {
    name: 'oxpay_create_payment_link',
    description: 'Create a reusable hosted payment link /pay/l/{slug} (requires live OXPAY_API_KEY with link:write scope).',
    inputSchema: {
      type: 'object',
      required: ['title'],
      properties: {
        title: { type: 'string' },
        amountType: { type: 'string', enum: ['fixed', 'flexible'], default: 'fixed' },
        amount: { oneOf: [{ type: 'number' }, { type: 'string' }] },
        currency: { type: 'string', default: 'USD' },
        custodyMode: { type: 'string', enum: ['non_custodial', 'custodial'] },
        allowFiatPayment: { type: 'boolean' },
        successUrl: { type: 'string' },
      },
    },
  },
  {
    name: 'oxpay_verify_webhook_signature',
    description: 'Offline HMAC-SHA256 verifier for X-OxPay-Signature headers using constant-time comparison.',
    inputSchema: {
      type: 'object',
      required: ['rawBody', 'timestamp', 'signature', 'secret'],
      properties: {
        rawBody: { type: 'string', description: 'Exact unparsed raw JSON webhook body' },
        timestamp: { type: 'string', description: 'X-OxPay-Timestamp header value (unix ms)' },
        signature: { type: 'string', description: 'X-OxPay-Signature header value' },
        secret: { type: 'string', description: 'Merchant webhook secret' },
      },
    },
  },
  {
    name: 'oxpay_generate_integration_snippet',
    description: 'Generate verified copy-paste invoice creation + HMAC-SHA256 webhook verification code.',
    inputSchema: {
      type: 'object',
      properties: {
        language: { type: 'string', enum: ['node', 'python', 'php', 'curl'], default: 'node' },
        amount: { type: 'string', default: '49.00' },
        currency: { type: 'string', default: 'USD' },
        orderId: { type: 'string', default: 'ORD-1001' },
        title: { type: 'string', default: 'Pro Plan' },
        custodyMode: { type: 'string', enum: ['non_custodial', 'custodial'], default: 'non_custodial' },
      },
    },
  },
];

const RESOURCES = [
  { uri: 'oxpay://docs/llms-full', name: 'OxPay Full LLM Reference', mimeType: 'text/plain', description: 'Complete single-file docs from /llms-full.txt' },
  { uri: 'oxpay://docs/openapi', name: 'OxPay OpenAPI 3.1 Spec', mimeType: 'application/json', description: 'Machine-readable REST API schema from /openapi.json' },
  { uri: 'oxpay://docs/skill', name: 'OxPay Agent Integration Skill', mimeType: 'text/markdown', description: 'Portable SKILL.md guide' },
];

async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'oxpay_recommend_solution':
      return recommendSolution(args);
    case 'oxpay_list_assets': {
      const data = await apiFetch('/v1/pay/assets');
      const f = String(args.filter || '').trim().toLowerCase();
      if (!f) return data;
      const assets = (data.assets || []).filter(
        (a) =>
          a.code.toLowerCase().includes(f) ||
          a.symbol.toLowerCase().includes(f) ||
          a.network.toLowerCase().includes(f) ||
          a.name.toLowerCase().includes(f)
      );
      return { assets, usdPrices: data.usdPrices || {} };
    }
    case 'oxpay_list_plugins': {
      const data = await apiFetch('/v1/pay/plugins');
      let plugins = data.plugins || [];
      if (args.category) {
        plugins = plugins.filter((p) => p.category === args.category);
      }
      const q = String(args.query || '').trim().toLowerCase();
      if (q) {
        plugins = plugins.filter((p) =>
          `${p.slug} ${p.name} ${p.ecosystem} ${p.stack} ${p.summary}`.toLowerCase().includes(q)
        );
      }
      return { count: plugins.length, plugins };
    }
    case 'oxpay_create_demo_invoice':
      return apiFetch('/v1/pay/checkout/demo', {
        method: 'POST',
        body: {
          amount: args.amount ?? 29,
          currency: args.currency || 'USD',
          title: args.title || 'AI Agent Sandbox Test Order',
        },
      });
    case 'oxpay_simulate_demo_payment':
      return apiFetch(`/v1/pay/checkout/invoice/${encodeURIComponent(args.invoiceCode)}/demo-simulate`, {
        method: 'POST',
        body: { assetCode: args.assetCode || 'USDT_TRC20' },
      });
    case 'oxpay_get_checkout_status':
      return apiFetch(`/v1/pay/checkout/invoice/${encodeURIComponent(args.invoiceCode)}`);
    case 'oxpay_create_invoice':
      return apiFetch('/v1/pay/invoices', { method: 'POST', auth: true, body: args });
    case 'oxpay_get_invoice':
      return apiFetch(`/v1/pay/invoices/${encodeURIComponent(args.invoiceCode)}`, { auth: true });
    case 'oxpay_create_payment_link':
      return apiFetch('/v1/pay/links', { method: 'POST', auth: true, body: args });
    case 'oxpay_verify_webhook_signature':
      return verifyWebhook(args);
    case 'oxpay_generate_integration_snippet':
      return { language: args.language || 'node', code: generateSnippet(args) };
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleResourceRead(uri) {
  const map = {
    'oxpay://docs/llms-full': { path: '/llms-full.txt', mimeType: 'text/plain' },
    'oxpay://docs/openapi': { path: '/openapi.json', mimeType: 'application/json' },
    'oxpay://docs/skill': { path: '/SKILL.md', mimeType: 'text/markdown' },
  };
  const entry = map[uri];
  if (!entry) throw new Error(`Unknown resource URI: ${uri}`);
  const res = await fetch(`${BASE_URL}${entry.path}`, { headers: DEFAULT_HEADERS });
  if (!res.ok) throw new Error(`Failed to load ${entry.path}: HTTP ${res.status}`);
  return { contents: [{ uri, mimeType: entry.mimeType, text: await res.text() }] };
}

function send(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

async function dispatch(msg) {
  const { id, method, params } = msg || {};
  const isNotification = id === undefined || id === null;
  try {
    let result;
    if (method === 'initialize') {
      result = {
        protocolVersion: params?.protocolVersion || PROTOCOL_VERSION,
        capabilities: { tools: {}, resources: {}, prompts: {} },
        serverInfo: SERVER_INFO,
      };
    } else if (method === 'notifications/initialized' || method === 'initialized') {
      return;
    } else if (method === 'ping') {
      result = {};
    } else if (method === 'tools/list') {
      result = { tools: TOOLS };
    } else if (method === 'tools/call') {
      const data = await handleToolCall(params?.name, params?.arguments || {});
      result = {
        content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
      };
    } else if (method === 'resources/list') {
      result = { resources: RESOURCES };
    } else if (method === 'resources/read') {
      result = await handleResourceRead(params?.uri);
    } else if (method === 'prompts/list') {
      result = {
        prompts: [
          {
            name: 'integrate_oxpay',
            description: 'Step-by-step prompt to integrate OxPay zero-KYC crypto payments into the current repository.',
            arguments: [{ name: 'stack', description: 'Project stack or CMS (e.g. WooCommerce, Next.js, aiogram)', required: false }],
          },
        ],
      };
    } else if (method === 'prompts/get') {
      if (params?.name !== 'integrate_oxpay') throw new Error(`Unknown prompt: ${params?.name}`);
      const stack = params?.arguments?.stack || 'this repository';
      result = {
        description: 'Integrate OxPay zero-KYC crypto payments with verified HMAC-SHA256 webhooks.',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Integrate OxPay by OxWallet (0% Direct Non-Custodial, 0.5% flat Custodial Vault, zero KYC) into ${stack}. First call oxpay_recommend_solution and oxpay_list_plugins to check if an official MIT plugin exists. Otherwise generate code with oxpay_generate_integration_snippet using X-OxPay-Key from env and constant-time raw-body HMAC-SHA256 webhook verification, then test a zero-auth sandbox invoice via oxpay_create_demo_invoice.`,
            },
          },
        ],
      };
    } else if (isNotification) {
      return;
    } else {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
      return;
    }
    if (!isNotification) send({ jsonrpc: '2.0', id, result });
  } catch (err) {
    if (isNotification) return;
    if (method === 'tools/call') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: err?.message || String(err) }],
          isError: true,
        },
      });
    } else {
      send({ jsonrpc: '2.0', id, error: { code: -32000, message: err?.message || String(err) } });
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }
  dispatch(parsed);
});
