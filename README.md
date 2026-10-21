# @boathacks/signalk-huawei-b311-221

A [Signal K](https://signalk.org) server plugin for the Huawei B311-221 LTE
router, the common boat internet box. It publishes signal quality,
connection status and data usage as Signal K paths, tracks your data plan,
and lets you read and send SMS from a small web page.

![Webapp](docs/images/webapp.png)

On a phone:

<img src="docs/images/webapp-phone.png" alt="The web page on a phone" width="300">

> **Status: early release, running on one boat.** Checked against one
> real B311-221 (software 11.0.2.2, WebUI 11.0.2.1) and running in a real
> Signal K server: login, signal, connection, traffic, receiving SMS, sending
> SMS as 7-bit and UCS2 text, and delivery reports all work. Other firmware
> versions are untested, as are several admin sessions open at once. If your
> router answers differently, please open an issue
> (`scripts/capture-fixtures.mjs` records what it sends).
> Details: [docs/SPEC.md](docs/SPEC.md) §13 and
> [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md).

## What you get

- **Signal and connection data** under `networking.lte.*`: RSRP, RSRQ, SINR,
  RSSI (dBm / dB), bars, a 0-1 `radioQuality`, operator, network type, band,
  cell, roaming, WAN IP, router uptime. Paths follow the existing LTE plugins
  where they overlap (netgear, teltonika), so [`@meri-imperiumi/signalk-internet`](https://www.npmjs.com/package/@meri-imperiumi/signalk-internet) and similar
  consumers keep working. Weak-signal notifications come from the paths'
  `meta.zones`, raised by the server.
- **Data plan tracking.** Set your plan size and reset day; the plugin counts
  usage itself (robust against router reboots) and raises notifications at
  80 % and 95 % by default. Installed in the middle of a billing cycle? Press
  **Set used data** on the web page and enter the figure your carrier shows;
  the plugin keeps counting from there. The correction ends with the cycle.
- **SMS.** Receive (a notification per new message) and send, from the web
  page or the REST API. Messages you send appear in the list with the
  received ones, ordered by time, and get a check mark once the router files
  the delivery report (a cross if the send failed). The plugin keeps the
  newest 50 sent messages itself, because the router has no outbox for it.
  Sending, deleting and changing the plan need admin rights.
- **A web page** in the style of [Status
  Tiles](https://github.com/meri-imperiumi/signalk-status-tiles) (flat
  panels, state-coloured borders and corner brackets, day and night colours
  that follow `environment.mode`), working offline with nothing loaded from
  the internet. On a phone it shows Status and SMS as two tabs.
- **Status Tiles tiles.** The plugin offers a ready-made tile set (signal,
  connection, data plan, router link, SMS) that you can add with the `+`
  button in Status Tiles.

## Configuration

In the Signal K admin UI under Plugin Config: the router address
(default `http://192.168.8.1`), the admin password, update intervals, and
optionally the plan size, reset day and warning thresholds. The plugin logs
in to the router with one session and keeps it. **That can log you out of the
router's own web page**, because the router allows few admin sessions.

Limits of the delivery marks: a delivery report carries only the recipient's
number and a time, so each one is matched to the oldest sent message still
waiting for a report to that number. A long message that goes out in several
parts can tick a later message early, and a report that arrives more than a
day late is not matched.

## Security

The REST API lives under `/plugins/signalk-huawei-b311-221/`. Reading status
needs a logged-in Signal K user; everything that changes something is
admin-only. If your Signal K server has security switched off, anyone on the
network can use it, as with the rest of that server. SMS text from other
people is treated as untrusted and only ever shown as plain text.

## Development

```sh
npm install
npm run lint && npm run typecheck && npm test
scripts/dev-server.sh setup && scripts/dev-server.sh start   # local Signal K test server
node scripts/capture-fixtures.mjs --help                     # record real router responses
```

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the test server and what has
been verified against a real one.

Design documents are in [docs/](docs/): [SPEC](docs/SPEC.md),
[ARCHITECTURE](docs/ARCHITECTURE.md), [decisions and open
questions](docs/OPEN_QUESTIONS.md), and the [plans](docs/plans/).

## Requirements

Signal K server with Node.js 20.19 or newer (tested on 20, 22 and 24). On
servers older than the ones that introduced `router.access()` for plugin
routes, the status and SMS-list routes fall back to admin-only.

## Licence

MIT
