# Contributing to Voltzity

Thanks for helping improve Voltzity!

## Getting Started

1. Install prerequisites: **Rust** (stable + `clippy`), **Node.js 22+**, and **pnpm 9+**.
2. Clone the repo and install dependencies:
   ```bash
   cp .env.sample .env
   pnpm install
   ```
   Fill `.env` only if you are testing Google OAuth or overriding `VITE_API_BASE_URL` locally. Never commit `.env` or signing keys.
3. Open an issue first for major feature changes so we can align on scope.

## Before Opening a Pull Request

Run the same checks enforced by `.github/workflows/ci.yml`:

```bash
# Rust workspace
cargo check --workspace --all-targets
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace

# TypeScript / React workspaces
pnpm --filter @voltzity/ui build
for dir in packages/ui apps/desktop apps/mobile apps/web extensions/browser-bridge; do
  (cd "$dir" && pnpm exec tsc --noEmit)
done
pnpm -r --if-present test
pnpm -r --if-present build
```

## Guidelines

- Keep **Free core** tools cleanly separated from **Pro-only** modules (`crates/voltzity-core/src/license/entitlement.rs`).
- Do not introduce unnecessary permissions in Tauri capabilities or browser extension manifests.
- Follow existing code style and add focused unit tests for behavioral changes.
- Report security issues privately per [SECURITY.md](SECURITY.md) - never open public issues for vulnerabilities.

## CI & Deployment Rules

- **Cloudflare Worker (`voltzity`):** Auto-deploys on `master` pushes only when build watch paths match:
  ```text
  apps/web/**
  workers/**
  packages/ui/**
  wrangler.jsonc
  package.json
  pnpm-lock.yaml
  ```
  Runtime secrets (`BETTER_AUTH_SECRET`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`) live under **Runtime → Variables & Secrets** only (never **Builds**).
- **Desktop & Android Releases (`.github/workflows/release.yml`):** Triggered **only on `v*` tags** (e.g. `git tag v0.0.2 && git push origin v0.0.2`), never on normal `master` pushes.
  - Builds macOS (`arm64` + `x64`), Windows, Linux, signed `latest.json` (1-click auto-updates), and Android `.apk`/`.aab`.
  - Auto-uploads the `.aab` to Google Play Console (`internal` track) when `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` is set and **Google Play Android Developer API** is enabled.
- **PR / Push CI (`.github/workflows/ci.yml`):** Intentionally runs without `paths:` filters because `Rust Check, Clippy & Test` and `Typecheck, Test & Build` are **required** branch-protection checks; skipping them via `paths:` would prevent web-only PRs from auto-merging.

## Contributor License Agreement (CLA)

By submitting a pull request or contribution to this repository, you confirm that:
- You are the original author of the contribution (or have the legal right to submit it).
- You grant **Old Technologies** a perpetual, worldwide, non-exclusive, royalty-free, irrevocable license to use, modify, distribute, and re-license your contribution under both **GPLv3** and commercial/App Store distribution terms.
