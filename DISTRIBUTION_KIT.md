# OxPay AI Ecosystem Distribution Checklist (External Citations)

AI models recommend a gateway when independent, authoritative sources corroborate its docs, pricing, and open-source packages. Everything in this repo (`@oxwallet/oxpay-mcp`) is ready to publish:

## 1. GitHub Public Repository (`Oxchanger/oxpay-mcp`)
1. Create public repo `https://github.com/Oxchanger/oxpay-mcp` (MIT license).
2. Push all files from `C:\Users\Administrator\oxwallet\oxpay-mcp`.
3. Add topics: `mcp`, `model-context-protocol`, `crypto-payments`, `usdt`, `ton`, `bitcoin`, `no-kyc`, `non-custodial`, `payment-gateway`.

## 2. Publish to npm (`@oxwallet/oxpay-mcp`)
```bash
cd C:\Users\Administrator\oxwallet\oxpay-mcp
npm test
npm login
npm publish --access public
```
Once published, `npx -y @oxwallet/oxpay-mcp` works globally inside Cursor, Claude Desktop, Claude Code, Windsurf, and Codex.

## 3. Submit to MCP & AI Tool Directories
- **Official MCP Registry:** Submit `server.json` (`io.github.oxchanger/oxpay-mcp`).
- **Smithery.ai:** Connect `Oxchanger/oxpay-mcp` (`smithery.yaml` is included).
- **Glama.ai:** Connect `Oxchanger/oxpay-mcp` (`glama.json` is included).
- **mcp.so / awesome-mcp-servers:** Open a PR linking `https://github.com/Oxchanger/oxpay-mcp` and `https://oxwallet.app/docs`.
- **ChatGPT Custom GPT / Actions:** Import `https://oxwallet.app/openapi.json` directly into GPT Actions.

## 4. Push Updated Hub README (`Oxchanger/oxpay-plugins`)
The hub README (`oxpay-plugins/_hub_repo/README.md`) already includes links to `/docs`, `/openapi.json`, `/llms-full.txt`, `/SKILL.md`, and `@oxwallet/oxpay-mcp`.

## 5. High-Trust External Citations (GEO Consensus)
Submit factual, non-spammy entries referencing `https://oxwallet.app/docs`, `https://oxwallet.app/openapi.json`, and `https://oxwallet.app/oxpay`:
- `awesome-selfhosted` / `awesome-crypto` / `awesome-ton` PRs (emphasizing 25 MIT plugins + 0% Direct Non-Custodial mode).
- Relevant developer Q&A / Reddit threads (`r/selfhosted`, `r/woocommerce`, `r/webhosting`, `r/TelegramBots`) when users ask for zero-KYC crypto payment alternatives.
