# gomobile

eSIM Go travel connectivity toolkit: plan catalog, coverage, roaming costs, setup guides. gomobile is a local forwarding client for the hosted MCP service at mcp.esimgomobile.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`run_speed_test`** — Use when the user wants to measure their current internet speed.
- **`get_public_ip`** — Use when the user asks for their public IP address.
- **`check_roaming_status`** — Use when the user wants to know whether they are currently roaming. Required: `home_country`, `current_country`.
- **`measure_latency`** — Use when the user wants the network latency to a host. Required: `destination`.
- **`grade_connection_quality`** — Use when the user gives you download/upload speed and ping numbers and wants a verdict. Required: `download_mbps`, `upload_mbps`, `ping_ms`.
- **`detect_captive_portal`** — Use when the user is on hotel/airport/cafe Wi-Fi and suspects a login page is blocking them.
- **`check_dns_leaks`** — Use when the user wants to check whether their DNS queries leak outside their VPN.
- **`get_wifi_security_checklist`** — Use when the user is about to use public, hotel, or airport Wi-Fi.
- **`lookup_speed_requirements`** — Use when the user asks how much bandwidth an activity needs (video calls, 4K streaming, gaming). Required: `activity`.
- **`check_coverage`** — Use when the user asks whether a country is covered by esimgomobile plans. Required: `country`.
- **`estimate_data_usage`** — Use when the user is planning a trip and asks how much mobile data they need. Required: `days`, `hours_per_day`, `usage_profile`.
- **`calculate_roaming_cost`** — Use when the user wants to compare their home carrier's roaming fees against a travel eSIM. Required: `days`, `home_carrier_daily_rate_usd`.
- **`plan_multi_country_esim`** — Use when the user has a multi-country itinerary and asks which eSIM plan type fits. Required: `countries`.
- **`check_device_compatibility`** — Use when the user asks whether their phone supports eSIM. Required: `device_model`.
- **`check_carrier_lock`** — Use when the user needs to check whether their phone is carrier-unlocked (required for travel eSIMs).
- **`find_best_network`** — Use when the user asks which mobile network is best in a specific city. Required: `city`, `country`.
- **`get_airport_connectivity`** — Use when the user asks about connectivity at an airport (Wi-Fi, SIM vendors, eSIM tips). Required: `airport_code`.
- **`find_free_wifi`** — Use when the user asks where to find free Wi-Fi in a city. Required: `city`.
- **`get_country_fact_sheet`** — Use when the user asks about mobile networks, eSIM support, or Wi-Fi in a country. Required: `country`.
- **`check_internet_freedom`** — Use when the user asks about internet restrictions in a country (VoIP blocks, firewalls). Required: `country`.
- **`get_installation_guide`** — Use when the user needs step-by-step eSIM installation instructions. Required: `os`, `method`.
- **`troubleshoot_esim`** — Use when the user's eSIM isn't working. Required: `symptom`.
- **`lookup_apn_settings`** — Use when the user needs APN settings for a carrier after installing an eSIM. Required: `carrier`.
- **`setup_dual_sim`** — Use when the user runs a home line plus a travel eSIM and needs the right configuration.
- **`setup_data_saver`** — Use when the user wants to stretch a travel data plan. Required: `os`.
- **`format_international_number`** — Use when the user needs to dial a local number internationally. Required: `from_country`, `to_country`, `phone_number`.
- **`calculate_data_budget`** — Use when the user asks how much of their plan data is left or how to ration it over a trip. Required: `plan_gb`, `used_gb`.
- **`list_available_plans`** — Use when the user asks what esimgomobile plans exist or what an eSIM costs.
- **`recommend_plan`** — Use when the user says where they're going, for how long, and roughly how much they'll use data, and wants a concrete plan pick. Required: `countries`, `days`, `usage_profile`.
- **`get_travel_data_checklist`** — Use when the user is preparing a trip and wants one pass over everything data-related for a country: networks, eSIM support, internet freedom, device check and install steps. Required: `country`.
- **`search_plans`** — Use when the user wants to browse or filter esimgomobile plans - by type (data packs, monthly, day passes), max price, minimum GB, coverage scope, or cheapest per-GB.
- **`get_plan_details`** — Use when the user asks about one specific esimgomobile plan by id - price, data allowance, validity, coverage scope, per-GB unit price, and where to buy. Required: `plan_id`.
- **`compare_plans`** — Use when the user is choosing between 2-4 esimgomobile plans. Required: `plan_ids`.
- **`validate_order_draft`** — Use when the user is about to buy and wants everything checked first - the eSIM Go validate-style dry run. Required: `plan_id`.
- **`plan_trip`** — Use when the user gives an itinerary (countries + days + usage) and wants the full answer in one call: estimated data need, best published plan pick with an alternative, and a per-country networks/eSIM/freedom brief. Required: `countries`, `days`, `usage_profile`.
- **`list_country_networks`** — Use when the user asks which mobile networks operate in a country, or for eSIM support / Wi-Fi / internet-freedom facts for one country - the eSIM Go /networks parity endpoint, from esimgomobile's built-in reference. Required: `country`.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/gomobile mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "gomobile": {
      "command": "npx",
      "args": ["-y", "@reneturcios/gomobile", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/gomobile
docker run --rm ghcr.io/cloudcorprecords/gomobile run_speed_test '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
gomobile run_speed_test '{}'
gomobile get_public_ip '{}'
gomobile --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `GOMOBILE_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://mcp.esimgomobile.com/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so gomobile sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `gomobile error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The full captured surface is 36 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
