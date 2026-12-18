# amadeus-travel-builder-mistral-vibe

Use the **Amadeus Travel Builder** skills in **Mistral Vibe** (Vibe Code Web, CLI,
VS Code extension, Desktop). With them installed, ask Vibe to build a travel feature
("a round-trip flight comparison page", "a things-to-do feed for Lisbon", "an airport picker")
and it writes code against the right Amadeus Travel Builder API endpoints.

> **Unofficial.** A community packaging, not affiliated with, endorsed by, or supported by
> Amadeus IT Group or Mistral AI. The skills are Amadeus's own, redistributed **unmodified**
> under Apache-2.0 from
> [AmadeusITGroup/amadeus-travel-toolkit](https://github.com/AmadeusITGroup/amadeus-travel-toolkit/tree/54ac611feadd57c5c26801b4ecf34e2db4eb6e8c/plugins/amadeus-travel-builder).
> For problems in the skills themselves, use the
> [upstream issue tracker](https://github.com/AmadeusITGroup/amadeus-travel-toolkit/issues).

## Why this works without conversion

Vibe loads plugins in the [Agent Plugins 1.0](https://agent-plugins.org) format natively.
The Amadeus plugin already ships a root `plugin.json` in that format, so it works in Vibe
as published. This repository adds what Vibe users need around it: install routes,
a Vibe Code Web guide, and an automated check that Vibe really loads it.

## What's inside

| Skill | What Vibe can build with it |
|---|---|
| `flight-search` | Flight comparison: one-way, return and multi-city, with priced offers and airline deep links |
| `activity-search` | Tours and activities feeds, personalized recommendations, product detail pages |
| `airport-city-search` | "From / to" airport and city typeahead, IATA code lookup |
| `city-search` | City autocomplete, including cities without an airport, with optional airports |
| `nearest-airports` | Airports near a latitude/longitude, sorted by relevance, distance or traffic |
| `airline-code-lookup` | IATA / ICAO airline codes to airline names, one at a time or in batches |

In Vibe, as a plugin, the skills are named `amadeus-travel-builder:<skill>`.

## Install

### Vibe Code Web (browser)

Vibe Code Web only reads skills from the GitHub repository linked to your project, so the
plugin has to be copied into **your own** repository. Vibe does this for you from one prompt.

**→ Follow [docs/vibe-code-web.md](docs/vibe-code-web.md)** (about 15 minutes, browser only).

### Vibe CLI, VS Code extension, Desktop (local)

User-wide (every project):

```bash
curl -fsSL https://raw.githubusercontent.com/haunic/amadeus-travel-builder-mistral-vibe/main/install.sh | bash
```

One project only (run from the project folder; Vibe loads it once you trust the folder):

```bash
curl -fsSL https://raw.githubusercontent.com/haunic/amadeus-travel-builder-mistral-vibe/main/install.sh | bash -s -- --project .
```

Or from a clone, without piping a script from the internet:

```bash
git clone https://github.com/haunic/amadeus-travel-builder-mistral-vibe.git
```

```bash
./amadeus-travel-builder-mistral-vibe/install.sh
```

| Option | Installs to | Skill names |
|---|---|---|
| *(none)* | `~/.vibe/plugins/amadeus-travel-builder/` | `amadeus-travel-builder:flight-search`, … |
| `--project DIR` | `DIR/.vibe/plugins/amadeus-travel-builder/` | `amadeus-travel-builder:flight-search`, … |
| `--skills` | `~/.vibe/skills/<skill>/` | `flight-search`, … |
| `--project-skills DIR` | `DIR/.agents/skills/<skill>/` | `flight-search`, … |

Then restart Vibe or run `/reload-plugins`, and check `/plugins` and `/skills`.
Install **one** way only: plugin and bare skills together load the same skills twice.

Manual install: copy `plugins/amadeus-travel-builder/` to `~/.vibe/plugins/amadeus-travel-builder/`.

## Use

Describe what you want to build:

> Build a round-trip flight comparison page in Next.js using the Amadeus Travel Builder APIs.
> Read AMADEUS_API_KEY and AMADEUS_GATEWAY_URL from environment variables.

If Vibe doesn't pick the skill, name it in the prompt or `@`-mention the plugin.

## API key

The skills write code that **your app** runs with **your** Amadeus Travel Builder API key.
Vibe never needs the key.

- Request access: <https://eu1.ironcladapp.com/public-launch/6aaa463f6f95614fe0f6db9d>
- Keep it server-side, in an environment variable (`AMADEUS_API_KEY`), never in a commit.
- The APIs are free with content and usage limits. Flight search covers
  [a subset of airlines](plugins/amadeus-travel-builder/skills/flight-search/references/merchants.md).

## How this repository stays correct

| Check | How |
|---|---|
| The plugin is byte-for-byte the pinned Amadeus commit | `scripts/sync-upstream.sh` (commit in `UPSTREAM_COMMIT`) |
| Vibe loads it: 6 skills, no issues, no unsupported components | `scripts/check_vibe_load.py`, using Vibe's own loader |
| `install.sh` works in every mode | GitHub Actions, see `.github/workflows/validate.yml` |

The workflow runs on every push and pull request, and weekly against the latest
`mistral-vibe` release.

**Updating to a newer Amadeus version:** put the new upstream commit SHA in
`UPSTREAM_COMMIT`, run `scripts/sync-upstream.sh --update`, run
`python scripts/check_vibe_load.py`, then commit.

## Verification status

- **Verified:** Vibe 3.2.5's plugin loader and skill parser load all 6 skills with no issues
  (CLI, VS Code and Desktop share this engine).
- **Not verified by this repository:** that Vibe Code Web loads plugins committed in a
  project repository. Mistral's docs say Vibe Code Web supports custom skills, but not
  where it reads them from. The web guide includes a 1-minute check and two fallbacks.

## License

Apache-2.0, see [LICENSE](LICENSE) and [NOTICE](NOTICE). "Amadeus" and "Amadeus Travel Builder"
are names of Amadeus IT Group, used here only to identify the origin of the skills.
