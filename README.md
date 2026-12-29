# Pilates MCP Server

Remote [Model Context Protocol](https://modelcontextprotocol.io) server for two pilates studio directories: [Pilates Rehberi](https://www.pilatesrehberi.com) (Türkiye) and [Pilates Studios UK](https://pilatesstudios.uk) (United Kingdom). It lets an AI assistant search studios, read addresses and opening hours, check typical class prices and prepare a request to a studio. Studio owners can connect their own account to read enquiries and update their page.

One process serves both directories. The directory is chosen by the host name of the request, so the data of the two countries never mixes and no tool takes a country parameter.

| Directory | Endpoint | Language, currency | Guide |
|---|---|---|---|
| Pilates Rehberi (Türkiye) | `https://mcp.pilatesrehberi.com/mcp` | Turkish, TRY | https://www.pilatesrehberi.com/mcp |
| Pilates Studios UK | `https://mcp.pilatesstudios.uk/mcp` | British English, GBP | https://pilatesstudios.uk/mcp |

Transport is Streamable HTTP (stateless, `POST`). Searching needs no account and is free. Both endpoints are hosted; there is nothing to install to use them.

## Connect

Use the endpoint of the country you need. The examples use the UK endpoint.

**Claude (web, desktop, mobile)**: open [Connectors](https://claude.ai/customize/connectors) → Add → Add custom connector → paste the endpoint → Continue → No sign-in → Add. Then turn it on from the plus button in a chat.

**Claude Code**

```bash
claude mcp add --transport http pilates-studios-uk https://mcp.pilatesstudios.uk/mcp
claude mcp add --transport http pilates-rehberi https://mcp.pilatesrehberi.com/mcp
```

**ChatGPT (web; Business, Enterprise and Edu workspaces)**: open [chatgpt.com/plugins](https://chatgpt.com/plugins) → plus → Add custom MCP server → paste the endpoint as Server URL → No authentication → Create as a plugin.

**Gemini CLI**

```bash
gemini mcp add --transport http pilates-studios-uk https://mcp.pilatesstudios.uk/mcp
```

**Cursor and other clients that read `mcp.json`**

```json
{
  "mcpServers": {
    "pilates-studios-uk": {
      "url": "https://mcp.pilatesstudios.uk/mcp"
    }
  }
}
```

**VS Code**: Command Palette → `MCP: Add Server` → HTTP → paste the endpoint.

## Tools without an account (`/mcp`)

| Tool | What it does | Main parameters |
|---|---|---|
| `search_studios` | Finds studios by city, district, pilates type or name; in the UK also by outward postcode. | `query`, `city`, `district`, `postcode` (UK), `type`, `sort` (`relevance`, `rating`, `reviews`, `name`), `page`, `limit` (max 25) |
| `get_studio` | Address, opening hours, contact details, services and page content of one studio. | `slug` |
| `list_areas` | Cities with studio counts, or the districts of a city. | `city`, `search` |
| `list_pilates_types` | Pilates types with the slugs used by `search_studios`. | |
| `get_price_ranges` | Typical class prices in a city. An estimate for the area, not a quote from a studio. | `city` |
| `prepare_studio_request` | Prepares a request to one studio or to suitable studios in an area and returns a link. Nothing is sent. | `studioSlug` or `areaPath`, `name`, `phone`, `email`, `message`, `budget`, `preferredTimes` |
| `prepare_studio_signup` | For studio owners: prepares a registration and returns a link. If the studio is already listed, it returns the existing page to claim instead. | `studioName`, `areaPath`, `studioSlug`, `notListed`, contact and address fields |

## Studio account tools (`/account/<key>`)

A studio owner creates a connection key in the studio panel (Account & Security) and adds `https://<endpoint host>/account/<key>` as the server address. The key works only for that studio and only on its own country's endpoint, expires after 90 days and can be revoked in the panel at any time. Treat the address like a password.

| Tool | What it does |
|---|---|
| `list_enquiries`, `get_enquiry`, `get_enquiry_conversation`, `get_enquiry_summary` | Read the enquiries the studio received |
| `get_studio_profile`, `get_setup_progress`, `get_page_stats`, `list_service_options` | Read the studio page, setup steps and statistics |
| `update_opening_hours`, `update_contact`, `update_page_text`, `set_services` | Update the studio page |

Closed to this connection: payments, refunds, deletions, team and permissions, sending messages to customers, address and prices. The API enforces this for every request; the list is not only a client-side rule.

## Example prompts

- "Find five highly rated reformer pilates studios in Lewisham and give me the page links."
- "What do group and private pilates classes usually cost in Manchester?"
- "Prepare a request to this studio for weekday evening group classes and give me the link to confirm."
- "Beşiktaş'ta aletli pilates yapan stüdyoları bul."
- "Summarise the enquiries I received this week." (studio account)

## Example request

```bash
curl -s -X POST https://mcp.pilatesstudios.uk/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_studios","arguments":{"city":"london","limit":1}}}'
```

Response (the text content of the tool result):

```json
{
  "total": 572,
  "page": 1,
  "totalPages": 572,
  "studios": [
    {
      "name": "111 Pilates",
      "slug": "111-pilates-lewisham",
      "url": "https://pilatesstudios.uk/london/lewisham/111-pilates-lewisham",
      "city": "London",
      "district": "Lewisham",
      "postcode": "SE3 9DZ",
      "types": ["Reformer Pilates", "Mat Pilates", "Clinical Pilates"],
      "googleRating": 5,
      "googleReviewCount": 32,
      "verified": false
    }
  ]
}
```

## Drafts, consent and health data

- Requests and registrations are drafts. The tool returns a single-use link that is valid for 7 days. Nothing reaches a studio until the user opens the link, ticks the consents and confirms.
- Health information (injury, pain, illness, pregnancy, surgery) is never collected. A draft that contains it is rejected; the user can tell the studio directly.
- Booking and paying for classes is not possible through the assistant.
- Price range tools never return the source text behind an estimate.

## Development

Requires Node.js 20 or newer.

```bash
npm ci
cp .env.example .env    # fill in the values, then pass them as environment variables
DEFAULT_PROJECT=pr-tr PORT=3911 npm start
npm run typecheck && npm test
npx tsx scripts/smoke.ts http://localhost:3911/mcp mcp.pilatesrehberi.com    # read-only smoke test
```

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port, default `3000` |
| `PILATES_API_BASE` | Backend API root |
| `ASSISTANT_MCP_SERVER_KEY` | Shared secret with the API (at least 32 characters). Without it only the search tools work. |
| `PILATES_API_KEY_TR`, `PILATES_API_KEY_UK` | Optional project client keys; with them the end user's IP is passed on so rate limits apply per person |
| `DEFAULT_PROJECT` | Local only: which directory to serve for an unknown host (`pr-tr` or `ps-gb`) |

Routes: `POST /mcp` (public tools), `POST /account` with `Authorization: Bearer <key>` or `POST /account/<key>` (studio tools), `GET /health`. An unknown host gets `421`.

Deployment uses the `Dockerfile` (port 3000); both host names point to the same application. `ASSISTANT_MCP_SERVER_KEY` must have the same value as in the API.

© Pilates Rehberi. The hosted service and its data are operated by Pilates Rehberi.
