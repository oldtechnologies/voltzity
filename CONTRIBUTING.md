# Contributing to Voltzity

Thanks for helping improve Voltzity!

## Getting Started

1. Install prerequisites: **Rust** (stable + `clippy`), **Node.js 22+**, and **pnpm 9+**.
2. Clone the repo and install dependencies:
   ```bash
   cp .env.sample .env
   pnpm install
   ```
   Fill `.env` only if you are testing OAuth or Firebase features locally. Never commit `.env` or signing keys.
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
- Report security issues privately per [SECURITY.md](SECURITY.md) — never open public issues for vulnerabilities.

## Contributor License Agreement (CLA)

By submitting a pull request or contribution to this repository, you confirm that:
- You are the original author of the contribution (or have the legal right to submit it).
- You grant **Old Technologies** a perpetual, worldwide, non-exclusive, royalty-free, irrevocable license to use, modify, distribute, and re-license your contribution under both **GPLv3** and commercial/App Store distribution terms.
