<div align="center">

<img src="public/mark.svg" width="72" alt="">

# Marsad Cyber

**Reported cyber attacks from around the world, on a 3D globe.**

Thirteen types, from DDoS and ransomware to AI attacks and data breaches, drawn from public sources.

</div>

![DDoS lines, ransomware, phishing and more on the globe](docs/all.jpg)

## What it shows

| Type | What a spot means | Source | Refreshed |
| --- | --- | --- | --- |
| DDoS | Origin and target countries, as arcs in the colour of the target | Cloudflare Radar (free key) | 30 min |
| AI attacks | Countries named in headlines about AI-powered attacks and attacks on AI, last 12 months | The trusted publishers below, MITRE ATLAS, CISA | 6 h |
| Phishing | Where a fake site is hosted | OpenPhish | 4 h |
| Malware control | A server suspected of controlling infected computers | C2IntelFeeds, abuse.ch Feodo Tracker | 6 h |
| Ransomware | Victims per country, last 30 days | ransomware.live | 3 h |
| Data breaches | Country named in the description of a verified breach, last 12 months | Have I Been Pwned | 6 h |
| Password, website, email and phone attacks | Machines reported in the last 48 hours | blocklist.de | 30 min |
| Scanners | The 500 most active | SANS Internet Storm Center | 1 h |
| Route hijacks | Country of the affected network, high-confidence cases, last 24 hours | Cloudflare Radar (free key) | 30 min |
| Internet outages | Where the internet stopped or dropped sharply, last 28 days | Cloudflare Radar (free key) | 30 min |
| Exploited flaws | A list of security holes in use by attackers, with the chance of attack and the US fix-by date | CISA KEV, FIRST EPSS | 6 h |

## Where the news comes from

The security briefing reads the publishers' own feeds:

- **Official alerts:** CISA (US), NCSC (UK), CERT-EU, Canadian Centre for Cyber Security, JPCERT (Japan)
- **News:** BleepingComputer, The Hacker News, Krebs on Security, Dark Reading, The Record, SecurityWeek, CyberScoop
- **Research:** SANS Internet Storm Center, Cisco Talos, Palo Alto Unit 42, Microsoft Security, Google Threat Intelligence

News on country and attack cards comes through Google News, limited to a fixed list of established security and news publishers from the last six months. For a country, the headline has to name it.

## Using it

Click a spot for what was seen there, how to protect yourself, and related news. You can also type or say a country ("Egypt"), an attack in a country ("phishing in Malaysia"), a comparison ("compare China and India"), or "how do I protect against phishing". Small spelling mistakes and Arabic country names work too. The chart button opens a world overview with the top countries for each attack.

<table>
<tr><td width="50%"><img src="docs/ransom.jpg" alt="Ransomware victims by country"></td><td width="50%"><img src="docs/country.jpg" alt="All attack types seen in Germany"></td></tr>
<tr><td>Ransomware victims by country</td><td>Everything seen in one country</td></tr>
</table>

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run build
npm start
```

Then open http://localhost:4700. On Windows you can double-click `start-windows.bat` instead.

DDoS, route hijacks and internet outages need a free Cloudflare key. Open Settings in the app and follow the four steps. Everything else works straight away.

## How it works

- **Vue 3 and CesiumJS** draw the globe. Terrain is decoded from Esri LERC tiles in the browser.
- **A small Node server** collects the feeds, caches them, and waits as long as a source asks when it says "too many requests".
- **Locations are looked up offline** in a DB-IP database, so attacker addresses are not sent to a lookup service.
- **Phishing sites are never opened.** Their names are resolved through Google DNS, and their addresses are shown in a broken form (`hxxps://example[.]com`) that cannot be clicked.
- **The server listens on this computer only**, checks host and origin, and keeps the key in a local `.env` file.

## Reading the map honestly

- These are reports collected over hours or days. The map does not show attacks as they happen.
- A location is approximate, and it is where a machine sits. Many of these machines were hacked themselves, so a spot does not show who is behind an attack.
- Sites behind worldwide networks such as Cloudflare have no single location. They are counted but not drawn.
- Ransomware numbers are claims made by the gangs. Victim names are left out on purpose.
- Outages are often power cuts or cable cuts, and route hijacks are often mistakes. Neither proves an attack.
- AI attacks are counted from news headlines, because no free list by place exists. More news about a country does not prove more attacks.
- A country with many spots may simply have many servers.

## Licence

Copyright (c) 2026 shady202. All rights reserved. This is not open source.

You may read the code and run your own copy for personal, educational or evaluation use. You may not use it commercially, share or sell it, or publish changed versions without permission. The permission can be withdrawn at any time. The full terms are in [LICENSE](LICENSE).

The libraries, maps and data feeds belong to their owners and keep their own terms, listed in [THIRD-PARTY.md](THIRD-PARTY.md). Some of the data is for non-commercial use only. IP geolocation by [DB-IP](https://db-ip.com).
