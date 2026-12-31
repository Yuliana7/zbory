# Changelog

What changed in each release of Zbory. Versions follow [semantic versioning](https://semver.org/): a major version for changes that need people to act (like a move to a new address), a minor one for new features, a patch for fixes. Each version is tagged `vX.Y.Z`, with the same notes on the [releases page](https://github.com/Yuliana7/zbory/releases).

## [1.0.0] — 2026-12-31

The first official release, after a beta from April to December 2026 (pull requests #1–#67).

### A new address

- The app now lives at **[zbory-app.pages.dev](https://zbory-app.pages.dev/)**, on Cloudflare Pages.
- The old address, `yuliana7.github.io/zbory/`, keeps working for now with a «Ми переїхали» banner. A browser keeps each address's data apart, so fundraisers don't follow by themselves: save a copy on the old address, then «Відновити з копії» on the new one. An app installed on the home screen has to be added again from the new address.
- The site now sends its Content-Security-Policy and hardening headers (no framing by other sites, no MIME sniffing, no referrer) as real HTTP headers.
- Optional Cloudflare Web Analytics: page visits only, no cookies, nothing about jars, amounts or donors.
- The footer shows the version, linked to its release notes.
- Feedback now goes to a short form (Tally) instead of GitHub issues: no account needed, a screenshot is required for bug reports, and the app version is filled in automatically.
- Every pull request gets a preview address of its own and is checked automatically (lint, tests, time-zone tests, build); every deploy runs the checks first.

### What Zbory does in 1.0

- **Add jars** with a Monobank personal token (all your jars at once, main and friendly), a statement file (CSV or Excel), by hand, or by link. Every jar Monobank doesn't label is asked about: main or friendly.
- **Analytics:** totals, what's left to the goal, pace, best days, day by day for any period, a weekday × hour map, repeat and most generous donors, refunds inferred from the balance, and one «Оновити» for the main jar and every friend's jar.
- **Friendly jars:** your helpers' jars by their normal link (only jars that feed your fundraiser), with targets, status, history, a friends page and leaderboard cards, all attribution only. Your own friendly jars for other people's fundraisers get analytics of their own.
- **Raffles:** who is eligible for donor, friendly-jar and biggest-donation prizes. The app never draws a winner.
- **Cards:** templates for progress, «На що збираємо», activity, people, friends, raffles and reports, in three sizes, with your own photo, palettes, fonts, per-element sizing, series, themes, PNG or ZIP export and sharing.
- **Archive:** closed fundraisers by year, read-only, with their story, downloads and summary cards; «Мій рік» analytics and card; old statements straight into the archive.
- **On the device only:** no accounts and no backend beyond one stateless jar-link lookup. Backup and restore of everything in one file. CSV cells written by strangers are made formula-safe.
- **Help in the app:** a four-step quick start on first open, the full guide by chapters, and backup and feedback one tap away.
- Installable PWA that works offline, light and dark theme, Ukrainian interface.

[1.0.0]: https://github.com/Yuliana7/zbory/releases/tag/v1.0.0
