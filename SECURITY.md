# Security Policy

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, email **oldtechnologies@gmail.com** with:
- A clear description of the vulnerability and affected workspace/file.
- Steps to reproduce or a proof of concept.
- Your assessment of potential impact.

We aim to acknowledge reports within **72 hours** and share a fix timeline as soon as verified.

## Supported Versions

Security fixes target the latest release and the `main` branch.

## Security Design Notes

- Tauri IPC validates all user-supplied filesystem paths with canonicalization and protected-root deny lists.
- Process hibernation enforces system, developer, and communication whitelists and rejects PID `<= 1`.
- Browser extension uses Manifest V3 with minimal permissions (`tabs`, `storage`, `alarms`, `nativeMessaging`).
- Firestore enforces strict owner-only access (`firestore.rules`) with default deny.
