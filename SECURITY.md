# Security Policy

## Scope

This policy applies to the ED TikTok USA public website and its support form. The public website is a browser-delivered application: its HTML, CSS, JavaScript, and static assets are necessarily accessible to visitors. Obfuscation and minification may make casual copying harder, but do not make client-side code secret or prevent copying.

Sensitive credentials, server-side logic, and privileged operations must remain in the private Worker repository and server environment. Never put API keys, access tokens, private signing keys, or administrator credentials in public website files.

## Reporting a Vulnerability

If you believe you have found a security issue, report it through the Technical Support form linked from the website. Include:
- A concise description of the affected page or endpoint.
- The potential impact and steps to reproduce using a test account or non-sensitive data.
- Any relevant request IDs or timestamps, if available.

Do not include passwords, API keys, access tokens, private user data, or large exploit payloads in the report. Do not publicly disclose a suspected vulnerability before giving the project operator a reasonable opportunity to investigate and address it.

## Responsible Testing

Only test systems you own or have explicit permission to assess. Do not access, modify, download, or disclose other users' data; disrupt service; bypass safeguards against real users; or conduct high-volume testing against production. Use a controlled test environment whenever possible.

## Security Limitations

No internet-facing service can be guaranteed completely secure. Security controls reduce risk but cannot promise immunity from attacks, outages, abuse, or third-party provider incidents. Report suspected issues promptly so they can be reviewed.
