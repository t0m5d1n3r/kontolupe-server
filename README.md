<p align="center">
  <b>Deutsch</b> ·
  <a href="README.en.md">English</a>
</p>

<img alt="Kontolupe: deine comdirect-Konten und dein Depot, selbst gehostet, verschlüsselt, ohne Cloud. Daneben die Übersicht der App im hellen und dunklen Design" src="docs/images/cover.png" width="100%">

<p align="center">
  <b>Dein Finanz-Cockpit, das dein Heimnetz nie verlässt.</b><br>
  Budgets, Prognosen, Abo-Radar, Depot und ein fertiges Steuer-Paket aus deinen comdirect-Daten.<br>
  Ein einzelner Docker-Container, ohne Cloud, ohne Tracker, ohne npm-Abhängigkeiten.
</p>

<table align="center">
  <tr>
    <td align="center" width="25%"><h3>0</h3>npm-Abhängigkeiten<br><sub>nur Node.js 22, eigener PDF-, ZIP- und SMTP-Code</sub></td>
    <td align="center" width="25%"><h3>~100 MB</h3>Arbeitsspeicher<br><sub>ein Container, amd64 und arm64</sub></td>
    <td align="center" width="25%"><h3>21</h3>Steuergruppen<br><sub>mit passender Anlage und Beleg-Checkliste</sub></td>
    <td align="center" width="25%"><h3>12</h3>Sprachen<br><sub>automatisch aus dem Browser erkannt</sub></td>
  </tr>
</table>

<p align="center">
  <a href="https://github.com/t0m5d1n3r/kontolupe-server/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/t0m5d1n3r/kontolupe-server/ci.yml?branch=main&label=CI&labelColor=0d2a52"></a>
  <a href="https://github.com/t0m5d1n3r/kontolupe-server/pkgs/container/kontolupe-server"><img alt="Docker-Image auf ghcr.io" src="https://img.shields.io/badge/ghcr.io-kontolupe--server-1f5fa8?labelColor=0d2a52&logo=docker&logoColor=white"></a>
  <img alt="Plattformen amd64 und arm64" src="https://img.shields.io/badge/Plattform-amd64_%7C_arm64-3d4a5c?labelColor=0d2a52">
  <img alt="Node 22" src="https://img.shields.io/badge/Node-22-3d4a5c?labelColor=0d2a52&logo=nodedotjs&logoColor=white">
  <a href="LICENSE"><img alt="MIT-Lizenz" src="https://img.shields.io/badge/Lizenz-MIT-3d4a5c?labelColor=0d2a52"></a>
</p>

<p align="center">
  <a href="#demo-ausprobieren"><img alt="Demo in 30 Sekunden starten" src="https://img.shields.io/badge/Demo_in_30_Sekunden-1F5FA8?style=for-the-badge&logo=docker&logoColor=white"></a>
  <a href="#schnellstart"><img alt="Schnellstart" src="https://img.shields.io/badge/Schnellstart-0D2A52?style=for-the-badge&logo=rocket&logoColor=white"></a>
  <a href="https://github.com/t0m5d1n3r/kontolupe"><img alt="Kontolupe für Android" src="https://img.shields.io/badge/App_f%C3%BCr_Android-0D2A52?style=for-the-badge&logo=android&logoColor=white"></a>
  <br>
  <a href="https://github.com/t0m5d1n3r/kontolupe-server/issues"><img alt="Fehler melden oder Wunsch äußern" src="https://img.shields.io/badge/Fehler_%26_W%C3%BCnsche-0D2A52?style=flat-square&logo=github&logoColor=white"></a>
  <a href="CHANGELOG.md"><img alt="Changelog" src="https://img.shields.io/badge/Changelog-0D2A52?style=flat-square&logo=keepachangelog&logoColor=white"></a>
</p>

> [!IMPORTANT]
> Unabhängiges Community-Projekt. **Keine Verbindung zur comdirect bank AG**, weder unterstützt noch geprüft von ihr. „comdirect“ ist eine Marke ihres Inhabers. Nutzung auf eigene Verantwortung.

> [!NOTE]
> **Früher „Finance Console“.** Seit Version 1.1 heißt das Projekt Kontolupe, genau wie die [Kontolupe-App für Android](https://github.com/t0m5d1n3r/kontolupe), die deine comdirect-Konten direkt auf dem Handy zeigt. Du nutzt noch die Finance Console? Siehe [Umstieg von der Finance Console](#umstieg-von-der-finance-console), deine Daten bleiben erhalten.

<table>
  <tr>
    <td width="33%" valign="top">
      <b>Bleibt bei dir</b><br>
      Läuft in deinem Heimnetz und spricht nur mit der offiziellen comdirect REST API, auf Wunsch mit deinem Paperless-ngx und Mailserver.
      Keine Cloud, keine Telemetrie, keine externen Schriften oder Skripte.
    </td>
    <td width="33%" valign="top">
      <b>Sicher ab Werk</b><br>
      Zugangsdaten im AES-256-GCM-Tresor, Bank-Tokens nur im Arbeitsspeicher, Auto-Sperre.
      Container ohne root, schreibgeschützt, ohne Capabilities. Handel ist aus, bis du ihn einschaltest.
    </td>
    <td width="33%" valign="top">
      <b>Weniger Papierkram</b><br>
      Umsätze landen automatisch in 21 Steuergruppen, die Beleg-Checkliste zeigt, was fehlt.
      Steuer-Paket als PDF, CSV und ZIP, Postbox-PDFs und Monatsbericht gehen direkt an Paperless-ngx.
    </td>
  </tr>
</table>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img alt="Kontolupe-Übersicht mit Gesamtvermögen, Girokonten, Depotwert, Gewinn und Verlust, Aufteilung des Vermögens und den größten Tagesbewegungen" src="docs/images/dashboard.png" width="100%">
</picture>

<sub>Die Übersicht im Demo-Modus mit erfundenen Daten. GitHub zeigt das Bild passend zu deinem hellen oder dunklen Design.</sub>

## In 30 Sekunden ausprobieren

Erfundene Daten, kein Bankkonto nötig:

```bash
docker run --rm -p 8443:8443 -e DEMO_MODE=true ghcr.io/t0m5d1n3r/kontolupe-server:latest
```

Dann `https://localhost:8443` öffnen, mehr unter [Demo ausprobieren](#demo-ausprobieren).

Die Kontolupe läuft als einzelner, gehärteter Docker-Container in deinem Heimnetz. Sie nutzt die offizielle **comdirect REST API**, verwahrt deine Zugangsdaten in einem verschlüsselten Tresor und macht aus deinen Bankdaten Budgets, Prognosen, Abo-Warnungen, Steuerübersichten und Monatsberichte, ohne Cloud-Dienst, Tracker oder externe Bibliotheken.

## Inhalt

- [Funktionen](#funktionen) · [Screenshots](#screenshots) · [Voraussetzungen](#voraussetzungen)
- [Schnellstart](#schnellstart) · [Demo](#demo-ausprobieren) · [Ersteinrichtung](#ersteinrichtung)
- [Einstellungen](#einstellungen) · [Update, Backup, Entfernen](#update-backup-und-entfernen)
- [Sicherheit](#sicherheit) · [FAQ](#faq) · [Unter der Haube](#unter-der-haube) · [Entwicklung](#entwicklung) · [Lizenz](#lizenz)

## Funktionen

| Bereich | Inhalt |
|---|---|
| **Übersicht** | Gesamtvermögen, Cash, Depotwert, Gewinn/Verlust gesamt und zum Vortag, Vermögensverlauf, Aufteilung, größte Tagesbewegungen |
| **Konten** | Salden; Umsätze für beliebige Zeiträume (alle Seiten), Suche, Filter, Notizen und `#Tags` je Umsatz, Export als CSV (Excel/international) und JSON |
| **Analyse** | Einnahmen/Ausgaben pro Monat, Kontostandsverlauf, Sparquote, Ausgaben nach Kategorie (Regeln editierbar), größte Empfänger, wiederkehrende Zahlungen mit Fixkosten |
| **Planung** | Kontostand-Prognose bis Monatsende, **Abo- und Vertrags-Radar** (Preiserhöhung, neue/ausgebliebene Lastschrift, Doppelabbuchung – ein Klick springt zu den Buchungen), Budgets mit Ampel, Sparziele, Tag-Auswertung |
| **Depot** | Positionen, Depotumsätze, Dividendenkalender, Freistellungsauftrag, Vorabpauschale (Schätzung), Kosten, Aufteilung nach Region/Art/Branche mit Hinweisen zum Umschichten |
| **Orders & Handel** | Orderbuch, Orders löschen; Handel mit Kostenausweis, Validierung und TAN – **standardmäßig aus** |
| **Postbox** | Dokumente auflisten, ansehen, herunterladen |
| **Steuern** | Jahresübersicht in 21 Steuergruppen mit passender Anlage, **Beleg-Checkliste** je Jahr, **Steuer-Paket** (PDF, Excel-CSV, Postbox-Dokumente als ZIP); mit **Paperless-ngx als Steuerablage**: Tags „Steuer &lt;Jahr&gt;“, „Privat“/„Gewerblich“ plus Bereich, gespeicherte Ansichten je Jahr, Steuer-Übersicht nach Paperless, Checkliste zeigt die dort abgelegten Belege |
| **Automatik** | Nach jeder Anmeldung: neue Postbox-PDFs an **Paperless-ngx**, **Monatsbericht** als PDF per Mail und/oder an Paperless |
| **Export-Center** | Beliebiger Zeitraum, CSV/JSON, Konten, Depot, Orders, Verlauf, HTML-Bericht und Postbox-PDFs in einem ZIP |
| **Mehrbenutzer** | Rollen Besitzer, Mitglied, Nur lesen; Einladungs-Codes, eigene Passphrase je Person; Übersicht aller Anmeldungen und Sitzungen |
| **Design** | 19 Farbthemes (hell/dunkel/automatisch) und 10 Stile (z. B. Corporate, Glas, Neumorph, Cyberpunk, Terminal, Hoher Kontrast) |
| **API-Explorer** | Lesender Zugriff auf alle unterstützten comdirect-Endpunkte als JSON |
| **Sprachen** | 12 Sprachen (u. a. Englisch, Französisch, Spanisch, Türkisch, Russisch, Ukrainisch, Chinesisch), automatisch aus der Browsersprache erkannt, je Benutzer gespeichert und jederzeit umschaltbar; Berichte und Mails in der Sprache des Benutzers |

## Screenshots

<p align="center"><img src="docs/images/tour.png" alt="Rundgang: Übersicht, Planung, Abo-Radar, Steuern, Depot, Automatik, Designs" width="900"></p>

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/planung.png"><img src="docs/images/gallery/planung.png" alt="Planung" width="440"></a><br><b>Planung</b><br><sub>Prognose, Abo-Radar, Budgets</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/radar-jump.png"><img src="docs/images/gallery/radar-jump.png" alt="Abo-Radar" width="440"></a><br><b>Abo-Radar</b><br><sub>ein Klick springt zu den passenden Buchungen</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/analyse.png"><img src="docs/images/gallery/analyse.png" alt="Analyse" width="440"></a><br><b>Analyse</b><br><sub>Einnahmen, Ausgaben, Kategorien, Sparquote</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/depot.png"><img src="docs/images/gallery/depot.png" alt="Depot" width="440"></a><br><b>Depot</b><br><sub>Positionen, Dividenden, Aufteilung</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/steuern.png"><img src="docs/images/gallery/steuern.png" alt="Steuern" width="440"></a><br><b>Steuern</b><br><sub>21 Steuerbereiche, Beleg-Checkliste, Steuer-Paket</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/konten.png"><img src="docs/images/gallery/konten.png" alt="Konten" width="440"></a><br><b>Konten</b><br><sub>Umsätze, Suche, Notizen, Export</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/automatik.png"><img src="docs/images/gallery/automatik.png" alt="Automatik" width="440"></a><br><b>Automatik</b><br><sub>Paperless-ngx, Monatsbericht per Mail</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/sicherheit.png"><img src="docs/images/gallery/sicherheit.png" alt="Sicherheit" width="440"></a><br><b>Sicherheit</b><br><sub>Benutzer, Rollen, Sitzungen</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/design-picker.png"><img src="docs/images/gallery/design-picker.png" alt="Design-Auswahl" width="440"></a><br><b>Design-Auswahl</b><br><sub>19 Farbthemes, 10 Stile</sub></td>
<td width="50%" align="center" valign="top"><a href="docs/images/dashboard-dark.png"><img src="docs/images/gallery/dashboard-dark.png" alt="Dunkelmodus" width="440"></a><br><b>Dunkelmodus</b></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="docs/images/theme-cyberpunk.png"><img src="docs/images/gallery/theme-cyberpunk.png" alt="Stil Cyberpunk" width="440"></a><br><b>Stil Cyberpunk</b></td>
<td width="50%" align="center" valign="top"><a href="docs/images/theme-glas.png"><img src="docs/images/gallery/theme-glas.png" alt="Stil Glas" width="440"></a><br><b>Stil Glas</b></td>
</tr>
</table>

<p align="center"><img src="docs/images/mobile.png" alt="Handy-Ansicht" width="220"><br><b>Auf dem Handy</b></p>

Ein Klick auf ein Bild öffnet die ganze Seite. Alle Bilder zeigen den eingebauten Demo-Modus mit erfundenen Daten.

## Voraussetzungen

| | |
|---|---|
| **Host** | Linux/Windows/macOS mit **Docker 20.10+** und **Docker Compose v2** (auch Portainer, Unraid, Synology, TrueNAS, Proxmox …) |
| **CPU** | `linux/amd64` oder `linux/arm64` (Raspberry Pi 4/5 geht) |
| **Ressourcen** | ca. 100 MB RAM (Limit 512 MB), < 100 MB Speicher |
| **Bank** | comdirect-Konto mit **REST-API-Zugang** (Client-ID und Client-Secret, siehe [FAQ](#faq)) und aktivierter **Push-TAN- oder photoTAN-App** |
| **Browser** | Jeder aktuelle Browser, Desktop oder Handy |
| **Optional** | Paperless-ngx, SMTP-Konto, Reverse-Proxy |

Auf dem Host wird nichts außer Docker benötigt.

## Schnellstart

```bash
mkdir kontolupe && cd kontolupe
curl -fsSLO https://raw.githubusercontent.com/t0m5d1n3r/kontolupe-server/main/compose.yml
docker compose up -d
docker logs kontolupe     # zeigt Einrichtungs-Code und Zertifikats-Fingerabdruck
```

Dann **`https://<docker-host>:8443`** öffnen, das selbstsignierte Zertifikat bestätigen (Fingerabdruck mit dem Log vergleichen) und die [Ersteinrichtung](#ersteinrichtung) durchlaufen.

<details>
<summary>Ohne Compose (<code>docker run</code>)</summary>

```bash
docker run -d --name kontolupe --restart unless-stopped \
  -p 8443:8443 -v finance-console-data:/data \
  --read-only --tmpfs /tmp:size=16m --cap-drop ALL --security-opt no-new-privileges:true \
  ghcr.io/t0m5d1n3r/kontolupe-server:latest
```
</details>

<details>
<summary>Image selbst bauen</summary>

```bash
git clone https://github.com/t0m5d1n3r/kontolupe-server.git && cd kontolupe-server
docker compose -f compose.yml -f compose.build.yml up -d --build
```
</details>

<details>
<summary>Unraid</summary>

Eine fertige Vorlage liegt in [`unraid/kontolupe.xml`](unraid/kontolupe.xml). Der Container läuft nicht als root – deshalb einmalig im Unraid-Terminal den Datenordner vorbereiten und die Vorlage holen:

```bash
mkdir -p /mnt/user/appdata/kontolupe && chown 1000:1000 /mnt/user/appdata/kontolupe
wget -O /boot/config/plugins/dockerMan/templates-user/my-Kontolupe.xml \
  https://raw.githubusercontent.com/t0m5d1n3r/kontolupe-server/main/unraid/kontolupe.xml
```

Danach **Docker → Container hinzufügen**, unter *Vorlage* **Kontolupe** wählen und **Anwenden**. Der Einrichtungscode steht im Container-Log.
</details>

<details>
<summary>CasaOS / ZimaOS</summary>

Im App-Store auf **+ → Install a customized app → Import** gehen und den Inhalt von [`casaos/docker-compose.yml`](casaos/docker-compose.yml) einfügen. Die Daten liegen in einem Docker-Volume, ein `chown` ist nicht nötig.
</details>

## Demo ausprobieren

Mit erfundenen Konten, Umsätzen und Depot, ganz ohne Bankzugang:

```bash
docker run --rm -p 8443:8443 -e DEMO_MODE=true ghcr.io/t0m5d1n3r/kontolupe-server:latest
```

`https://localhost:8443` öffnen, den Einrichtungs-Code aus der Ausgabe eingeben, Passphrase wählen, auf **Verbinden** klicken – die Push-TAN wird simuliert.

## Ersteinrichtung

1. App öffnen. Die Einrichtung fragt nach dem **Einrichtungs-Code** (`docker logs kontolupe` oder Datei `setup-token` im Volume). Er schützt eine frische Installation vor Fremden im Netz.
2. comdirect-**Client-ID, Client-Secret, Zugangsnummer und PIN** eingeben und eine **Master-Passphrase** (mind. 12 Zeichen) festlegen. Alles wird sofort damit verschlüsselt.
3. Mit der Passphrase anmelden, **Verbinden** klicken und die Push-TAN in der comdirect-App freigeben.
4. Optional: unter **Sicherheit → Benutzer** weitere Personen einladen, unter **Automatik** Paperless/Mail einrichten, unter **🎨 Design** das Aussehen wählen.

> [!WARNING]
> Die Master-Passphrase lässt sich **nicht wiederherstellen**. Ohne sie bleibt nur: Volume löschen und neu einrichten. Die Bankdaten liegen weiter bei der Bank, verloren gehen nur lokale Einstellungen (Budgets, Notizen, Berichte).

## Einstellungen

Alles ist optional. Eine `.env` neben die `compose.yml` legen ([Vorlage](.env.example)) und `docker compose up -d` erneut ausführen.

| Variable | Standard | Bedeutung |
|---|---|---|
| `HTTPS_PORT` | `8443` | Port auf dem Docker-Host |
| `BIND_ADDRESS` | `0.0.0.0` | Host-Adresse (`127.0.0.1` = nur lokal, z. B. hinter einem Proxy auf demselben Host) |
| `PUBLIC_HOST` | – | Hostnamen/IPs für das selbstsignierte Zertifikat, kommagetrennt |
| `ALLOWED_NETWORKS` | private Netze | Erlaubte Client-Netze (CIDR), Standard `10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,127.0.0.0/8` |
| `AUTO_LOCK_MINUTES` | `15` | Auto-Sperre nach Inaktivität |
| `TRADING_ENABLED` | `false` | Handel freischalten (**echtes Geld**) |
| `DEMO_MODE` | `false` | Erfundene Daten statt echter Bankverbindung |
| `TLS` | `on` | `off` nur hinter einem HTTPS-Reverse-Proxy |
| `TRUST_PROXY` | `false` | `X-Forwarded-For` auswerten (nur hinter vertrauenswürdigem Proxy) |
| `TZ` | `Europe/Berlin` | Zeitzone |
| `CONTAINER_NAME` | `kontolupe` | Containername |
| `RESTART_POLICY` | `unless-stopped` | Neustart-Verhalten |
| `MEM_LIMIT` | `512m` | Speicherlimit |
| `DATA_VOLUME` | `finance-console-data` | Name des Docker-Volumes |
| `IMAGE` | `ghcr.io/t0m5d1n3r/kontolupe-server:latest` | Image |

In die `.env` gehören **keine** Zugangsdaten.

Mehr: [Reverse-Proxy und eigene Zertifikate](docs/reverse-proxy.md) · [Sicherheitskonzept](docs/security.md)

## Update, Backup und Entfernen

```bash
docker compose pull && docker compose up -d     # Update
docker compose down                             # stoppen (Daten bleiben im Volume)
docker compose down -v                          # inklusive aller Daten entfernen
```

**Backup:** Das Volume `finance-console-data` enthält alles (verschlüsselter Tresor, verschlüsselte Einstellungen und Berichte, Protokoll, Zertifikat):

```bash
docker run --rm -v finance-console-data:/data -v "$PWD":/backup alpine tar czf /backup/kontolupe-backup.tgz -C /data .
```

Ohne Passphrase ist das Backup wertlos – beides sicher aufbewahren.

### Umstieg von der Finance Console

Das Daten-Volume behält seinen alten Namen `finance-console-data`, es geht also nichts verloren. Nur Container- und Image-Name haben sich geändert:

```bash
docker compose down                                   # im alten Ordner, mit der alten compose.yml
curl -fsSLO https://raw.githubusercontent.com/t0m5d1n3r/kontolupe-server/main/compose.yml
docker compose pull && docker compose up -d           # neuer Container „kontolupe“, gleiche Daten
```

Falls Sie in der `.env` `CONTAINER_NAME` oder `IMAGE` gesetzt haben, passen Sie diese ebenfalls an. Das alte Image `ghcr.io/t0m5d1n3r/finance-console` bekommt vorerst weiter dieselben Updates – wer später umsteigt, hat also keinen Nachteil.

## Sicherheit

- Zugangsdaten nur **verschlüsselt** (AES-256-GCM, Schlüssel per scrypt aus der Passphrase), nie in Umgebungsvariablen, Compose-Dateien oder `docker inspect`.
- Bank-Tokens nur **im Arbeitsspeicher**, die Auto-Sperre widerruft sie.
- Nur HTTPS, strikte Content-Security-Policy, CSRF-Schutz, Sperre nach Fehlversuchen, IP-Filter (standardmäßig private Netze).
- Höchstens 3 Bank-Logins pro 30 Minuten, damit das Online-Banking nicht gesperrt wird.
- Container als Nicht-root, schreibgeschütztes Dateisystem, keine Capabilities, Ressourcenlimits.
- **Handel ist aus**; wenn aktiviert: Kostenausweis, ausdrückliche Bestätigung und TAN für jede Order.

Details: [docs/security.md](docs/security.md) · Sicherheitslücken melden: [SECURITY.md](SECURITY.md)

> [!CAUTION]
> Die App nicht direkt ins Internet stellen. Im Heimnetz oder per VPN (WireGuard, Tailscale …) nutzen.

## FAQ

<details>
<summary><b>Woher bekomme ich Client-ID und Client-Secret?</b></summary>

comdirect bietet Privatkunden kostenlos Zugang zur REST API. Du beantragst ihn im Online-Banking (Suche nach „REST API“ bzw. „API-Zugang“) und erhältst danach Client-ID und Client-Secret. Die API-Dokumentation veröffentlicht comdirect auf seiner Entwickler-Seite. Der genaue Menüpfad kann sich ändern – im Zweifel den comdirect-Support fragen.
</details>

<details>
<summary><b>Warum warnt der Browser vor dem Zertifikat?</b></summary>

Beim ersten Start erzeugt der Container ein selbstsigniertes Zertifikat. Fingerabdruck mit `docker logs kontolupe` vergleichen und bestätigen, ein eigenes Zertifikat ins Volume legen oder einen Reverse-Proxy nutzen – siehe [docs/reverse-proxy.md](docs/reverse-proxy.md).
</details>

<details>
<summary><b>„Zugriff aus diesem Netz nicht erlaubt“ (403)</b></summary>

Deine IP liegt nicht in `ALLOWED_NETWORKS`. Netz ergänzen (z. B. `100.64.0.0/10` für Tailscale) oder hinter einem Reverse-Proxy `TRUST_PROXY=true` setzen.
</details>

<details>
<summary><b>Wo finde ich den Einrichtungs-Code wieder?</b></summary>

`docker logs kontolupe` oder `docker exec kontolupe cat /data/setup-token`. Nach der Einrichtung verschwindet er.
</details>

<details>
<summary><b>Ich habe meine Passphrase vergessen.</b></summary>

Besitzer: absichtlich keine Wiederherstellung – Volume löschen (`docker compose down -v`) und neu einrichten. Andere Benutzer: Der Besitzer erzeugt unter *Sicherheit → Benutzer* einen neuen Einladungs-Code.
</details>

<details>
<summary><b>Muss ich jedes Mal eine Push-TAN freigeben?</b></summary>

Ja, comdirect verlangt für jede neue API-Sitzung eine TAN. Die App hält die Sitzung während der Nutzung offen und beendet sie bei der Auto-Sperre.
</details>

<details>
<summary><b>Schickt die App Daten irgendwohin?</b></summary>

Nein. Sie spricht nur mit der comdirect-API und – falls eingerichtet – mit deinem Paperless-ngx und deinem Mailserver. Keine Telemetrie, keine externen Schriften oder Skripte.
</details>

<details>
<summary><b>Welche anderen Banken werden unterstützt?</b></summary>

Derzeit nur comdirect. Weitere Banken werden geprüft – gern ein Issue anlegen.
</details>

<details>
<summary><b>Ist das Steuerberatung?</b></summary>

Nein. Steuerübersicht, Checkliste und Schätzungen sind Hilfen zum Sammeln von Belegen, ohne Gewähr.
</details>

## Unter der Haube

Die Kontolupe ist bewusst klein gehalten: kein Framework, kein Build-Schritt, keine Pakete aus npm. Alles, was sonst eine Bibliothek erledigt, steckt in wenigen, lesbaren Modulen.

| Modul | Aufgabe |
|---|---|
| [`app/server.mjs`](app/server.mjs) | HTTPS-Server, Sitzungen, Rollen, CSRF-Schutz, IP-Filter, Ratenbegrenzung |
| [`app/vault.mjs`](app/vault.mjs) | Tresor für die Zugangsdaten: AES-256-GCM, Schlüssel per scrypt aus der Passphrase |
| [`app/comdirect.mjs`](app/comdirect.mjs) · [`app/fetchers.mjs`](app/fetchers.mjs) | comdirect REST API mit OAuth und Push-TAN, Abruf aller Seiten |
| [`app/pdf.mjs`](app/pdf.mjs) · [`app/zip.mjs`](app/zip.mjs) | eigener PDF-Generator und ZIP-Schreiber für Steuer-Paket, Monatsbericht und Export |
| [`app/mailer.mjs`](app/mailer.mjs) | kleiner SMTP-Client (SMTPS, STARTTLS) für den Monatsbericht |
| [`app/paperless.mjs`](app/paperless.mjs) · [`app/automation.mjs`](app/automation.mjs) | Upload nach Paperless-ngx mit Tags, Automatik nach jeder Anmeldung |
| [`app/public/`](app/public) | Oberfläche in reinem JavaScript, 19 Farbthemes, 10 Stile, 12 Sprachen |

Jede Änderung läuft durch die [CI](.github/workflows/ci.yml): Syntaxprüfung, Tests mit Node 22 und 24 und ein Image-Build mit Rauchtest im Demo-Modus. Die Docker-Images für amd64 und arm64 baut GitHub Actions und veröffentlicht sie auf `ghcr.io`.

## Entwicklung

Kein Build-Schritt, keine npm-Abhängigkeiten – nur **Node.js 22+**:

```bash
git clone https://github.com/t0m5d1n3r/kontolupe-server.git && cd kontolupe-server
DEMO_MODE=true TLS=off DATA_DIR=./data node app/server.mjs     # http://localhost:8443
node --test "test/*.test.mjs"                                              # alle Tests
node scripts/screenshots.mjs                                   # Screenshots neu erzeugen (Chrome/Edge nötig)
node scripts/tour.mjs                                          # animierten Rundgang aus den Screenshots bauen
```

Beiträge sind willkommen – siehe [CONTRIBUTING.md](CONTRIBUTING.md).

Kontakt: Fehler, Fragen und Wünsche bitte als [GitHub-Issue](https://github.com/t0m5d1n3r/kontolupe-server/issues). Sicherheitsprobleme bitte vertraulich über [Report a vulnerability](https://github.com/t0m5d1n3r/kontolupe-server/security/advisories/new) melden (siehe [SECURITY.md](SECURITY.md)).

## Lizenz

[MIT](LICENSE) – ohne Gewähr. Für alle Aktionen mit deinem Bankkonto bist du selbst verantwortlich.
