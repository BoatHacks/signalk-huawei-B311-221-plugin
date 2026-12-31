# Changelog

## 0.1.7 - 2026-12-31

- Fixed: a slight dip in the router's traffic counter was treated as a
  counter reset and added the router's whole lifetime total (hundreds of
  GB) to the plan's used data. Only a fall to below half now counts as a
  reset. A total that is already wrong stays until you correct it with
  "Set used data" or the period ends.
- Web page: panels and the message list now update in place, so keyboard
  focus, text selection and clicks are no longer lost on each poll.
- Web page: the clock and message times show ship time (from
  `environment.time.timezoneOffset`), or UTC with `Z`, never the
  browser's timezone. Dates are `YYYY-MM-DD`.
- Web page: "Set used data" is an inline field instead of a browser
  prompt.
- Web page: follows the Signal K visuals guideline more closely: 48 px
  touch targets, new button and input style, `#080a0c` background and
  `theme-color`, and the app icon as favicon.

## 0.1.6 - 2026-10-21

- Fixed: after the router had been unreachable, a probe that failed with a
  bad answer (instead of a network error) was never retried, so the plugin
  stayed on "Router unreachable" with no further polling until it was
  restarted. It now keeps probing with the usual backoff.

## 0.1.5 - 2026-10-08

- Web page: restyled to match Status Tiles. Flat panels with thick state
  borders and corner brackets, uppercase state-coloured labels, white
  monospace numbers, and a top band with the title, a router link indicator
  and a clock. Sizes scale with the screen but keep a readable minimum on
  phones.

## 0.1.4 - 2026-10-08

- Data plan: "Set used data" in the web page lets an admin enter the data
  already used in the current plan period, as the carrier shows it, for
  installs that start mid-cycle. It ends with the period.

## 0.1.3 - 2026-10-08

- Messages sent from the web page now appear in the message list, ordered by
  time with the received ones.
- A delivery report from the router now marks the matching sent message as
  delivered (a check mark). Failed sends show a cross.

## 0.1.2 - 2026-10-08

- Web page: on phone widths (below 900 px) it now has Status and SMS tabs,
  with the unread count on the SMS tab. Wide screens still show everything.
- Web page: the SMS list height follows the screen and no longer cuts off the
  last message.

## 0.1.1 - 2026-10-08

- No code changes from 0.1.0. Published through the GitHub release workflow
  (npm trusted publishing) to test that path.

## 0.1.0 - 2026-10-08

- Published as `@boathacks/signalk-huawei-b311-221`: npm refused the unscoped
  name as spam. The plugin id and REST paths are unchanged.

- First release: router client, signal / connection / traffic publishing under
  `networking.lte.*`, plugin-tracked data plan with notifications, SMS receive
  and send, REST API, offline web page, Status Tiles example set, and a fixture
  capture script.
- Checked against a real B311-221 (software 11.0.2.2): login, signal,
  connection, traffic, and receiving and sending SMS (7-bit and UCS2). Field
  names pinned, real fixtures added. Router uptime and WAN IP now come from
  `device/information`; `monitoring/status` does not carry them.
- The unread SMS count now follows the router's own total (the inbox can be
  larger than the page the plugin reads), and a burst of new messages larger
  than one page is read in full so none is missed.
- Delivery reports, which the router files in the inbox with no text, are no
  longer shown or announced as new messages, and the ones still unread on the
  newest messages are taken off the unread count.
