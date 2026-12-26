# Voltzity

**Voltzity** is a cross-platform system optimization, memory hibernation, and storage hygiene suite built with **Rust**, **Tauri v2**, **React**, and **TypeScript**.

- **Website:** [voltzity.com](https://voltzity.com)
- **Docs:** [voltzity.com/docs](https://voltzity.com/docs)
- **Downloads:** [GitHub Releases](https://github.com/oldtechnologies/voltzity/releases)
- **Support:** [voltzity.com/support](https://voltzity.com/support) · `support@voltzity.com`

---

## Monorepo Architecture

| Workspace | Stack | Purpose |
| --- | --- | --- |
| `crates/voltzity-core` | Rust | Core engine for telemetry, process hibernation (`SIGSTOP`/`SIGCONT`), storage/duplicate/bloat scanning, SQLite Auto-Pilot rules, diagnostics, and LAN sync. |
| `apps/desktop` | Tauri v2 + React | Desktop application, macOS menu bar tray HUD, and Native Messaging host. |
| `apps/mobile` | Tauri v2 Mobile + React | Companion mobile app for device telemetry and WebSocket LAN remote control. |
| `apps/web` | React + Vite | Public product landing page, interactive HUD simulation, and release checksums. |
| `packages/ui` | React + Tailwind + Framer Motion | Shared Liquid Glass design system (`@voltzity/ui`), hooks (`useNotification`, `useAuthSession`), and policy utilities. |
| `extensions/browser-bridge` | TypeScript + WebExtensions | Browser extension for idle tab discarding via Native Messaging. |

---

## Key Capabilities

- **Live Telemetry & Menu Bar HUD:** Real-time CPU, memory pressure, battery, disk, and network monitoring via `sysinfo` and native macOS power probes.
- **Safe Process Hibernation:** Suspends and resumes background processes while enforcing system, developer, and communication whitelists (`pid <= 1` and `pid_t` bounds-checked).
- **Storage & Developer Bloat Cleaner:** Non-overlapping junk/cache discovery, 64 KB + full BLAKE3 duplicate detection, sunburst disk mapping, and safe OS Trash batching with path validation.
- **Auto-Pilot & Diagnostics:** Persistent SQLite rule/history tracking and compressed diagnostics ZIP bundle export.
- **LAN Sync & Browser Bridge:** Rate-limited WebSocket pairing with 256-bit `OsRng` session tokens and Chromium/Firefox Native Messaging manifests.

---

## Development

### Prerequisites

- **Rust** (stable toolchain with `cargo` and `clippy`)
- **Node.js** (v22+) and **pnpm**

### Common Commands

```bash
# Copy environment template (optional for OAuth/Firebase features)
cp .env.sample .env

# Install workspace dependencies
pnpm install

# Run Desktop app (Tauri + Vite)
pnpm tauri:dev

# Run Web landing page
pnpm dev:web

# Run Mobile companion
pnpm mobile:dev
```

---

## Testing & Verification

```bash
# Rust lint & unit/integration tests
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace

# TypeScript/React typecheck, builds & Vitest suites
pnpm --filter @voltzity/ui build
for dir in packages/ui apps/desktop apps/mobile apps/web extensions/browser-bridge; do
  (cd "$dir" && pnpm exec tsc --noEmit)
done
pnpm -r --if-present test
pnpm -r --if-present build
```

---

## Security, Legal & Contributing

- **License:** Free core is licensed under the [GNU General Public License v3.0](LICENSE). Commercial and App Store distributions are licensed separately by **Old Technologies**.
- **Privacy & Terms:** [Privacy Policy](https://voltzity.com/privacy) · [Terms of Service](https://voltzity.com/terms) · [Delete Account](https://voltzity.com/delete-account)
- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md) (includes our dual-license CLA).
- **Security:** Please report vulnerabilities privately per [SECURITY.md](SECURITY.md) (`support@voltzity.com`).
