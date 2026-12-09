---
name: deploy-likeable
description: Resume or deploy Likeable on the existing Side Projects Google Cloud VM and Vercel frontend. Use for VM restarts, backend releases, or production routing and smoke checks.
---

# Deploy Likeable

Use the existing **Side Projects** project (`codexsavvy-side-projects`) and VM `side-projects-api` in `us-central1-a`. Caddy serves `api.codexsavvy.com` for both Likeable and n8n. The public frontend is `https://likeable.codexsavvy.com` on the existing Vercel project `likeable`, with Root Directory `frontend`. Keep both apps' DNS records and README demo assets intact.

Prefer connected provider MCP tools or CLIs. Use a provider API from the shell when it is the available authenticated interface. Ask for human help only for missing authorization, interactive sign-in, or a provider step with no usable authenticated tool. Ask for credentials through the secure secret mechanism if needed. Keep secrets in the existing protected VM env files or provider secret settings, and redact them from output.

## Start or inspect the shared VM

Run locally with the authorized Google account.

```bash
gcloud auth list --filter=status:ACTIVE
gcloud billing projects describe codexsavvy-side-projects
gcloud compute instances describe side-projects-api \
  --project=codexsavvy-side-projects --zone=us-central1-a \
  --format='table(name,status,machineType.basename(),networkInterfaces[0].accessConfigs[0].natIP)'
```

For an authorized resume or deployment, run `gcloud compute instances start side-projects-api --project=codexsavvy-side-projects --zone=us-central1-a` if stopped. Use the same e2-micro and its existing standard disk. The ephemeral external IPv4 is billed while the VM runs and may change after a stop/start. Starting the shared VM can resume both apps.

```bash
gcloud compute ssh side-projects-api \
  --project=codexsavvy-side-projects --zone=us-central1-a --tunnel-through-iap
```

On the VM, check `sudo systemctl status likeable-api caddy --no-pager` and inspect the unit's runtime user and working directory without printing environment values. Code lives in `/opt/side-projects/likeable`, Bun was installed at `/usr/local/bin/bun`, and the unit runs from `backend/`. For resume-only, reuse the installed release and proceed to routing and checks.

## Release changed backend code

1. Select the intended commit and run the backend tests and type check from `backend/`. Build the frontend from `frontend/` when it changed. Build or test on the workstation or CI to avoid memory pressure on the VM.
2. Archive the selected commit's `backend/` and `shared/` with `git archive`. Upload the archive with `gcloud compute scp --tunnel-through-iap` using the same project and zone. Inspect and unpack into a scratch directory first. Preserve a rollback copy of the installed code, then sync the staged source into the existing app directory under the runtime account. Preview the sync and protect `.env*` (especially `backend/.env`), `node_modules/`, `.data/`, any other runtime state, and `/var/lib/likeable`. Keep the sibling app outside the sync.
3. Run `bun install --frozen-lockfile` from the staged or installed `backend/` as the runtime account. Confirm the existing protected `backend/.env` supplies `E2B_API_KEY` and `E2B_TEMPLATE_ID`, with `PORT=3001` and the deployed `DATABASE_PATH=/var/lib/likeable/likeable.sqlite`. Use the existing E2B template. If replacing it is necessary and authorized, use the repo's `bun run template:build` from a machine with the necessary tools and update only the template ID in the VM env. Leave the server-wide Z.ai key unset for the bring-your-own-key flow.
4. Restart `likeable-api` with systemd and check `curl -fsS http://127.0.0.1:3001/health` on the VM. If startup fails, inspect the current boot's journal and restore the previous code if needed. Keep the SQLite data and env in place. Run one Likeable backend against the DB.

## Refresh DNS and frontend routing

- Re-read the current external IPv4 from `gcloud compute instances describe` after start. Compare it with `dig @ns69.domaincontrol.com +short api.codexsavvy.com A`. If different, update only the existing GoDaddy A record `api` for `codexsavvy.com`. Prefer authenticated GoDaddy MCP or the DNS API via CLI. If neither is usable, have the owner sign in or edit that single record in GoDaddy DNS. Verify the authoritative answer and public DNS. Leave the frontend CNAMEs in place.
- Caddy's existing HTTPS site in `/etc/caddy/Caddyfile` strips `/likeable` with `handle_path /likeable/*` and proxies to `127.0.0.1:3001`. Preserve the n8n handler. If editing Caddy is required, save the prior file, run `sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile`, then reload `caddy` with systemd. Keep app ports behind Caddy and SSH through IAP.
- The Vercel frontend uses the server-side `BACKEND_URL=https://api.codexsavvy.com/likeable`. The production fallback in `frontend/src/lib/backend-url.ts` already uses that URL. A VM IP change alone needs only DNS. For a frontend or env release, use Vercel MCP or CLI to verify the existing project, root directory and production alias. Update the production env only if needed. Use the existing Git integration or link from the repository root and run `vercel deploy --prod` when deploying through the CLI. Verify the production alias points to the intended deployment.

## Verify

- Check HTTP success at `https://api.codexsavvy.com/likeable/health`, `https://likeable.codexsavvy.com/` and the frontend proxy `https://likeable.codexsavvy.com/api/project`. Confirm the proxy returns a successful project-list response without printing saved project contents.
- Run `sudo journalctl -u likeable-api -u caddy -b --since '10 minutes ago' --no-pager` and inspect request or startup errors. After shared DNS or gateway changes, check `https://api.codexsavvy.com/n8n/` as well.
- If the user provides a Z.ai key for a smoke test, use the homepage key button and verify a small prompt streams progress and yields a live preview. Otherwise report that generation was untested. Report the commit, IP/DNS result, deployment, smoke checks and any remaining blocker.
