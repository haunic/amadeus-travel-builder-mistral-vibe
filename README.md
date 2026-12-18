# Aether — Spatial Flight Metasearch

A production-oriented flight metasearch experience built with Next.js, strict TypeScript, Tailwind CSS, Framer Motion, and React Three Fiber. The interface combines an interactive aerospace HUD with a shader globe, atmospheric particles, draw-on route tubes, aircraft contrails, camera sweeps, keyboard-accessible IATA autocomplete, filtering, and a spatial boarding-pass drawer.

The repository also includes the Amadeus Travel Builder plugin under `.vibe/plugins/amadeus-travel-builder`.

## Run locally

Requirements: Node.js 22 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

The app works immediately without credentials in demo mode. Demo searches use the built-in airport directory and deterministic offers so the complete interface, filters, and 3D routes can be tested offline.

## Amadeus providers

Credentials are read only by server-side route handlers. Never expose them through `NEXT_PUBLIC_` variables or client code.

| Priority | Mode | Required environment |
| --- | --- | --- |
| 1 | Amadeus Travel Builder | `AMADEUS_API_KEY`, optional `AMADEUS_GATEWAY_URL` |
| 2 | Amadeus Self-Service | `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`, optional `AMADEUS_SELF_SERVICE_BASE_URL` |
| 3 | Deterministic demo | No credentials |

Travel Builder defaults to `https://api.amadeus.com`. Self-Service defaults to `https://test.api.amadeus.com`. To request Travel Builder access, use the [Amadeus API access form](https://eu1.ironcladapp.com/public-launch/6aaa463f6f95614fe0f6db9d) and accept its terms.

Example `.env.local` for Travel Builder:

```bash
AMADEUS_GATEWAY_URL=https://api.amadeus.com
AMADEUS_API_KEY=your_server_only_key
```

Example `.env.local` for Self-Service:

```bash
AMADEUS_SELF_SERVICE_BASE_URL=https://test.api.amadeus.com
AMADEUS_CLIENT_ID=your_client_id
AMADEUS_CLIENT_SECRET=your_client_secret
```

## Application routes

- `GET /api/locations?query=Paris` — ranked airport and city autocomplete with coordinates.
- `GET /api/flights/search` — validated one-way or round-trip flight search with passengers, cabin, and currency.

Both routes use `Cache-Control: no-store`. Upstream authentication, response normalization, coordinate enrichment, and error handling remain on the server.

## Verification

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

The unit tests cover coordinate conversion, great-circle distance, emissions estimates, request validation, and composable flight filtering/sorting.

## Project structure

```text
src/
  app/
    api/flights/search/   Flight search route handler
    api/locations/        Airport and city autocomplete
    layout.tsx            Fonts, metadata, and viewport
    page.tsx              Application entry
  components/
    canvas/               Client-only globe, camera, arcs, aircraft, and particles
    ui/                   Search, filters, offer cards, and boarding pass
    flight-search-app.tsx Application state and layout
  lib/
    amadeus/              Provider configuration, authentication, and normalization
    airports.ts           Built-in global airport coordinate directory
    flight-filters.ts     Filtering and sorting
    geo.ts                Coordinate and emissions utilities
    types.ts              Shared strict domain model
```

## Production notes

- Every WebGL canvas is loaded through a client-only dynamic import with `ssr: false`.
- Camera movement, aircraft, orbital decoration, and particle bursts respect reduced-motion preferences.
- Empty HUD areas pass pointer events through to the globe; the Flight deck reset button restores route framing with a camera sweep.
- Origin and destination comboboxes support names, city names, airport names, and exact or partial IATA codes, with arrow-key and Enter selection.
- Airport-local departure and arrival times are rendered as returned rather than converted to the viewer's timezone.
- Travel Builder booking deep links are used unchanged. Self-Service and demo offers use a flight-search handoff when a merchant deep link is unavailable.
- CO₂ values are estimates per traveler based on great-circle segment distance, not inventoried aircraft emissions.
- Declarative Three.js resources are disposed by React Three Fiber; manually created shader resources are disposed on unmount.
- Deploy to any Next.js-compatible Node.js host and configure the selected Amadeus provider through secret environment variables.
