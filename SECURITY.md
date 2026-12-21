# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Beat-Anything (for example, path traversal in the local Studio HTTP server or unsafe command execution in the CLI harness), please report it privately rather than opening a public issue.

Open a private security advisory on GitHub at **https://github.com/llj110/beat-anything/security/advisories/new** with:
- A concise description of the issue and affected files
- Steps to reproduce
- Suggested remediation (if any)

## Local Execution Notice

The local creation studio (`npm run hub`) binds strictly to `127.0.0.1` and invokes your locally installed coding agent CLI (`codex`, `claude`, or `gemini`) within the repository workspace. Do not expose the local studio server directly to untrusted public networks; use static deployment (`vercel.json`) for public hosting.
