# Daily backup — single click + automatic (Dec 22, 2026)

- One click: `backup.html` downloads today's backup manifest JSON.
- Automatic: nightly 2:00 AM ET — D1 main export (uss-public clean +
  private gated database gated) to private encrypted destination only, Jira USS +
  Confluence index metadata snapshot, GitHub ref/SHA check, checksums.
- Retention: 7 nightly, 4 weekly. Restore verified quarterly on a copy.
- Failure: one line in the hourly report, no retry loop (curb usage).
- Rule: no local delete until restore verified. No private content in
  public manifests, ever. Server leg needs Cloudflare/Jira access +
  Captain's encrypted destination and key; page claims nothing more.
