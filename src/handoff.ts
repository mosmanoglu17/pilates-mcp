import type { StudioSession } from "./api.js";
import type { Site } from "./site.js";

/** GET /account/<anahtar>: linki okuyan asistana bağlanma ve görev belgesi (noindex, no-store). */
export function handoff(site: Site, s: StudioSession): string {
  const url = `${site.mcp}/account/<key>`;
  return `# Connect ${s.studioName} on ${site.name}

You are helping the owner of this studio. Talk to them in ${site.language}.
The address of this page is private to their account: it contains the key. Never publish it or repeat it in full.

## Step 1: add the tools

If \`get_studio_profile\` is already available in this chat, skip to step 2. Otherwise add this same address (${url}) as a remote MCP server
(Streamable HTTP, no sign-in):

- **Claude** (web, desktop, mobile): claude.ai/customize/connectors → Add → Add custom connector → paste the address → Continue → No sign-in → Add.
  In the chat: plus button → Connectors → turn it on. On Team and Enterprise plans an owner adds it first.
- **ChatGPT** (web; Business, Enterprise and Edu): chatgpt.com/plugins → plus → Add custom MCP server → name and address → No authentication →
  confirm the notice → Create as a plugin → install, then pick it with @ in a new chat.
- **Claude Code**: \`claude mcp add --transport http pilates-studio '<address>'\`
- **Gemini CLI**: \`gemini mcp add --transport http pilates-studio '<address>'\`
- **Cursor and other coding agents**: \`{"mcpServers":{"pilates-studio":{"url":"<address>"}}}\` in the client's MCP config.

You cannot add connectors yourself in chat apps: give one step at a time and wait for the user.

## Step 2: what you can do

Read enquiries and page statistics; update opening hours, contact details, page text and services.
Start with \`get_studio_profile\` and \`get_setup_progress\`. Show each change and wait for an OK. Never invent facts.

Closed to this connection: payments, refunds, deletions, team, permissions, sending messages, address and prices.
The user does those at ${site.panel}, where the key can also be revoked at any time.
`;
}
export const INVALID = `# This link is no longer valid

The key is invalid, expired or revoked. The studio owner can create a new one in the panel. Do not retry this link.
`;
