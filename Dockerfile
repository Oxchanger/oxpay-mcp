FROM node:22-alpine
WORKDIR /app
COPY package.json LICENSE README.md SKILL.md ./
COPY bin ./bin
ENTRYPOINT ["node", "/app/bin/oxpay-mcp.mjs"]
