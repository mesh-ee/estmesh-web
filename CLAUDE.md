# EstMeshWeb

A Meshtastic mesh network dashboard built with SvelteKit, displaying nodes, messages, telemetry, and user profiles.

## Tech Stack

- **Framework**: SvelteKit (Svelte 5 with runes: `$state`, `$derived`, `$props`, `$effect`)
- **Styling**: Tailwind CSS v4 — no component library, all utility classes inline
- **Database**: Single MySQL database (`meshtastic`) accessed via Drizzle ORM (`$lib/server/db`). Set `MYSQL_DATABASE=meshtastic` in `.env`.
- **Auth**: Discord OAuth2 with session stored in `user_session` httpOnly cookie (JSON with `id`, `username`, `email`, `discord_id`, `profile_pic`). Roles are NOT in the cookie — always query `users.discordRoles` from DB for authorization checks.
- **Maps**: Leaflet
- **Markdown**: `marked` for node descriptions

## Commands

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run check        # Type check
npm run db:generate  # Generate Drizzle migrations
npm run db:push      # Push schema to DB
```

## Project Structure

```
src/
├── lib/
│   ├── components/       # Reusable Svelte components
│   ├── server/
│   │   ├── db.ts         # Drizzle ORM connection pool (meshtastic DB)
│   │   └── schema.ts     # Drizzle schema — all tables in one DB
│   ├── utils/
│   │   └── time.ts       # Time formatting helpers (timeAgo, formatDate, formatUptime, etc.)
│   └── data/
│       └── devices.json  # Meshtastic hardware model → image mapping
├── routes/
│   ├── +page.svelte      # Homepage with stats, recent nodes, recent messages
│   ├── node/[node_id]/   # Node detail page with customizable layout (drag-and-drop)
│   ├── nodes/            # Paginated node listing
│   ├── messages/         # Paginated message listing
│   ├── user/[username]/  # User profile with owned nodes
│   ├── map/              # Full-page Leaflet map of all nodes with positions
│   ├── admin/            # Admin dashboard (Discord role-gated)
│   ├── auth/             # Discord OAuth login/callback/logout
│   └── api/
│       ├── nodes/        # Node search API, add/remove/request-code for claiming
│       ├── mqtt-request/ # MQTT access request submit (POST) and approve/deny (PATCH [id])
│       └── search/       # Global search
└── app.css               # Tailwind theme with custom design tokens
```

## Design System

Dark theme defined in `app.css` `@theme` block. Always use these semantic tokens — never hardcode colors:

| Token              | Usage                          |
|--------------------|--------------------------------|
| `bg-primary`       | Page background (#0d0d0d)      |
| `bg-secondary`     | Cards, modals (#1a1a1a)        |
| `bg-tertiary`      | Inputs, nested containers      |
| `bg-hover`         | Hover states                   |
| `text-primary`     | Main text (white)              |
| `text-secondary`   | Secondary text (#a0a0a0)       |
| `text-muted`       | Disabled/hint text (#666)      |
| `accent`           | Primary action color (#67EA94) |
| `accent-hover`     | Accent hover state             |
| `accent-muted`     | Accent background (10% opacity)|
| `border`           | Border color (#333)            |
| `error` / `error-bg` | Error states                 |

### Common Patterns

- **Cards**: `bg-bg-secondary rounded-2xl border border-border p-4 md:p-10`
- **List items**: `bg-bg-tertiary border border-transparent rounded-lg hover:bg-bg-hover hover:border-accent transition-all`
- **Buttons (primary)**: `bg-accent text-bg-primary rounded-lg font-semibold hover:bg-accent-hover`
- **Buttons (secondary)**: `bg-bg-tertiary border border-border rounded-lg text-text-primary hover:bg-bg-hover hover:border-accent`
- **Buttons (disabled)**: add `disabled:opacity-40 disabled:cursor-not-allowed`
- **Badges**: `text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded` (like MQTT badge on MessageCard)
- **Page container**: `max-w-[800px] mx-auto my-8 px-4`

### Responsive / Mobile

The site is mobile-friendly. Follow these conventions:

- **Padding**: Use responsive padding on cards and containers — `p-4 md:p-10`, `px-4 md:px-8`
- **Header**: Desktop nav uses a 3-column grid (`hidden md:grid`). Mobile shows a hamburger menu (`md:hidden`) with `mobileMenuOpen` state toggle. Search, nav links, and user section stack vertically in the mobile menu.
- **Main content**: `p-4 md:p-8` on the `<main>` element
- **Grids**: Always collapse to single column on mobile — use `grid-cols-1 sm:grid-cols-2 md:grid-cols-3` patterns, never bare `grid-cols-2` or `grid-cols-3`
- **Text sizing**: Use responsive text for large headings — `text-3xl md:text-5xl`
- **Flex rows with actions**: Add `flex-wrap gap-2` on rows that have a heading + button (e.g. "Recent Nodes" + "View All") to prevent overflow on narrow screens
- **Modals**: Backdrop uses `p-4` for safe spacing from screen edges
- **InfoRow**: Value span uses `truncate min-w-0` to prevent long IDs from overflowing
- **Map**: Uses `100dvh` (not `100vh`) to account for mobile browser address bars

## Components

All in `src/lib/components/`. Keep components small and focused.

| Component            | Purpose                                         |
|----------------------|-------------------------------------------------|
| `NodeCard`           | Node list item with device image, role badge, owned checkmark, optional timestamp and remove button |
| `MessageCard`        | Message list item with sender, MQTT badge, RSSI/SNR |
| `TelemetryItem`      | Single telemetry value display (compact and expanded modes) |
| `StatCard`           | Homepage stat card with icon snippet and children snippet |
| `CountUp`            | Animated number counter using Svelte `tweened` store |
| `Avatar`             | User avatar with fallback, sizes: sm/md/lg/xl   |
| `Modal`              | Generic modal wrapper                            |
| `ClaimNodeModal`     | Node claiming flow with 6-digit code verification — reused on both node page and user profile page |
| `MqttRequestModal`   | MQTT access request form — node select, reason, city, nearby nodes. Rendered in root layout for logged-in users with owned nodes |
| `InfoRow`            | Label/value row for node info                    |
| `NodeMap`            | Leaflet map for single node position (dark tiles, zoom 11) |
| `PictureBlock`       | View-only picture carousel with arrow navigation |
| `PictureBlockPreview`| Edit-mode picture thumbnails with upload/delete (max 3) |
| `GuildErrorModal`    | Discord guild membership error                   |

### Component Conventions

- Use Svelte 5 runes: `$props()`, `$state()`, `$derived()`, `$effect()`
- Use `$derived()` for computed values (NOT `const`) to ensure reactivity during SvelteKit navigation
- Event handlers use `onclick` not `on:click` (Svelte 5 syntax)
- Props typed inline in `$props()` destructuring
- Optional props use `= null` or `= false` defaults
- Reuse existing components — don't duplicate (e.g. ClaimNodeModal is shared between node page and user profile)

## Database Schema

All tables live in the `meshtastic` MySQL database, accessed exclusively via Drizzle ORM. There is no mysql2/promise direct access anywhere — use `db` from `$lib/server/db` for all queries.

```typescript
import { db } from '$lib/server/db';
import { nodes, users, messages, rx, telemetry, deviceMetrics, environmentMetrics } from '$lib/server/schema';
const rows = await db.select({ ... }).from(nodes).where(eq(nodes.id, id));
```

### Tables

| Table | Purpose |
|---|---|
| `user` | User accounts (Discord OAuth) |
| `node` | Mesh nodes — owns user ownership, pictures, and layout |
| `messages` | Text messages received from the mesh |
| `position` | GPS position packets |
| `telemetry` | Base telemetry record (links to sub-tables) |
| `rx` | Reception metadata for every packet: rssi, snr, rx_time, via_mqtt, hop_start |
| `device_metrics` | Device telemetry: battery_level, voltage, channel_util, air_util, uptime |
| `environment_metrics` | Env telemetry: temperature, humidity, barometric_pressure, etc. |
| `local_stats` | Router/repeater local stats telemetry |
| `mqtt_requests` | MQTT access requests submitted by node owners |

### Key relationships

- `node.user_id → user.id` (nullable — unowned nodes have NULL)
- `rx.message_id → messages.id` — join rx to get rssi/snr/rx_time/via_mqtt for a message
- `rx.position_id → position.id` — join rx to get the timestamp for a position
- `rx.telemetry_id → telemetry.id` — links reception to a telemetry record
- `device_metrics.telemetry_id → telemetry.id` (1:1)
- `environment_metrics.telemetry_id → telemetry.id` (1:1)

### Important column mappings (old → new)

| Old | New |
|---|---|
| `nodes.is_unmessagable` | `node.unmessagable` |
| `messages.rx_rssi/rx_snr/rx_time/via_mqtt` | `rx.rssi/snr/rx_time/via_mqtt` |
| `positions.created_at` | `rx.rx_time` (UNIX timestamp, seconds) |
| `telemetry.battery` | `device_metrics.battery_level` |
| `telemetry.air_util_tx` | `device_metrics.air_util` |
| `telemetry.pressure` | `environment_metrics.barometric_pressure` |
| `user_nodes` junction table | `node.user_id` direct FK |
| `node_pictures` table | `node.pictures` JSON column (`Array<{ id: number; url: string }>`) |
| `node_layouts` table | `node.layout_components` + `node.layout_description` columns |

## Auth & Authorization

- Session cookie: `user_session` (JSON, httpOnly, 7 day expiry)
- Cookie contains: `id`, `username`, `email`, `discord_id`, `profile_pic`
- Cookie does NOT contain Discord roles — always check DB for role-based access
- Node ownership: `node.user_id` — check `eq(nodes.userId, sessionUser.id)`
- Unowned node: `node.user_id IS NULL`
- Admin check: query `users.discordRoles` from DB, check for role ID `1169756939463438506`

## Key Patterns

- **Pagination**: URL params `?page=1&limit=20`, server loader validates allowed limits `[20, 50, 100]`
- **Node ownership check**: `WHERE node.user_id = sessionUser.id` — no junction table lookup needed
- **Excluding owned nodes from search**: `/api/nodes` GET filters `userId IS NULL OR userId != sessionUser.id`
- **Verified filter (nodes list)**: `isNotNull(nodes.userId)` — any node with an owner
- **Node pictures**: Stored on disk at `uploads/nodes/`, URLs + numeric IDs stored in `node.pictures` JSON array (max 3). ID generated with `Date.now()` on upload. Upload/delete restricted to edit mode only.
- **Node page layout**: Customizable drag-and-drop grid, persisted in `node.layout_components` (JSON string[]) and `node.layout_description` (markdown text)
- **Message timestamp/signal**: Join `messages` with `rx` on `rx.message_id = messages.id` to get `rx_time`, `rssi`, `snr`, `via_mqtt`
- **Position timestamp**: Join `position` with `rx` on `rx.position_id = position.id` to get `rx.rx_time` (UNIX seconds → `new Date(rxTime * 1000)`)
- **Latest telemetry for a node**: Join `telemetry` → `device_metrics` + `environment_metrics`, order by `telemetry.created_at DESC LIMIT 1`
- **MQTT requests**: Users submit via `MqttRequestModal`. `mqtt_requests.node_id` is an `int` FK to `node.id`. Admins approve/deny from `/admin` via `PATCH /api/mqtt-request/[id]`. Duplicate pending requests per node are prevented.
- **Node map**: `/map` route shows all nodes with position data. Uses `db.execute(sql`...`)` with a subquery joining `position` and `rx` to find the latest position per node by `MAX(rx.rx_time)`.
- **Complex queries**: Use `db.execute(sql`...`)` for subquery-heavy SQL (map page, global telemetry stats). Result is `[rows, fields]` — access rows as `(result as [Row[], unknown])[0]`.
- **Leaflet maps**: Use CartoDB Dark Matter tiles (`dark_all`) for dark theme. NodeMap for single-node view (zoom 11), `/map` for all-nodes overview (zoom 7). Leaflet CSS loaded from unpkg CDN.

## Type Checking

Always run `npm run check` after making changes to verify there are no type errors. This runs `svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`.

- Svelte component props must be typed inline in the `$props()` destructuring
- API endpoints use `RequestHandler` type from `./$types`
- Server loaders use `PageServerLoad` or `LayoutServerLoad` from `./$types`
- Drizzle schema types are inferred — use `$type<T>()` for JSON columns
- When adding new data to layout/page loaders, downstream components access it via `data` prop (typed automatically by SvelteKit)
