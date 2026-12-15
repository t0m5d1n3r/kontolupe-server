<p align="center">
  <a href="README.md">Deutsch</a> ·
  <b>English</b>
</p>

<img alt="Kontolupe: your comdirect accounts and depot, self-hosted, encrypted, no cloud. Next to it the app's overview in its light and dark design" src="docs/images/cover.en.png" width="100%">

<p align="center">
  <b>A finance cockpit that never leaves your home network.</b><br>
  Budgets, forecasts, a subscription radar, your depot and a ready-made tax package from your comdirect data.<br>
  One Docker container, no cloud, no trackers, no npm dependencies.
</p>

<table align="center">
  <tr>
    <td align="center" width="25%"><h3>0</h3>npm dependencies<br><sub>just Node.js 22, its own PDF, ZIP and SMTP code</sub></td>
    <td align="center" width="25%"><h3>~100 MB</h3>of memory<br><sub>one container, amd64 and arm64</sub></td>
    <td align="center" width="25%"><h3>21</h3>tax groups<br><sub>with the matching form and a receipt checklist</sub></td>
    <td align="center" width="25%"><h3>12</h3>languages<br><sub>picked up from your browser</sub></td>
  </tr>
</table>

<p align="center">
  <a href="https://github.com/t0m5d1n3r/kontolupe-server/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/t0m5d1n3r/kontolupe-server/ci.yml?branch=main&label=CI&labelColor=0d2a52"></a>
  <a href="https://github.com/t0m5d1n3r/kontolupe-server/pkgs/container/kontolupe-server"><img alt="Docker image on ghcr.io" src="https://img.shields.io/badge/ghcr.io-kontolupe--server-1f5fa8?labelColor=0d2a52&logo=docker&logoColor=white"></a>
  <img alt="Platforms amd64 and arm64" src="https://img.shields.io/badge/platform-amd64_%7C_arm64-3d4a5c?labelColor=0d2a52">
  <img alt="Node 22" src="https://img.shields.io/badge/Node-22-3d4a5c?labelColor=0d2a52&logo=nodedotjs&logoColor=white">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-3d4a5c?labelColor=0d2a52"></a>
</p>

<p align="center">
  <a href="#try-the-demo"><img alt="Try the demo in 30 seconds" src="https://img.shields.io/badge/Demo_in_30_seconds-1F5FA8?style=for-the-badge&logo=docker&logoColor=white"></a>
  <a href="#quick-start"><img alt="Quick start" src="https://img.shields.io/badge/Quick_start-0D2A52?style=for-the-badge&logo=rocket&logoColor=white"></a>
  <a href="https://github.com/t0m5d1n3r/kontolupe"><img alt="Kontolupe for Android" src="https://img.shields.io/badge/Android_app-0D2A52?style=for-the-badge&logo=android&logoColor=white"></a>
  <br>
  <a href="https://github.com/t0m5d1n3r/kontolupe-server/issues"><img alt="Report a bug or request a feature" src="https://img.shields.io/badge/Bugs_%26_ideas-0D2A52?style=flat-square&logo=github&logoColor=white"></a>
  <a href="CHANGELOG.md"><img alt="Changelog" src="https://img.shields.io/badge/Changelog-0D2A52?style=flat-square&logo=keepachangelog&logoColor=white"></a>
</p>

> [!IMPORTANT]
> This is an independent community project. It is **not affiliated with, endorsed by or supported by comdirect bank AG**. "comdirect" is a trademark of its respective owner. Use at your own risk.

> [!NOTE]
> **Formerly "Finance Console".** The project was renamed to Kontolupe in version 1.1, the same name as the [Kontolupe Android app](https://github.com/t0m5d1n3r/kontolupe), which shows your comdirect accounts directly on your phone. Upgrading from Finance Console? See [Upgrading from Finance Console](#upgrading-from-finance-console), your data stays where it is.

<table>
  <tr>
    <td width="33%" valign="top">
      <b>Stays with you</b><br>
      Runs in your home network and talks only to the official comdirect REST API, and to your Paperless-ngx and mail server if you want.
      No cloud, no telemetry, no external fonts or scripts.
    </td>
    <td width="33%" valign="top">
      <b>Secure by default</b><br>
      Credentials in an AES-256-GCM vault, bank tokens only in memory, auto-lock.
      The container runs as non-root, read-only, without capabilities. Trading stays off until you turn it on.
    </td>
    <td width="33%" valign="top">
      <b>Less paperwork</b><br>
      Transactions land in 21 tax groups automatically, and the receipt checklist shows what is missing.
      Tax package as PDF, CSV and ZIP; Postbox PDFs and the monthly report go straight to Paperless-ngx.
    </td>
  </tr>
</table>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img alt="Kontolupe overview with total assets, current accounts, depot value, profit and loss, asset allocation and the day's biggest movements" src="docs/images/dashboard.png" width="100%">
</picture>

<sub>The overview in demo mode with fictional data (German interface). GitHub shows the image that matches your light or dark theme.</sub>

## Try it in 30 seconds

Fictional data, no bank account needed:

```bash
docker run --rm -p 8443:8443 -e DEMO_MODE=true ghcr.io/t0m5d1n3r/kontolupe-server:latest
```

Then open `https://localhost:8443`, details under [Try the demo](#try-the-demo).

Kontolupe runs as a single hardened Docker container in your home network. It talks to the official **comdirect REST API**, keeps your credentials in an encrypted vault and turns your bank data into budgets, forecasts, subscription alerts, tax overviews and monthly reports, without any cloud service, tracker or external library.

The user interface is available in **12 languages** (German, English, French, Spanish, Italian, Dutch, Polish, Portuguese, Turkish, Russian, Ukrainian, Chinese). It follows your browser language and can be switched at any time.

## Table of contents

- [Features](#features) · [Screenshots](#screenshots) · [Requirements](#requirements)
- [Quick start](#quick-start) · [Demo](#try-the-demo) · [First setup](#first-setup)
- [Configuration](#configuration) · [Updating, backup and removal](#updating-backup-and-removal)
- [Security](#security) · [FAQ](#faq) · [Under the hood](#under-the-hood) · [Development](#development)
- [Contributing](#contributing) · [License](#license)

## Features

| Area | What you get |
|---|---|
| **Overview** | Net worth, cash, depot value, total and daily gain/loss, net-worth history, allocation donut, biggest moves of the day |
| **Accounts** | Balances; transactions for any period (all pages loaded), search, filters, notes & `#tags` per transaction, CSV (Excel/international) and JSON export |
| **Analysis** | Income/expenses per month, balance history, savings rate, spending by category (editable rules), top payees, recurring payments with fixed costs per month |
| **Planning** | Balance forecast until month end, **subscription & contract radar** (price increases, new/missing debits, possible double debits – click to jump to the transactions), budgets with traffic lights, savings goals, tag reports |
| **Depot** | Positions, depot transactions, dividend calendar, tax-free allowance usage, advance lump-sum tax estimate, costs, allocation by region/type/sector with rebalancing hints |
| **Orders & trading** | Order book, cancel orders; trading with cost disclosure, validation and TAN – **disabled by default** |
| **Postbox** | List, view and download documents (PDF) |
| **Taxes** | Yearly overview of 21 tax-relevant groups with the matching German tax form, **document checklist** per year, **tax package** (PDF + Excel CSV + Postbox documents as ZIP); with **Paperless-ngx as tax archive**: tags "Steuer &lt;year&gt;", "Privat"/"Gewerblich" (private/business) plus area, saved views per year, tax overview sent to Paperless, checklist shows the documents stored there |
| **Automation** | After each login: new Postbox PDFs to **Paperless-ngx**, **monthly PDF report** by e-mail (SMTP) and/or to Paperless |
| **Export center** | Any period, CSV/JSON, accounts, depot, orders, history, HTML report and Postbox PDFs in one ZIP |
| **Multi-user** | Owner, member and read-only roles with invitation codes; each user has their own passphrase; overview of signed-in users and sessions |
| **Design** | 19 colour themes (light/dark/auto) and 10 styles (e.g. Corporate, Glass, Neumorphism, Cyberpunk, Terminal, High contrast) |
| **API explorer** | Read-only access to all supported comdirect endpoints as JSON |
| **Languages** | 12 languages, detected from the browser and saved per user, switchable at any time; reports and e-mails in the user's language |

## Screenshots

<p align="center"><img src="docs/images/tour.png" alt="Tour: overview, planning, subscription radar, taxes, depot, automation, designs" width="900"></p>

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/planung.png"><img src="docs/images/gallery/planung.png" alt="Planning" width="440"></a><br><b>Planning</b><br><sub>forecast, subscription radar, budgets</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/radar-jump.png"><img src="docs/images/gallery/radar-jump.png" alt="Subscription radar" width="440"></a><br><b>Subscription radar</b><br><sub>one click jumps to the matching transactions</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/analyse.png"><img src="docs/images/gallery/analyse.png" alt="Analysis" width="440"></a><br><b>Analysis</b><br><sub>income, expenses, categories, savings rate</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/depot.png"><img src="docs/images/gallery/depot.png" alt="Depot" width="440"></a><br><b>Depot</b><br><sub>positions, dividends, allocation</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/steuern.png"><img src="docs/images/gallery/steuern.png" alt="Taxes" width="440"></a><br><b>Taxes</b><br><sub>21 tax groups, document checklist, tax package</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/konten.png"><img src="docs/images/gallery/konten.png" alt="Accounts" width="440"></a><br><b>Accounts</b><br><sub>transactions, search, notes, export</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/automatik.png"><img src="docs/images/gallery/automatik.png" alt="Automation" width="440"></a><br><b>Automation</b><br><sub>Paperless-ngx, monthly report by e-mail</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/sicherheit.png"><img src="docs/images/gallery/sicherheit.png" alt="Security" width="440"></a><br><b>Security</b><br><sub>users, roles, sessions</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/design-picker.png"><img src="docs/images/gallery/design-picker.png" alt="Design picker" width="440"></a><br><b>Design picker</b><br><sub>19 colour themes, 10 styles</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/dashboard-dark.png"><img src="docs/images/gallery/dashboard-dark.png" alt="Dark mode" width="440"></a><br><b>Dark mode</b></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/theme-cyberpunk.png"><img src="docs/images/gallery/theme-cyberpunk.png" alt="Cyberpunk style" width="440"></a><br><b>Cyberpunk style</b></td>
<td width="50%" align="center" valign="top"><a href="docs/images/theme-glas.png"><img src="docs/images/gallery/theme-glas.png" alt="Glass style" width="440"></a><br><b>Glass style</b></td>
</tr>
</table>

<p align="center"><img src="docs/images/mobile.png" alt="Mobile view" width="220"><br><b>On your phone</b></p>

Click a picture to see the full page. All screenshots show the built-in demo mode with fictional data.

## Requirements

| | |
|---|---|
| **Host** | Any Linux/Windows/macOS machine with **Docker 20.10+** and **Docker Compose v2** (also Portainer, Unraid, Synology, TrueNAS, Proxmox LXC/VM …) |
| **CPU** | `linux/amd64` or `linux/arm64` (Raspberry Pi 4/5 works) |
| **Resources** | ~100 MB RAM (limit 512 MB), < 100 MB disk |
| **Bank** | A comdirect account with **REST API access** (client ID and client secret from the comdirect developer area, see [FAQ](#faq)) and an activated **push-TAN or photoTAN** app |
| **Browser** | Any current browser (Chrome, Edge, Firefox, Safari), desktop or mobile |
| **Optional** | Paperless-ngx, an SMTP account, a reverse proxy |

No Node.js, database or other software is needed on the host – everything is inside the image.

## Quick start

```bash
mkdir kontolupe && cd kontolupe
curl -fsSLO https://raw.githubusercontent.com/t0m5d1n3r/kontolupe-server/main/compose.yml
docker compose up -d
docker logs kontolupe     # shows the setup code and the certificate fingerprint
```

Open **`https://<your-docker-host>:8443`**, accept the self-signed certificate (compare the fingerprint from the log) and follow the [first setup](#first-setup).

<details>
<summary>Without compose (<code>docker run</code>)</summary>

```bash
docker run -d --name kontolupe --restart unless-stopped \
  -p 8443:8443 -v finance-console-data:/data \
  --read-only --tmpfs /tmp:size=16m --cap-drop ALL --security-opt no-new-privileges:true \
  ghcr.io/t0m5d1n3r/kontolupe-server:latest
```
</details>

<details>
<summary>Build the image yourself</summary>

```bash
git clone https://github.com/t0m5d1n3r/kontolupe-server.git && cd kontolupe-server
docker compose -f compose.yml -f compose.build.yml up -d --build
```
</details>

<details>
<summary>Unraid</summary>

A ready-made template is in [`unraid/kontolupe.xml`](unraid/kontolupe.xml). The container runs as non-root, so prepare the data folder once in the Unraid terminal and fetch the template:

```bash
mkdir -p /mnt/user/appdata/kontolupe && chown 1000:1000 /mnt/user/appdata/kontolupe
wget -O /boot/config/plugins/dockerMan/templates-user/my-Kontolupe.xml \
  https://raw.githubusercontent.com/t0m5d1n3r/kontolupe-server/main/unraid/kontolupe.xml
```

Then go to **Docker → Add Container**, choose **Kontolupe** under *Template* and click **Apply**. The setup code is in the container log.
</details>

<details>
<summary>CasaOS / ZimaOS</summary>

In the app store, click **+ → Install a customized app → Import** and paste the content of [`casaos/docker-compose.yml`](casaos/docker-compose.yml). Data is kept in a Docker volume, no `chown` needed.
</details>

## Try the demo

Want to look around first? Start it with fictional accounts, transactions and depot – no bank credentials required:

```bash
docker run --rm -p 8443:8443 -e DEMO_MODE=true ghcr.io/t0m5d1n3r/kontolupe-server:latest
```

Open `https://localhost:8443`, enter the setup code from the console output and choose a passphrase. Click **Verbinden** – the push-TAN approval is simulated.

## First setup

1. Open the app. The setup page asks for the **setup code** (from `docker logs kontolupe` or the file `setup-token` in the data volume). It protects a fresh installation from strangers in your network.
2. Enter your comdirect **client ID, client secret, account number (Zugangsnummer) and PIN**, then choose a **master passphrase** (min. 12 characters). Everything is encrypted with it immediately.
3. Sign in with the passphrase and click **Verbinden**. Approve the push-TAN in the comdirect app – done.
4. Optional: invite more people under **Sicherheit → Benutzer**, configure Paperless/e-mail under **Automatik**, pick a look under **🎨 Design**.

> [!WARNING]
> The master passphrase **cannot be recovered**. If you lose it, delete the volume and set the app up again – your bank data is still at the bank, only local settings (budgets, notes, reports) are lost.

## Configuration

Everything is optional. Create a `.env` next to `compose.yml` ([template](.env.example)) and run `docker compose up -d` again.

| Variable | Default | Description |
|---|---|---|
| `HTTPS_PORT` | `8443` | Port on the Docker host |
| `BIND_ADDRESS` | `0.0.0.0` | Host interface (`127.0.0.1` = only local, e.g. behind a reverse proxy on the same host) |
| `PUBLIC_HOST` | – | Hostnames/IPs added to the self-signed certificate, comma separated |
| `ALLOWED_NETWORKS` | private ranges | Client networks allowed to connect (CIDR). Default: `10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,127.0.0.0/8` |
| `AUTO_LOCK_MINUTES` | `15` | Lock the vault and end all sessions after inactivity |
| `TRADING_ENABLED` | `false` | Allow placing/changing/cancelling orders (**real money**) |
| `DEMO_MODE` | `false` | Fictional data instead of a real bank connection |
| `TLS` | `on` | `off` only behind an HTTPS reverse proxy |
| `TRUST_PROXY` | `false` | Use `X-Forwarded-For` for client IPs (only behind a trusted proxy) |
| `TZ` | `Europe/Berlin` | Time zone (logs, monthly report) |
| `CONTAINER_NAME` | `kontolupe` | Container name |
| `RESTART_POLICY` | `unless-stopped` | Docker restart policy |
| `MEM_LIMIT` | `512m` | Memory limit |
| `DATA_VOLUME` | `finance-console-data` | Name of the Docker volume |
| `IMAGE` | `ghcr.io/t0m5d1n3r/kontolupe-server:latest` | Image to run |

Bank credentials **never** go into `.env` – they are entered in the browser only.

More: [reverse proxy and own certificates](docs/reverse-proxy.md) · [security model](docs/security.md)

## Updating, backup and removal

```bash
docker compose pull && docker compose up -d     # update
docker compose down                             # stop (data stays in the volume)
docker compose down -v                          # remove including all data
```

**Backup:** the volume `finance-console-data` contains everything (encrypted vault, encrypted settings and reports, audit log, certificate). Back it up while the container is stopped, e.g.

```bash
docker run --rm -v finance-console-data:/data -v "$PWD":/backup alpine tar czf /backup/kontolupe-backup.tgz -C /data .
```

The backup is useless without your passphrase – keep both safe.

### Upgrading from Finance Console

The data volume keeps its old name `finance-console-data`, so nothing is lost. Only the container and image names changed:

```bash
docker compose down                                   # in your old folder, with the old compose.yml
curl -fsSLO https://raw.githubusercontent.com/t0m5d1n3r/kontolupe-server/main/compose.yml
docker compose pull && docker compose up -d           # new container "kontolupe", same data
```

If you set `CONTAINER_NAME` or `IMAGE` in your `.env`, update them as well. The old image `ghcr.io/t0m5d1n3r/finance-console` keeps receiving the same updates for the time being, so nothing breaks if you upgrade later.

## Security

- Credentials are stored only **encrypted** (AES-256-GCM, key derived with scrypt from your passphrase) – never in env variables, compose files or `docker inspect`.
- Bank tokens live **only in memory**; auto-lock revokes them.
- HTTPS only, strict Content-Security-Policy, CSRF protection, brute-force lockout, IP allow-list (private networks by default).
- Max. 3 bank login attempts per 30 min to avoid an online-banking lock.
- Container runs as non-root with read-only file system, no capabilities and resource limits.
- **Trading is off** by default; if enabled every order needs cost disclosure, explicit confirmation and a TAN.

Details: [docs/security.md](docs/security.md) · Report vulnerabilities: [SECURITY.md](SECURITY.md)

> [!CAUTION]
> Do not expose the app directly to the internet. Use it in your home network or via VPN (WireGuard, Tailscale …).

## FAQ

<details>
<summary><b>How do I get a client ID and client secret?</b></summary>

comdirect offers private customers free access to its REST API. Request it in comdirect online banking (search for "REST API" / "API-Zugang"); afterwards you get a client ID and a client secret. comdirect publishes the API documentation on its developer website. The exact menu path may change – if in doubt, ask comdirect support.
</details>

<details>
<summary><b>Why is there a browser warning about the certificate?</b></summary>

The container creates a self-signed certificate on first start. Compare the SHA-256 fingerprint in `docker logs kontolupe` and accept it, put your own certificate into the volume, or run the app behind a reverse proxy with a trusted certificate – see [docs/reverse-proxy.md](docs/reverse-proxy.md).
</details>

<details>
<summary><b>"Zugriff aus diesem Netz nicht erlaubt" (403)</b></summary>

Your client IP is not in `ALLOWED_NETWORKS`. Add your network (e.g. `100.64.0.0/10` for Tailscale) or, behind a reverse proxy, set `TRUST_PROXY=true` so the real client IP is used.
</details>

<details>
<summary><b>Where do I find the setup code again?</b></summary>

`docker logs kontolupe`, or `docker exec kontolupe cat /data/setup-token`. It disappears once the setup is done.
</details>

<details>
<summary><b>I forgot my passphrase.</b></summary>

Owner: there is no recovery by design. Remove the volume (`docker compose down -v`) and set up again. Other users: the owner creates a new invitation code under *Sicherheit → Benutzer*.
</details>

<details>
<summary><b>Do I have to approve a push-TAN every time?</b></summary>

Yes – comdirect requires a TAN for every new API session. The app keeps the session alive while you use it and ends it on auto-lock.
</details>

<details>
<summary><b>Does the app send data anywhere?</b></summary>

No. It only talks to the comdirect API and – if you configure them – to your own Paperless-ngx and SMTP server. No telemetry, no external fonts or scripts.
</details>

<details>
<summary><b>Can several people use it?</b></summary>

Yes. The owner invites users with the roles *Mitglied* (member) or *Nur lesen* (read-only). Everyone has their own passphrase; the bank connection is approved via push-TAN on the account holder's phone.
</details>

<details>
<summary><b>Which other banks are supported?</b></summary>

Currently only comdirect. Support for further banks is being evaluated – feel free to open an issue.
</details>

<details>
<summary><b>Is this tax advice?</b></summary>

No. The tax overview, checklist and estimates are aids for collecting documents, without warranty.
</details>

## Under the hood

Kontolupe is deliberately small: no framework, no build step, no packages from npm. Everything a library would usually do lives in a few readable modules.

| Module | Job |
|---|---|
| [`app/server.mjs`](app/server.mjs) | HTTPS server, sessions, roles, CSRF protection, IP filter, rate limits |
| [`app/vault.mjs`](app/vault.mjs) | Credential vault: AES-256-GCM, key derived with scrypt from the passphrase |
| [`app/comdirect.mjs`](app/comdirect.mjs) · [`app/fetchers.mjs`](app/fetchers.mjs) | comdirect REST API with OAuth and push TAN, fetching every page |
| [`app/pdf.mjs`](app/pdf.mjs) · [`app/zip.mjs`](app/zip.mjs) | Own PDF generator and ZIP writer for the tax package, monthly report and exports |
| [`app/mailer.mjs`](app/mailer.mjs) | Small SMTP client (SMTPS, STARTTLS) for the monthly report |
| [`app/paperless.mjs`](app/paperless.mjs) · [`app/automation.mjs`](app/automation.mjs) | Upload to Paperless-ngx with tags, automation after every sign-in |
| [`app/public/`](app/public) | Plain JavaScript interface, 19 colour themes, 10 styles, 12 languages |

Every change goes through [CI](.github/workflows/ci.yml): a syntax check, the tests on Node 22 and 24 and an image build with a smoke test in demo mode. GitHub Actions builds the Docker images for amd64 and arm64 and publishes them on `ghcr.io`.

## Development

No build step, no npm dependencies – only **Node.js 22+**.

```bash
git clone https://github.com/t0m5d1n3r/kontolupe-server.git && cd kontolupe-server
DEMO_MODE=true TLS=off DATA_DIR=./data node app/server.mjs     # http://localhost:8443
node --test "test/*.test.mjs"                                              # run all tests
node scripts/screenshots.mjs                                   # regenerate docs/images (needs Chrome/Edge)
node scripts/tour.mjs                                          # rebuild the animated tour from the screenshots
```

| Path | Content |
|---|---|
| `app/server.mjs` | HTTP(S) server, API, sessions, vault handling |
| `app/comdirect.mjs` | comdirect REST API client (OAuth, session TAN, refresh) |
| `app/public/` | Frontend (vanilla JS, no framework), themes |
| `app/public/insights.mjs` | Budgets, radar, forecast, tax rules (shared by server and browser) |
| `app/demo/` | Demo bank with fictional data (also used by the tests) |
| `test/` | Integration and unit tests (`node --test`) |

## Contributing

Issues and pull requests are welcome – see [CONTRIBUTING.md](CONTRIBUTING.md).

Contact: for bugs, questions and feature requests please use [GitHub issues](https://github.com/t0m5d1n3r/kontolupe-server/issues). Please report security problems privately via [Report a vulnerability](https://github.com/t0m5d1n3r/kontolupe-server/security/advisories/new) (see [SECURITY.md](SECURITY.md)).

## License

[MIT](LICENSE) – provided "as is", without warranty. You are responsible for any actions taken with your bank account.
