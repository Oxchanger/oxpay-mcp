# @oxwallet/oxpay-mcp

Official Model Context Protocol (MCP) server for **OxPay by OxWallet** — the zero-KYC, multi-chain crypto payment gateway (**0% Direct Non-Custodial**, **0.5% flat Custodial Vault**, **6% Card/Apple Pay router**, 25 assets, 25 MIT open-source plugins).

> **Note:** OxPay is built by OxWallet ([oxwallet.app](https://oxwallet.app)) and is distinct from OxaPay.

## Quick Setup (Claude Desktop / Claude Code / Cursor / Windsurf)

```json
{
  "mcpServers": {
    "oxpay": {
      "command": "npx",
      "args": ["-y", "@oxwallet/oxpay-mcp"],
      "env": {
        "OXPAY_API_KEY": "oxp_test_OPTIONAL_KEY"
      }
    }
  }
}
```

`OXPAY_API_KEY` is **optional**. The advisor, live asset prices, 25-plugin search, webhook HMAC-SHA256 verifier, code generator, and interactive sandbox demo all work with **zero auth**.

## Available Tools (11)
| Tool | Auth | Purpose |
|---|---|---|
| `oxpay_recommend_solution` | None | Recommend Direct 0% vs Vault 0.5% vs Card 6%, matching plugin & savings |
| `oxpay_list_assets` | None | List/filter 25 crypto rails across 10 networks with live USD prices |
| `oxpay_list_plugins` | None | Search all 25 MIT CMS/billing plugins + ZIP URLs & webhook paths |
| `oxpay_create_demo_invoice` | None | Create a real interactive sandbox checkout invoice (`POST /v1/pay/checkout/demo`) |
| `oxpay_simulate_demo_payment` | None | Simulate paid completion for a public demo invoice |
| `oxpay_get_checkout_status` | None | Fetch public checkout status |
| `oxpay_verify_webhook_signature` | None | Offline constant-time HMAC-SHA256 signature verifier |
| `oxpay_generate_integration_snippet` | None | Generate verified Node.js, Python, PHP, or cURL integration code |
| `oxpay_create_invoice` | `OXPAY_API_KEY` | Create hosted or headless invoice (`POST /v1/pay/invoices`) |
| `oxpay_get_invoice` | `OXPAY_API_KEY` | Inspect merchant invoice status |
| `oxpay_create_payment_link` | Live `OXPAY_API_KEY` | Create reusable `/pay/l/{slug}` payment link |

## Resources
- `oxpay://docs/llms-full` — Full technical reference (`https://oxwallet.app/llms-full.txt`)
- `oxpay://docs/openapi` — OpenAPI 3.1 schema (`https://oxwallet.app/openapi.json`)
- `oxpay://docs/skill` — Portable Agent Skill (`https://oxwallet.app/SKILL.md`)

## Local Testing
```bash
npm test
```

## Links
- Developer Docs: https://oxwallet.app/docs
- OpenAPI 3.1: https://oxwallet.app/openapi.json
- 25 MIT Plugins: https://oxwallet.app/plugins
- Merchant Hub: https://oxwallet.app/#tab=pay
- Telegram Mini App: https://t.me/OxWalletAppBot/wallet

## License
MIT
