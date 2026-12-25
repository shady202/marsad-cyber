<div align="center">

<img src="public/mark.svg" width="88" alt="Marsad Cyber logo">

# Marsad Cyber · مرصد

**Reported cyber attacks from around the world on a 3D globe, that you can talk to.**

![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![Vue 3](https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs&logoColor=white)
![CesiumJS](https://img.shields.io/badge/CesiumJS-1.135-6CADDF?logo=cesium&logoColor=white)
![All rights reserved](https://img.shields.io/badge/licence-all%20rights%20reserved-FF6B5E)

[Quick start](#quick-start) · [What it shows](#what-it-shows) · [Commands](#talk-to-it) · [Reading the map](#reading-the-map-honestly) · [Privacy](#privacy-and-security) · [Licence](#licence)

<img src="docs/all.jpg" alt="The globe with numbered circles showing how many attacks were reported in each area">

</div>

Marsad ("observatory" in Arabic) Cyber brings public security data together on one globe. It runs on your own computer. Ten of its thirteen types work without a key, and a free Cloudflare key adds the other three.

It is the sister project of [Marsad](https://github.com/shady202/marsad), a live globe of flights, ships and satellites.

## Highlights

- **Thirteen types**, from DDoS and ransomware to AI attacks, data breaches and internet outages.
- **Numbers you can open:** each circle shows how many reports an area has. Click it and it splits into smaller groups, then into single places.
- **Country pages:** pick a country to see every type reported there and how it ranks.
- **Advice on every card:** what the attack is and how to protect yourself.
- **Security briefing:** alerts, news and research from 17 government agencies, publishers and research teams.
- **Exploited flaws:** security holes attackers are using now, with the chance of attack and the US fix-by date.
- **Voice or text:** say "phishing in Malaysia" or "compare China and India".

## Gallery

<table>
<tr>
<td width="50%" align="center"><img src="docs/ddos.jpg" alt="DDoS attack routes between countries"><br><b>DDoS routes</b>, coloured by the country under attack</td>
<td width="50%" align="center"><img src="docs/ransom.jpg" alt="Ransomware victims by country"><br><b>Ransomware victims</b> in the last 30 days</td>
</tr>
<tr>
<td width="50%" align="center"><img src="docs/ai.jpg" alt="Countries named in stories about AI attacks"><br><b>AI attacks</b> in the news, by country named</td>
<td width="50%" align="center"><img src="docs/country.jpg" alt="Everything reported in Germany"><br><b>Country page</b>, here Germany</td>
</tr>
</table>

<div align="center">
<img src="docs/europe.jpg" alt="Numbered circles across Europe"><br><b>Closer in</b>, the numbers split into smaller areas, here Europe
</div>

## Quick start

You need [Node.js 22 or newer](https://nodejs.org) and Chrome or Edge.

1. Choose **Code → Download ZIP** at the top of this page, then unzip it.
2. Double-click `start-windows.bat`. On Mac or Linux, run `start-mac-linux.command`.
3. The first start takes a few minutes to prepare. Marsad Cyber then opens at <http://localhost:4700>.

To stop it, close its window or press <kbd>Ctrl</kbd> + <kbd>C</kbd> in it.

<details>
<summary><b>Start from a terminal instead</b></summary>

```sh
git clone https://github.com/shady202/marsad-cyber.git
cd marsad-cyber
npm install
npm run build
npm start
```

</details>

**Optional free key:** DDoS, route hijacks and internet outages come from Cloudflare Radar. Open **Settings** (the gear) and follow the steps to add a key.

## What it shows

The number in a circle is the count of reports in that area, and the colour is the type. DDoS circles have a dot instead, because that data comes as percentages.

| Type | What a spot means | Source | Refreshed |
|---|---|---|---|
| DDoS | Origin and target countries, last 24 hours | Cloudflare Radar (free key) | 30 min |
| AI attacks | Countries named in headlines about AI-powered attacks and attacks on AI, last 12 months | Selected news and security publishers | 6 h |
| Phishing | Where a fake site is hosted | OpenPhish | 4 h |
| Malware control | A server suspected of controlling infected computers | C2IntelFeeds, abuse.ch Feodo Tracker | 6 h |
| Ransomware | Victims claimed per country, last 30 days | ransomware.live | 3 h |
| Data breaches | Country named in the description of a verified breach, last 12 months | Have I Been Pwned | 6 h |
| Password, website, email and phone attacks | Machines reported in the last 48 hours | blocklist.de | 30 min |
| Scanners | The 500 most active | SANS Internet Storm Center | 1 h |
| Route hijacks | Country of the affected network, high-confidence cases, last 24 hours | Cloudflare Radar (free key) | 30 min |
| Internet outages | Where the internet stopped or dropped sharply, last 28 days | Cloudflare Radar (free key) | 30 min |

The menu also has **Exploited flaws** (CISA KEV and FIRST EPSS). The AI attacks card adds documented cases from MITRE ATLAS.

<details>
<summary><b>Who the security briefing reads</b></summary>

- **Official alerts:** CISA (US), NCSC (UK), CERT-EU, Canadian Centre for Cyber Security, JPCERT (Japan)
- **News:** BleepingComputer, The Hacker News, Krebs on Security, Dark Reading, The Record, SecurityWeek, CyberScoop
- **Research:** SANS Internet Storm Center, Cisco Talos, Palo Alto Unit 42, Microsoft Security, Google Threat Intelligence

News on country and attack cards comes through Google News, limited to a fixed list of publishers and the last six months. For a country, the headline has to name it.

</details>

## Talk to it

Press the microphone, or type in the bar at the bottom.

| Say | What happens |
|---|---|
| `Egypt` | Opens the country page |
| `Phishing in Malaysia` | Shows one type in one country |
| `Compare China and India` | Puts two countries side by side |
| `Only ransomware` | Hides everything else |
| `Is the internet down in Haiti` | Shows reported outages there |
| `How do I protect against phishing` | Gives short advice |
| `World overview` | Lists the top countries for each type |
| `Latest news` | Opens the security briefing |

Small spelling mistakes and Arabic country names work too.

## Reading the map honestly

- **This is not live.** These are reports collected over hours, days or months, depending on the type.
- **A spot does not show who is behind an attack.** It is roughly where a machine sits, and many of these machines were hacked themselves.
- **Circles are placed roughly.** From far away one circle stands for a whole area and is moved a little so circles do not overlap. Zoom in for the reported places.
- **Higher numbers can simply mean more servers.** Large hosting countries always look busy.
- **Some phishing sites are not drawn.** Sites behind worldwide networks such as Cloudflare have no single location, so they are only counted.
- **Ransomware numbers are claims made by the gangs.** Victim names are left out on purpose.
- **AI attacks are counted from headlines**, because I found no free, trusted list by place.
- **Outages are often power or cable cuts, and route hijacks are often mistakes.** Neither proves an attack.

Do not use Marsad Cyber as your only source for security decisions.

## Privacy and security

- The server accepts connections from your own computer only.
- The Cloudflare key is saved in a local `.env` file, which Git ignores. Never share it.
- Attacker addresses are located offline, in a database on your computer.
- Phishing sites are never opened. Their names are looked up through Google DNS and shown in a broken form (`hxxps://example[.]com`) that cannot be clicked.
- Places you search for and countries you open are looked up at the services listed on this page.
- Chrome and Edge may send your voice to their maker's speech service.

## Development

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app from source |
| `npm run build` | Makes the version that the start files run |

| Folder | Contents |
|---|---|
| `server/` | Local web server, data feeds, caching and country data |
| `src/` | The Vue app: globe, attack types, cards, commands and voice |
| `scripts/` | Prepares CesiumJS |
| `docs/` | Screenshots |

Built with Vue 3, Pinia, Vite, CesiumJS, LERC, Lucide icons and Readex Pro.

## Troubleshooting

| Problem | Try this |
|---|---|
| A type shows "free key" | Add the free Cloudflare key in Settings |
| A type shows "no answer" | Its source may be busy. Wait a few minutes and turn it on again |
| The globe is slow | Turn on hardware acceleration in your browser and turn off types you do not need |

## Licence

Copyright (c) 2026 shady202. All rights reserved. This is not open source.

You may read the code and run your own copy for personal, educational or evaluation use. You may not use it commercially, share or sell it, or publish changed versions without permission. The permission can be withdrawn at any time. The full terms are in [LICENSE](LICENSE).

The libraries, maps and data feeds belong to their owners and keep their own terms, listed in [THIRD-PARTY.md](THIRD-PARTY.md). Some of the data is for non-commercial use only. IP geolocation by [DB-IP](https://db-ip.com).
