# BUILD REPORT — gomobile

Clean-room rebuild of `com.esimgomobile/esimgomobile` v0.1.0
(remote-only MCP server at `https://mcp.esimgomobile.com/mcp`), regenerated
2026-12-06 as a forwarding client for Publish Wave 33 (the
original build tree was deleted by the 2026-11-27 storage
cleanup; this tree was regenerated from the surviving spec
and parity fixture). Package: `@reneturcios/gomobile`
0.1.0, registry name `io.github.CloudCorpRecords/gomobile`.

## Surface built

Full surface: **36 of 36 captured tools built**, no omissions.

| Tool | Required fields as served |
|------|---------------------------|
| `run_speed_test` | — |
| `get_public_ip` | — |
| `check_roaming_status` | home_country, current_country |
| `measure_latency` | destination |
| `grade_connection_quality` | download_mbps, upload_mbps, ping_ms |
| `detect_captive_portal` | — |
| `check_dns_leaks` | — |
| `get_wifi_security_checklist` | — |
| `lookup_speed_requirements` | activity |
| `check_coverage` | country |
| `estimate_data_usage` | days, hours_per_day, usage_profile |
| `calculate_roaming_cost` | days, home_carrier_daily_rate_usd |
| `plan_multi_country_esim` | countries |
| `check_device_compatibility` | device_model |
| `check_carrier_lock` | — |
| `find_best_network` | city, country |
| `get_airport_connectivity` | airport_code |
| `find_free_wifi` | city |
| `get_country_fact_sheet` | country |
| `check_internet_freedom` | country |
| `get_installation_guide` | os, method |
| `troubleshoot_esim` | symptom |
| `lookup_apn_settings` | carrier |
| `setup_dual_sim` | — |
| `setup_data_saver` | os |
| `format_international_number` | from_country, to_country, phone_number |
| `calculate_data_budget` | plan_gb, used_gb |
| `list_available_plans` | — |
| `recommend_plan` | countries, days, usage_profile |
| `get_travel_data_checklist` | country |
| `search_plans` | — |
| `get_plan_details` | plan_id |
| `compare_plans` | plan_ids |
| `validate_order_draft` | plan_id |
| `plan_trip` | countries, days, usage_profile |
| `list_country_networks` | country |

Each served tool carries exactly the keys
`description, inputSchema, name, title`, exactly as captured. The tool literals
were generated programmatically from
`harness/fixtures/esimgomobile-tools.json` by
`publish/wave33-work/gen_wave33.py` (parse + re-serialise,
template substitution into `src/forward.ts`) — never
retyped — and a post-generation check (the
registration-integrity test suite, plus the parity
harness) confirmed the served literals deep-equal the
fixture's 36 tool objects, in order. Tools are
registered via the MCP SDK low-level Server API
(`ListToolsRequestSchema` / `CallToolRequestSchema`
handlers), not McpServer+zod.

## Fixture conflicts

**None.** The spec and the fixture agree on the tools'
names, descriptions, required fields and property shapes.

## Labelled reconstructions (from the spec's Wire section)

- Upstream endpoint pinned: `https://mcp.esimgomobile.com/mcp`.
- Env override `GOMOBILE_MCP_URL` — labelled reconstruction.
- The registry record declares NO headers on the remote:
  no auth header is ever sent, under any environment.
  Tests assert that no `Authorization` header (and no
  `X-API-Key` header) is sent with an empty environment,
  with a key-style variable present, and with
  `AUTHORIZATION` / `API_KEY` variables present.
- Error rendering `gomobile error:` text for upstream
  failures — labelled reconstruction.
- Upstream results pass through verbatim, including
  `isError` and extra fields. tools/call is forwarded as
  streamable-HTTP JSON-RPC: initialize (protocolVersion
  `2025-03-26`) → notifications/initialized → tools/call,
  honouring `Mcp-Session-Id` when issued; plain-JSON and
  SSE replies are both parsed. The forwarding core takes
  an injectable fetch; tests stub the upstream — no live
  network calls in tests.

## Deviations

None beyond the regeneration itself: this tree was rebuilt from the surviving spec + fixture after the 2026-11-27 storage cleanup deleted the original build.

## Lockfile

- Route: generated clean from birth in the build dir with no
  `node_modules` and no pre-existing lockfile:
  `npm install --package-lock-only --ignore-scripts --offline`
  (Route 3), then node_modules populated with `npm ci`.
- Parses as JSON; `name` == `@reneturcios/gomobile`.
- Package entries: **128**.
- sha256: `9245aad176cfebda484f407a0f9146fc06639a70ca1f5934b0e62c8a9a698011`.

## server.json

- Description exactly: "eSIM Go travel connectivity toolkit: plan catalog, coverage, roaming costs, setup guides." — **89 characters**.
- npm package entry carries `"version": "0.1.0"`; the OCI entry
  (`ghcr.io/cloudcorprecords/gomobile:0.1.0`) carries **no**
  `version` field. Both entries carry packageArguments
  `[(type: positional, value: mcp)]` and transport stdio.
  Dockerfile (node:20-alpine, both stages) carries the label
  `io.modelcontextprotocol.server.name="io.github.CloudCorpRecords/gomobile"`.
  Container workflow `IMAGE` is `ghcr.io/cloudcorprecords/gomobile`
  and its smoke test asserts the server name `gomobile`.

## Verification (all run 2026-12-06, Publish Wave 33 prep + gates)

1. `npx tsc --noEmit` → exit 0.
2. `npm run build` → exit 0; real `dist/` produced (cli, forward,
   index, mcp, types — .js, .d.ts, .js.map each).
3. `node dist/cli.js --version` → `0.1.0` (covered by the CLI test suite).
4. `npm test` (fixture present) → **53 tests, 53 pass,
   0 fail, 0 skipped** (registration-integrity suite deep-equals the
   served tools/list against the fixture's 36 tools; plus session
   handling/reuse, env override, the no-Authorization-header assertions
   under every environment, verbatim argument forwarding and result
   pass-through including upstream isError, SSE parsing, error
   rendering, MCP-layer validation, and CLI behaviour).
5. In-tree repro (the exact 20 publish files in a scratch tree,
   fixture absent) → 49 pass, 0 fail, exactly
   4 fixture-guard skips.
6. Parity: `python3 harness/parity.py --original harness/fixtures/esimgomobile-tools.json --rebuild "stdio:node builds/gomobile/dist/cli.js mcp" --out builds/gomobile/parity-out` -> **verdict PASS, parity 100.0** (36/36 identical, 0 missing, 0 extra). Output in `parity-out/`.
7. Fresh gates: mcpaudit PASS 100/100 grade
   A issues={'SCHEMA_NO_PROPERTIES': 7} (info-only where present);
   mcpvet REVIEW risk 50
   findings ['CAP-ENV-NET', 'CAP-FS-NET'] — the standard pair
   ACCEPTED-WITH-RATIONALE under GATE-POLICY.md (network-API class:
   env evidence is the documented endpoint configuration read in
   src; filesystem and shell evidence solely in test files; network
   is workflow plumbing plus the src fetch to the documented
   upstream).

