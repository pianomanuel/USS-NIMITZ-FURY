# USS-NIMITZ-FURY media storage

Ops-only. Public-clean. No private database contents.

## Primary login / account

- Login: `pianomanuel@gmail.com`
- Cloudflare Account ID: `9319b21225c95f43c3798f516423db52`

## Cloudflare D1 database

- Name: `uss-nimitz-fury-media-d1`
- UUID: `f8149fde-42c9-4e44-912c-169edf4c1158`
- Region: `ENAM`
- Table: `media_assets`
- Columns: `id`, `r2_key` (unique), `title`, `mime_type`, `size_bytes`, `sha256`, `drive_mirror_id`, `created_at`, `updated_at`, `notes`

D1 holds metadata for media files. `r2_key` is the planned R2 object key. `drive_mirror_id` is the Google Drive file ID of the mirrored copy. `sha256` is the checksum used to confirm the R2 object and the Drive copy match.

## Cloudflare R2 bucket

- Planned bucket: `uss-nimitz-fury-media-r2`
- Status: pending manual R2 activation in the Cloudflare Dashboard
- Current list call: HTTP 403, code `10042`
- Free-tier policy: no card or upgrade added automatically
- The bucket is not created yet

## Google Drive mirror folder

- Name: `USS-NIMITZ-FURY-Media-Mirror`
- Folder ID: `1Sqxf3ArhM0qqAA1_iOU9yTlJEvCXlv-f`
- Parent folder: `USS-NIMITZ-FURY` (ID `1kGBWNzXYSsYPADZCrhUkbV6ELagkhE9P`)
- URL: https://drive.google.com/drive/folders/1Sqxf3ArhM0qqAA1_iOU9yTlJEvCXlv-f

Initial snapshots in this folder:

- `d1-schema-and-snapshot-2026-12-26.json`
- `d1-schema-and-snapshot-2026-12-26.sql`
- `r2-inventory-2026-12-26.json`
- `README-backup-procedure.md`

## Confluence documentation

- Space: `USSDOCS`
- Page ID: `18350081`
- URL: https://uss-nimitz-fury.atlassian.net/wiki/spaces/USSDOCS/pages/18350081/USS-NIMITZ-FURY+Media+Storage+Cloudflare+D1+R2+Pairing+and+Google+Drive+Mirror+December+26+2026
