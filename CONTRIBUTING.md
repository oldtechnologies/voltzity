# Contributing to Voltzity

Thanks for helping improve Voltzity!

## Branch Workflow (`beta` → `master`)

- **`beta` (default branch):** Open all feature, fix, and documentation PRs against `beta`.
  - Required checks: `Rust Check, Clippy & Test`, `Typecheck, Test & Build`, and CodeQL (`Analyze (actions)`, `Analyze (javascript-typescript)`, `Analyze (rust)`).
  - **Auto-merge:** PRs targeting `beta` that touch only docs (`*.md`, `docs/*`, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`) or carry the `auto-merge` label automatically squash-merge once all checks pass.
  - Every push to `beta` builds Android `.aab` (16 KB ELF verified) with auto-incremented `versionCode` (`100 + GITHUB_RUN_NUMBER`), uploads to **Play Console → `internal` track**, and tags the exact commit with `vc-<versionCode>`.
- **`master` (production):** Only accepts PRs from `beta` with **owner approval** and all required checks passing. Use **Merge commit** (not squash).
  - Merging `beta → master` builds Desktop installers + signed `latest.json` and **auto-promotes the exact approved `vc-<versionCode>`** from `internal` → `production` (zero rebuild, zero race condition with newer `beta` commits).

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
- **Android Version Automation:** CI sets `tauri.android.versionCode=$((100 + GITHUB_RUN_NUMBER))` and reads `versionName` from root `package.json`, avoiding Play Store duplicate version collisions.
- **PR / Push CI (`.github/workflows/ci.yml`):** Intentionally runs without `paths:` filters because `Rust Check, Clippy & Test` and `Typecheck, Test & Build` are **required** branch-protection checks; skipping them via `paths:` would prevent web-only PRs from auto-merging.

## Guidelines

- Keep **Free core** tools cleanly separated from **Pro-only** modules (`crates/voltzity-core/src/license/entitlement.rs`).
- Do not introduce unnecessary permissions in Tauri capabilities or browser extension manifests.
- Follow existing code style and add focused unit tests for behavioral changes.
- Report security issues privately per [SECURITY.md](SECURITY.md) - never open public issues for vulnerabilities.

## Contributor License Agreement (CLA)

By submitting a pull request or contribution to this repository, you confirm that:
- You are the original author of the contribution (or have the legal right to submit it).
- You grant **Old Technologies** a perpetual, worldwide, non-exclusive, royalty-free, irrevocable license to use, modify, distribute, and re-license your contribution under both **GPLv3** and commercial/App Store distribution terms.
