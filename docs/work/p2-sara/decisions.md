# p2-sara: decisions and deviations

One line each. D-P1 to D-P6 were approved with the plan (plan.md, section 0); the rest came up while building.

- **D-P1 Port.** 5173 is held by another project on this machine. The e2e and the screenshots ran through a scratch
  Playwright config on 5177 (repo config untouched); `npm run check` needs 5173 free.
- **D-P2 One action.** "Seal this link and add it to the map" creates the link-only evidence item (custody `sealed`,
  no pixels), the node, the forward edges, and an `observed` registry entry for a new channel.
- **D-P3 pHashes sent.** `/telegram/related` gets only the pHashes of the survivor's own sealed pictures and the case's
  channels. No sealed picture: "seal a screenshot first" and no request.
- **D-P4 Mark as submitted.** It sets `reportStatus` to submitted with `simulated: true` and the label to `reported`;
  `officially_verified` is never downgraded (test in lib/reports.test.ts).
- **D-P5 Link by hand.** It becomes a `page` node (or a `post` node for a post URL) with a Survivor-reported edge from
  the node the person picks; the default is the earliest seen.
- **D-P6 Skills.** `frontend-design` and `ponytail` are not installed; their rules were applied by hand.
- **D-P7 Edge labels by the target.** At the middle of the line, the three labels leaving 412 stacked on one another at
  390 px. Each label now sits just above its arrow and wraps to a card's width.
- **D-P8 Vite first-load reload.** In dev, the first import of the lazy map makes Vite optimise `@xyflow/react` and
  reload the page, which locks the vault. The e2e imports the map module once before loading the scenario. The
  production build is not affected.
- **D-P9 Counts in Bangla digits.** i18next's `{{count}}` prints ASCII digits; the strings use `{{n}}` formatted by
  `core/ui/format` (`count` still picks the plural form). A post number is an ID, so no thousands separator.
- **D-P10 Groups only from pictures.** Link items have no pHash of their own, so `/app/spread` groups the person's
  sealed pictures. The map is where links and posts are connected.
- **D-P11 Reports tabs.** Telegram and Facebook always; Instagram and "other" appear only when the case has a link
  there. This is within the 13:00 cut line.
- **D-P12 No Telegram address.** The proposal gives none, so the Telegram text and the how-to line say "use Telegram's
  in-app report" and no address is shown.
