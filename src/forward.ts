/**
 * gomobile core: a forwarding client for the hosted
 * MCP server at https://mcp.esimgomobile.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://mcp.esimgomobile.com/mcp
 * and may be replaced with the GOMOBILE_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `gomobile error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://mcp.esimgomobile.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/esimgomobile-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "description": "Use when the user wants to measure their current internet speed. Runs a real download/ping measurement in the interactive widget and reports Mbps, ping, and a quality grade.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "run_speed_test",
    "title": "Speed Test"
  },
  {
    "description": "Use when the user asks for their public IP address. Returns the IP address the request arrives from, as seen by the server edge.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "get_public_ip",
    "title": "What's My IP"
  },
  {
    "description": "Use when the user wants to know whether they are currently roaming. Compares their home country against the country they are in now.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "home_country": {
          "type": "string",
          "description": "User's home country, e.g. United States"
        },
        "current_country": {
          "type": "string",
          "description": "Country the user is currently in"
        }
      },
      "required": [
        "home_country",
        "current_country"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "check_roaming_status",
    "title": "Am I Roaming?"
  },
  {
    "description": "Use when the user wants the network latency to a host. Performs a real HTTPS HEAD request from the deployment edge and reports round-trip time to first byte in milliseconds.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "destination": {
          "type": "string",
          "description": "Hostname or public IP to probe, e.g. example.com or 8.8.8.8"
        }
      },
      "required": [
        "destination"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "measure_latency",
    "title": "Latency to Destination"
  },
  {
    "description": "Use when the user gives you download/upload speed and ping numbers and wants a verdict. Grades the connection Excellent/Good/Fair/Poor with practical advice.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "download_mbps": {
          "type": "number",
          "description": "Download speed in Mbps"
        },
        "upload_mbps": {
          "type": "number",
          "description": "Upload speed in Mbps"
        },
        "ping_ms": {
          "type": "number",
          "description": "Ping in milliseconds"
        }
      },
      "required": [
        "download_mbps",
        "upload_mbps",
        "ping_ms"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "grade_connection_quality",
    "title": "Connection Quality"
  },
  {
    "description": "Use when the user is on hotel/airport/cafe Wi-Fi and suspects a login page is blocking them. Gives a step-by-step guided check — no automatic probing.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "detect_captive_portal",
    "title": "Captive Portal / Public Wi-Fi Detector"
  },
  {
    "description": "Use when the user wants to check whether their DNS queries leak outside their VPN. Gives a guided manual check — browsers cannot run automatic DNS probes.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "check_dns_leaks",
    "title": "DNS Leak Test"
  },
  {
    "description": "Use when the user is about to use public, hotel, or airport Wi-Fi. Returns a practical safety checklist.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "get_wifi_security_checklist",
    "title": "Wi-Fi Security Checklist"
  },
  {
    "description": "Use when the user asks how much bandwidth an activity needs (video calls, 4K streaming, gaming). Looks up reference requirements from a built-in table.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "activity": {
          "type": "string",
          "description": "Activity, e.g. '4K streaming', 'video calls', 'gaming'"
        }
      },
      "required": [
        "activity"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "lookup_speed_requirements",
    "title": "Speed Needed For"
  },
  {
    "description": "Use when the user asks whether a country is covered by esimgomobile plans. Answers from esimgomobile's own published plan catalog (live-checked) plus the built-in country network reference.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "country": {
          "type": "string",
          "description": "Country to check, e.g. Japan"
        }
      },
      "required": [
        "country"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "check_coverage",
    "title": "Coverage Checker"
  },
  {
    "description": "Use when the user is planning a trip and asks how much mobile data they need. Estimates from trip days, daily hours online, and a light/moderate/heavy usage profile, then suggests a plan size.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "days": {
          "type": "number",
          "exclusiveMinimum": 0,
          "description": "Trip length in days"
        },
        "hours_per_day": {
          "type": "number",
          "exclusiveMinimum": 0,
          "description": "Hours online per day"
        },
        "usage_profile": {
          "type": "string",
          "enum": [
            "light",
            "moderate",
            "heavy"
          ],
          "description": "Usage profile"
        }
      },
      "required": [
        "days",
        "hours_per_day",
        "usage_profile"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "estimate_data_usage",
    "title": "Data Usage Estimator"
  },
  {
    "description": "Use when the user wants to compare their home carrier's roaming fees against a travel eSIM. Compares a user-supplied carrier day-pass rate with an illustrative travel-eSIM daily rate.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "days": {
          "type": "number",
          "exclusiveMinimum": 0,
          "description": "Trip length in days"
        },
        "home_carrier_daily_rate_usd": {
          "type": "number",
          "minimum": 0,
          "description": "Home carrier roaming day-pass price in USD"
        }
      },
      "required": [
        "days",
        "home_carrier_daily_rate_usd"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "calculate_roaming_cost",
    "title": "Roaming Cost Calculator"
  },
  {
    "description": "Use when the user has a multi-country itinerary and asks which eSIM plan type fits. Recommends single-country vs regional vs global plans from the country list.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "countries": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1
          },
          "minItems": 1,
          "description": "Countries on the itinerary"
        }
      },
      "required": [
        "countries"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "plan_multi_country_esim",
    "title": "Multi-Country Guide"
  },
  {
    "description": "Use when the user asks whether their phone supports eSIM. Checks the model against a built-in device table, with a manual fallback check.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "device_model": {
          "type": "string",
          "description": "Device model, e.g. 'iPhone 13', 'Galaxy S23'"
        }
      },
      "required": [
        "device_model"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "check_device_compatibility",
    "title": "Device Compatibility"
  },
  {
    "description": "Use when the user needs to check whether their phone is carrier-unlocked (required for travel eSIMs). Walks through the check on iPhone and Android.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "check_carrier_lock",
    "title": "Carrier-Lock Check"
  },
  {
    "description": "Use when the user asks which mobile network is best in a specific city. Ranks operators by observed cell-tower density from the OpenCelliD open dataset — a coverage proxy, not a speed measurement.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "city": {
          "type": "string",
          "description": "City, e.g. Tokyo"
        },
        "country": {
          "type": "string",
          "description": "Country, e.g. Japan"
        }
      },
      "required": [
        "city",
        "country"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "find_best_network",
    "title": "Best Network by City"
  },
  {
    "description": "Use when the user asks about connectivity at an airport (Wi-Fi, SIM vendors, eSIM tips). Answers from a researched dataset of major international airports: free Wi-Fi details, where to buy a SIM, and eSIM options on arrival.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "airport_code": {
          "type": "string",
          "description": "IATA airport code, e.g. NRT"
        }
      },
      "required": [
        "airport_code"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "get_airport_connectivity",
    "title": "Airport Connectivity"
  },
  {
    "description": "Use when the user asks where to find free Wi-Fi in a city. Queries the live OpenStreetMap directory (Nominatim geocoding + Overpass) for community-mapped free Wi-Fi hotspots near the city.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "city": {
          "type": "string",
          "description": "City to search in"
        }
      },
      "required": [
        "city"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "find_free_wifi",
    "title": "Free Wi-Fi Finder"
  },
  {
    "description": "Use when the user asks about mobile networks, eSIM support, or Wi-Fi in a country. Returns a fact sheet from a built-in table, with general guidance where a country isn't listed.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "country": {
          "type": "string",
          "description": "Country, e.g. Japan"
        }
      },
      "required": [
        "country"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "get_country_fact_sheet",
    "title": "Country Connectivity Fact Sheet"
  },
  {
    "description": "Use when the user asks about internet restrictions in a country (VoIP blocks, firewalls). Returns a high-level snapshot from a built-in table — not legal advice.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "country": {
          "type": "string",
          "description": "Country, e.g. UAE"
        }
      },
      "required": [
        "country"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "check_internet_freedom",
    "title": "Internet Freedom Check"
  },
  {
    "description": "Use when the user needs step-by-step eSIM installation instructions. Covers iPhone and Android, via QR code or manual entry.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "os": {
          "type": "string",
          "enum": [
            "ios",
            "android"
          ],
          "description": "Phone OS"
        },
        "method": {
          "type": "string",
          "enum": [
            "qr",
            "manual"
          ],
          "description": "Install method"
        }
      },
      "required": [
        "os",
        "method"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "get_installation_guide",
    "title": "Installation Guide"
  },
  {
    "description": "Use when the user's eSIM isn't working. Diagnoses common problems: no service, no data, slow data, QR issues, activation failures, calls not working.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "symptom": {
          "type": "string",
          "enum": [
            "no_service",
            "no_data",
            "slow_data",
            "qr_wont_scan",
            "cant_activate",
            "calls_not_working"
          ],
          "description": "What is going wrong"
        }
      },
      "required": [
        "symptom"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "troubleshoot_esim",
    "title": "Troubleshooter"
  },
  {
    "description": "Use when the user needs APN settings for a carrier after installing an eSIM. Looks up a built-in APN table; most travel eSIMs configure automatically.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "carrier": {
          "type": "string",
          "description": "Carrier or region, e.g. T-Mobile, UK, EU roaming"
        }
      },
      "required": [
        "carrier"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "lookup_apn_settings",
    "title": "APN Lookup"
  },
  {
    "description": "Use when the user runs a home line plus a travel eSIM and needs the right configuration. Explains which line handles data, calls, and iMessage, and how to avoid roaming charges.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "primary_use": {
          "type": "string",
          "description": "Main goal, e.g. 'keep my number reachable', 'cheapest data'"
        }
      },
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "setup_dual_sim",
    "title": "Dual-SIM Helper"
  },
  {
    "description": "Use when the user wants to stretch a travel data plan. Gives OS-specific steps: low-data mode, background limits, offline maps and downloads.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "os": {
          "type": "string",
          "enum": [
            "ios",
            "android"
          ],
          "description": "Phone OS"
        }
      },
      "required": [
        "os"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "setup_data_saver",
    "title": "Data-Saver Setup"
  },
  {
    "description": "Use when the user needs to dial a local number internationally. Formats a local phone number for calling between two countries, using a built-in dialing-code table.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "from_country": {
          "type": "string",
          "description": "Country you're calling from"
        },
        "to_country": {
          "type": "string",
          "description": "Country you're calling to"
        },
        "phone_number": {
          "type": "string",
          "description": "Local number as written locally, e.g. 06 12 34 56 78"
        }
      },
      "required": [
        "from_country",
        "to_country",
        "phone_number"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "format_international_number",
    "title": "Dialing Helper"
  },
  {
    "description": "Use when the user asks how much of their plan data is left or how to ration it over a trip. Computes remaining data, daily budget and end-of-trip projection from the plan size and usage so far (which the user's phone reports exactly).",
    "inputSchema": {
      "type": "object",
      "properties": {
        "plan_gb": {
          "type": "number",
          "exclusiveMinimum": 0,
          "description": "Plan size in GB, e.g. 5"
        },
        "used_gb": {
          "type": "number",
          "minimum": 0,
          "description": "Data already used in GB — the phone shows this in Settings > Cellular / Network & Internet"
        },
        "days_total": {
          "type": "number",
          "exclusiveMinimum": 0,
          "description": "Trip or validity length in days"
        },
        "days_elapsed": {
          "type": "number",
          "minimum": 0,
          "description": "Days already gone"
        }
      },
      "required": [
        "plan_gb",
        "used_gb"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "calculate_data_budget",
    "title": "Data Budget Calculator"
  },
  {
    "description": "Use when the user asks what esimgomobile plans exist or what an eSIM costs. Lists the real, currently published plan catalog with USD prices (live-checked against esimgomobile.com).",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "list_available_plans",
    "title": "Available Plans"
  },
  {
    "description": "Use when the user says where they're going, for how long, and roughly how much they'll use data, and wants a concrete plan pick. Estimates the GB need, then picks the cheapest matching plan from the real published catalog with prices.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "countries": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1
          },
          "minItems": 1,
          "description": "Countries on the itinerary"
        },
        "days": {
          "type": "number",
          "exclusiveMinimum": 0,
          "description": "Trip length in days"
        },
        "usage_profile": {
          "type": "string",
          "enum": [
            "light",
            "moderate",
            "heavy"
          ],
          "description": "Usage profile"
        }
      },
      "required": [
        "countries",
        "days",
        "usage_profile"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "recommend_plan",
    "title": "Plan Recommender"
  },
  {
    "description": "Use when the user is preparing a trip and wants one pass over everything data-related for a country: networks, eSIM support, internet freedom, device check and install steps. Composes the built-in country, freedom, device and install references.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "country": {
          "type": "string",
          "description": "Destination country"
        },
        "os": {
          "type": "string",
          "enum": [
            "ios",
            "android"
          ],
          "description": "Phone OS for install steps (default ios)"
        },
        "device_model": {
          "type": "string",
          "description": "Phone model for a compatibility check"
        }
      },
      "required": [
        "country"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "get_travel_data_checklist",
    "title": "Travel Data Checklist"
  },
  {
    "description": "Use when the user wants to browse or filter esimgomobile plans - by type (data packs, monthly, day passes), max price, minimum GB, coverage scope, or cheapest per-GB. Reads the live published catalog (snapshot fallback, labeled).",
    "inputSchema": {
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "enum": [
            "all",
            "data_packs",
            "monthly",
            "day_passes"
          ],
          "description": "Plan type filter (default all)"
        },
        "max_price_usd": {
          "type": "number",
          "exclusiveMinimum": 0,
          "description": "Only plans at or under this USD price"
        },
        "min_gb": {
          "type": "number",
          "exclusiveMinimum": 0,
          "description": "Only plans with at least this many GB (fair-use plans always match)"
        },
        "scope": {
          "type": "string",
          "enum": [
            "any",
            "single_country",
            "regional",
            "global"
          ],
          "description": "Coverage scope filter (default any)"
        },
        "sort": {
          "type": "string",
          "enum": [
            "price",
            "gb",
            "per_gb"
          ],
          "description": "Sort order (default price)"
        }
      },
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "search_plans",
    "title": "Search Plans"
  },
  {
    "description": "Use when the user asks about one specific esimgomobile plan by id - price, data allowance, validity, coverage scope, per-GB unit price, and where to buy.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "plan_id": {
          "type": "string",
          "minLength": 1,
          "description": "Plan id, e.g. data-pack-20gb (see search_plans for ids)"
        }
      },
      "required": [
        "plan_id"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "get_plan_details",
    "title": "Plan Details"
  },
  {
    "description": "Use when the user is choosing between 2-4 esimgomobile plans. Side-by-side price, data, validity, scope and per-GB unit price, with a best-value pick. No competitor API offers this.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "plan_ids": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1
          },
          "minItems": 2,
          "maxItems": 4,
          "description": "2-4 plan ids to compare (see search_plans)"
        }
      },
      "required": [
        "plan_ids"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "compare_plans",
    "title": "Compare Plans"
  },
  {
    "description": "Use when the user is about to buy and wants everything checked first - the eSIM Go validate-style dry run. Verifies the plan id exists, quantity (1-50), device eSIM compatibility, and single-country scope against the itinerary, then gives a published-price estimate. Places no order and charges nothing.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "plan_id": {
          "type": "string",
          "minLength": 1,
          "description": "Plan id (see search_plans)"
        },
        "quantity": {
          "type": "integer",
          "minimum": 1,
          "maximum": 50,
          "description": "Quantity 1-50 (default 1)"
        },
        "device_model": {
          "type": "string",
          "description": "Phone model for an eSIM compatibility check"
        },
        "countries": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1
          },
          "description": "Destination countries, for scope validation"
        }
      },
      "required": [
        "plan_id"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "validate_order_draft",
    "title": "Validate Order (Dry Run)"
  },
  {
    "description": "Use when the user gives an itinerary (countries + days + usage) and wants the full answer in one call: estimated data need, best published plan pick with an alternative, and a per-country networks/eSIM/freedom brief. Composite over the live catalog and built-in country references.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "countries": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1
          },
          "minItems": 1,
          "maxItems": 10,
          "description": "Countries on the itinerary, in order"
        },
        "days": {
          "type": "number",
          "exclusiveMinimum": 0,
          "maximum": 365,
          "description": "Trip length in days"
        },
        "usage_profile": {
          "type": "string",
          "enum": [
            "light",
            "moderate",
            "heavy"
          ],
          "description": "Usage profile"
        }
      },
      "required": [
        "countries",
        "days",
        "usage_profile"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "plan_trip",
    "title": "Trip Planner"
  },
  {
    "description": "Use when the user asks which mobile networks operate in a country, or for eSIM support / Wi-Fi / internet-freedom facts for one country - the eSIM Go /networks parity endpoint, from esimgomobile's built-in reference.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "country": {
          "type": "string",
          "minLength": 1,
          "description": "Country name, e.g. Japan"
        }
      },
      "required": [
        "country"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "list_country_networks",
    "title": "Country Networks"
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `gomobile error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class GomobileClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).GOMOBILE_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "gomobile", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): GomobileClient {
  return new GomobileClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new GomobileClient(deps).callTool(name, args);
}
