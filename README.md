# Збори · Zbory

**Turn a Monobank jar statement into a clear picture of your fundraiser — and into ready-to-post graphics for Instagram, Telegram and Stories.**

**[Open the app → zbory-app.pages.dev](https://zbory-app.pages.dev/)** · **[Посібник для волонтерів (українською) →](docs/USER_GUIDE.uk.md)**

> 🇺🇦 **Коротко:** веб-застосунок для волонтерів. Додайте свої банки через Monobank API (за персональним токеном — одразу і основні, і дружні), CSV-виписку або вручну — отримайте аналітику збору (хто і коли донатить, хто тримає збір) і готові шаблони для сторіс і дописів з вашим фоном, кольорами та текстами. Закриті збори лишаються в архіві за роками, з підсумками, виписками й картками «Мій рік». Усе працює у браузері, виписка нікуди не надсилається. Інтерфейс — українською.

<p align="center">
  <img src="docs/screenshots/20-export-with-photo.jpg" alt="A friends leaderboard card with your own photo, on a phone" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/14-background-editor.jpg" alt="Full-screen background editor with pinch-to-zoom and rotate" width="260">
</p>

## Why this exists

Running a fundraiser is two jobs. The first is raising the money; the second is *keeping people engaged* — posting updates, saying thank you, showing how far you've come and what's still missing. Volunteers usually do the second job by hand: copy numbers out of a bank statement, work out percentages, then fight a design tool on a phone at midnight.

Monobank jars give you a CSV statement (or an API) and not much else. Zbory takes that data and does the tedious parts:

- **See what's happening** — totals, pace, best day, who donates repeatedly and who carries the jar, when your audience is online, and how your helpers' own jars are doing.
- **Keep people in the race** — it tracks your helpers' jars and raffles: how many people qualify for a prize, which jars are in the running, and the biggest donation so far.
- **Show what the money buys** — say what you're collecting for (a pick-up, winter tyres, drones, an НРК, an evacuation vehicle, repairs, medical kit) and how many; the «На що збираємо» cards draw them as line art that fills with colour as money comes in. A friendly jar becomes one piece of a puzzle cut from the main fundraiser's item.
- **Make the graphic in a minute, on a phone** — pick a template, drop in your own photo, remove what you don't need, download a PNG sized for Stories or a post.

It is built for Ukrainian volunteers, mostly working from a phone, so the whole flow is touch-first and the UI is in Ukrainian.

## Screenshots

All screenshots use made-up demo data: the names, amounts and jars are invented.

**Your jars, and adding one**

| Active jars | «Додати банку» | The «Редагувати» menu |
| :---: | :---: | :---: |
| ![Main jars with goal progress, and your own friendly jars, on one screen](docs/screenshots/04-projects.jpg) | ![Monobank (all your jars), a statement file, by hand, or a friendly jar by link](docs/screenshots/01-start.jpg) | ![Menu: update from Monobank, add CSV, edit rows, goal, friends, raffles, close, rename, download, delete](docs/screenshots/05-edit-menu.jpg) |

**Analytics.** One **Оновити** brings in the main jar and every linked friendly jar together.

| Overview | Friendly jars | After a renew |
| :---: | :---: | :---: |
| ![Total raised with the renew button](docs/screenshots/06-analytics.jpg) | ![Friendly jars with targets](docs/screenshots/07-analytics-friends.jpg) | ![What the renew brought, and which jars it can't read](docs/screenshots/25-renew-report.jpg) |

| Raffles and the daily chart | Who holds the fundraiser up |
| :---: | :---: |
| <img src="docs/screenshots/32-analytics-raffles.jpg" alt="Raffles and the last 30 days" width="260"> | <img src="docs/screenshots/08-analytics-audience.jpg" alt="Audience card" width="260"> |

**Friendly jars, in detail**

| All jars | One jar over time | Adding by link |
| :---: | :---: | :---: |
| ![Totals, search, filters and every jar](docs/screenshots/26-friends-page.jpg) | ![Amount growing towards the target, with a daily breakdown](docs/screenshots/27-jar-chart.jpg) | ![Adding jars by their normal link](docs/screenshots/24-friends-editor.jpg) |

**Day by day, and raffles**

| Any period | One day and when people donate | Raffles |
| :---: | :---: | :---: |
| ![Period picker, totals and bars by day, week or month](docs/screenshots/29-daily.jpg) | ![One day's breakdown and the weekday × hour map](docs/screenshots/30-daily-day.jpg) | ![Prizes, conditions and who qualifies](docs/screenshots/28-raffles.jpg) |

**Templates, the editor, export**

| Gallery | Friendly jars templates | Raffle templates |
| :---: | :---: | :---: |
| ![Template gallery](docs/screenshots/09-gallery.jpg) | ![The friends group in the gallery](docs/screenshots/10-gallery-friends.jpg) | ![The raffles group in the gallery](docs/screenshots/31-gallery-raffles.jpg) |

| Editor | Text size per element | Friends picker |
| :---: | :---: | :---: |
| ![Editing the card](docs/screenshots/11-export.jpg) | ![Full-screen editor with a size slider for the selected element](docs/screenshots/35-element-editor.jpg) | ![Choose which friends are on the card](docs/screenshots/12-export-friends.jpg) |

| Themes | Background | Donation stats card |
| :---: | :---: | :---: |
| ![Saved themes](docs/screenshots/15-export-themes.jpg) | ![Colours and your own photo](docs/screenshots/13-export-background.jpg) | ![Median, most frequent and mean donation](docs/screenshots/33-card-donation-stats.jpg) |

The exported PNG (1080×1920 here):

<p align="center"><img src="docs/screenshots/card-friends-leaderboard.jpg" alt="Exported friends leaderboard card" width="260"></p>

**Closing a fundraiser, and the archive**

| Closing | The archive | A closed fundraiser |
| :---: | :---: | :---: |
| ![Closing date (the last donation by default) and whether the goal was reached](docs/screenshots/36-close-sheet.jpg) | ![Years, the year's total and month bars, closed jars](docs/screenshots/37-archive.jpg) | ![Final total, goal status, numbers](docs/screenshots/38-archive-project.jpg) |

| How it was raised | Closed jars from statements | «Мій рік» |
| :---: | :---: | :---: |
| ![Path to the goal, records, rhythm, donors](docs/screenshots/39-archive-story.jpg) | ![Old statements straight into the archive](docs/screenshots/40-archive-import.jpg) | ![The year's card](docs/screenshots/42-year-card.jpg) |

On desktop: [active jars](docs/screenshots/22-desktop-projects.jpg) · [analytics](docs/screenshots/23-desktop-analytics.jpg) · [editor](docs/screenshots/21-desktop-export.jpg) · [archive](docs/screenshots/43-desktop-archive.jpg).

How to do each of these, step by step, is in the [user guide](docs/USER_GUIDE.uk.md) (in Ukrainian), which the app also shows under **Посібник**.

## Features

### Analytics
- Parses the statement exported from a Monobank jar (**CSV, or Excel .xls / .xlsx**), **or fetches it straight from the Monobank API**, or lets you type donations in by hand. A file, typed-in donations or a link are followed by one question: is it a main jar or a friendly one?
- Total raised, donation count, typical (median) vs. average donation, most frequent amount, best day, time-of-day activity, campaign duration.
- **One Оновити** on the total reads the main jar's statement and every linked helper jar in parallel, then saves once, so the page can't drift out of sync. Jars entered by hand can't be read, so the report names them.
- A daily chart of donations and withdrawals for up to the last 30 days. **Детальніше** opens **День за днем**: any period compared with the one before, bars or a running total. A bar is a day (up to 31 days), a calendar week (up to about three months) or a calendar month, with an explicit **Дні · Тижні · Місяці** switch; tap a bar for that day's breakdown (amount, donors, hours, comments) or that week's or month's (totals, its days, its best day). Plus a weekday × hour map of when people donate, and a shortcut to a card for that period. The «На рахунку» / refunds figures appear only when there are withdrawals or refunds.
- Repeat donors and most generous donors; anonymous donations are counted but kept out of the lists.
- **«Ваші донатери»:** how much of the jar the regular donors and the top three carry, with a one-tap shortcut to a thank-you template.
- Goal: shown as progress on the templates.
- **Refund detection** — Monobank doesn't list refunds in the statement; the app infers them from balance vs. donations vs. withdrawals.

### Templates & editing
- **Templates** in groups: progress, what we're collecting for, activity, people, friendly jars, raffles and reports; closed fundraisers get **Підсумок** (how it was raised, the numbers, our donors) and a year gets **Мій рік**.
- **Three formats:** 1080×1080 post, 1080×1350 (4:5) post, 1080×1920 Story.
- **Every element is yours to change** — in the full-screen **Редагувати елементи** view, tap an element to resize its text (50–200%) or remove it, with one undo for both. Any label or text can be edited too.
- **Your own background** with a full-screen, gesture-isolated editor: drag, pinch-to-zoom, two-finger rotate, brightness and opacity. The page doesn't scroll or move the photo by accident while you edit. Large phone photos are scaled down to 3000 px on upload (about 1:1 at maximum zoom), which keeps exports and saved projects light.
- **Dark theme** for the app itself (a button in the header switches light and dark, and the device's setting is the starting point; the cards and exported pictures are not affected).
- 8 colour palettes, six fonts for the cards (Inter, Montserrat, Nunito, Playfair, Oswald, Caveat — all Cyrillic, self-hosted, SIL Open Font License, embedded in the PNG), overall and per-element text size, per-card date ranges. On a phone the preview shrinks as you scroll, down to a third of its size, so the controls have room.
- **Series:** build several cards at once; they share one background and style (a card can detach and keep its own).
- **Themes:** save the current look under a name and switch between looks across fundraisers. Applying a theme copies it, so editing or deleting a theme never changes a card you already made. A theme can also be updated with your latest tweaks («Оновити тему»).
- Export a single **PNG**, or the whole series as one **ZIP**. On iOS the file goes through the share sheet ("Save Image"). **Поділитися** sends a card straight to Instagram, Telegram or any other app, and **Копіювати посилання на банку** puts the jar's link on the clipboard (cards don't print it: it can't be tapped in a picture).

### Several fundraisers
- **Library** of fundraisers kept on your device. **Активні** shows your main jars (with progress to the goal) and your own friendly jars on one screen, with **Додати банку** on top; **Оновити все з Monobank** reads every linked main jar's statement in turn. **Аналітика →** on a saved fundraiser goes straight to the analytics with its goal, helpers, background and style intact; **Редагувати** opens a small menu (update from Monobank, add a CSV, edit rows, goal, friends, raffles, close and archive, rename, download CSV, delete), and each option opens a focused full screen for just that one thing. Whatever brings data in saves it automatically and opens the analytics. **Зберегти копію всіх зборів** writes every project to one JSON file (helper history included, the token never), and **Відновити з копії** brings it back on any device without overwriting anything newer.
- **Merge** several statement files into one fundraiser (long campaigns come in chunks).
- **Compare fundraisers:** open several at once, your own friendly jars included (by amount only when they have no donations), for a cross-campaign view and report templates ("Звіт за період", comparison chart).

### Raffles
Prizes live with the project (**Редагувати → Розіграші**, or on the analytics). The app only shows who is in the running; the draw happens elsewhere.

- **Donors:** an optional minimum. A named person counts once and their donations add up; each anonymous donation counts on its own and has to reach the minimum by itself.
- **Friendly jars:** an optional amount raised, with a list of the eligible jars.
- **Biggest donation:** the top amount and how many people match it, with no names on the card. A tie says the winner is picked at random.

Donor and biggest-donation raffles cover the whole fundraiser or any period, even one day. Each type has its own card.

### Monobank API import
Skip the CSV: paste your personal API token and the app lists **all your jars, main and friendly** (Monobank marks a friendly jar by an empty `sendId`; the label can be switched). Pick several at once: main jars come in with their statement for one period, friendly jars with their amount and goal. Then **Оновити** on the analytics fetches everything new in one go. Remembering the token on the device is opt-in. See [how the import works](#how-the-monobank-import-works).

### Your own friendly jars
A friendly jar you run for someone else's fundraiser never shows up in your statement. **Мої дружні банки** tracks them: from your Monobank (official, with your token — amount and goal, no donations) or by link. **Оновити** reads the token-tied jars in one official call and the rest through their links, falling back to the links when the token isn't there, and says so. A jar Monobank stops listing is marked closed. Add a link to a token-added jar to copy it, find the fundraiser it feeds and read it without the token; a token jar and a link-added jar with the same name and goal are offered to merge (your name wins). A link brings no history, so donations can be typed in by day, for an active jar or a closed one. Each jar has the main jars' controls and an analytics page of its own: the total, its growth and the fundraiser it helps, plus days and donors once donations are in.

### Archive
**Закрити збір і в архів** files a fundraiser under its closing date (the last donation by default) with everything it had — statement, friends, raffles, card style — read-only. Without a goal it asks whether the goal was reached.
- **By year:** the year's total, its jars, donations, your own friendly jars, and month bars of when the money came in; search and pages for long lists.
- **A closed fundraiser's page:** path to the goal (when each quarter was reached), records, rhythm, donation sizes, returning donors, money flow, comparison with your other closed jars; downloads (statement, friends, a full backup of it); summary cards; rename; back to active (to the main or the friendly jars; a jar filed as the wrong kind can be corrected here); delete.
- **Closed jars from statements:** drop in old statements (a friendly jar's from the bank's support too) and they become closed jars, with duplicates caught.
- **«Мій рік»:** the year's analytics (all its jars together) and a year card for socials.
- The backup (**Зберегти копію всіх зборів**) carries the archive too.

### Friendly jars (дружні збори)
Monobank lets helpers open their own jars that pay into yours. Those donations are already in your statement, just without saying who brought them. Add each helper and you get a leaderboard, a stats card, a page of their own and an optional "of which via friends" line on the progress card. It is **attribution only** and never changes your totals.

**Adding them.** Paste a helper's normal `send.monobank.ua/jar/…` link, one or several at once. The app reads the name, amount, goal and status, and accepts only jars that feed this project's main jar: every helper jar names its main jar, and the project knows its own from the API's `sendId`. A jar that feeds nothing, or feeds another fundraiser, is refused, by long id too. You can also type a helper in by hand, without a link.

Links are resolved by a small stateless worker (see `worker/`), because Monobank's lookup can't be called from a browser. Reading amounts uses one community-documented, unofficial public endpoint (`GET api.monobank.ua/bank/jar/{id}`, no token). If either is unavailable, a pasted long id or manual entry still works; the [guide](docs/USER_GUIDE.uk.md#якщо-посилання-не-спрацювало-довгий-id-банки) shows how to find it in the browser's developer tools.

**Targets.** A helper with a target gets a bar towards it (`raised / target`). Going past the target is fine: the bar fills up, the real percentage (e.g. `142%`) is shown and the helper gets a green ✓. Helpers without a target keep relative bars until any helper gets one.

**Status.** Every helper has an *Відкрита / Закрита* switch. A linked jar the API reports as closed switches by itself, and a closed helper is skipped by renews and stays editable by hand.

**The friends page.** The analytics shows a summary and the five most recently changed jars. **Детальніше** opens every jar with search, filters (open, reached, closed, stalled, no link), sorting, what's left to the target, growth and a forecast at the recent pace. Tap a jar for a chart of its amount growing towards the target and a breakdown of the recorded days. Monobank has no history, so the app keeps its own: one point a day, when the amount changes.

**Staying up to date.** **Оновлювати при відкритті** (on by default) renews stale data when the page opens, but only if it can do all of it in one request. An opt-in **daily reminder** adds a repeating calendar event, so you open the app regularly and the history stays accurate.

**On the cards.** The leaderboard and closed-jars templates have a *Показувати на картці* checklist. It only picks the rows: totals and "reached the target" always count every jar. **Завершені банки друзів** wraps up the closed jars and is offered once a closed helper has raised something. **Завантажити CSV** exports the helper list.

### Everything else
- **Help inside the app:** a «Вперше тут?» quick start on the first screen (four steps, dismissible), the full user guide by chapters with its screenshots, and backup and restore, all one tap away in the footer.
- Installable **PWA**, works offline after the first visit, with an update prompt. The installed app paints the status-bar area in the app's indigo on both iOS and Android.
- **Private by design:** no accounts, no cookies, no tracking of what you do in the app (at most, anonymous page-visit counts from Cloudflare Web Analytics; never amounts, names, jars or comments), and no backend apart from one stateless lookup (below) that stores nothing and never sees your statement or token. Your statement is parsed in the browser and stays there (localStorage for the last session, IndexedDB for saved fundraisers). The only outside calls are API import, renewing jars (by hand, or on opening the page if that's turned on), and resolving a pasted jar link through `worker/`.
- Self-hosted Inter font (Cyrillic included), so exported PNGs look the same on every device.

## How to use it

Add a jar (all your jars at once with a Monobank token, a statement file, by hand, or by link), read the analytics, pick templates, and download the pictures. Everything is saved on the device as you go; a finished fundraiser moves to **Архів**. The [user guide](docs/USER_GUIDE.uk.md) walks through every screen, and the app shows the same guide under **Посібник**.

## How the Monobank import works

The app reads your jars straight from Monobank's official personal API: main jars with their donations, friendly jars with their amount and goal (the API has no statement for those).

- **The token stays on your device.** It is never logged and is sent only to `api.monobank.ua`. By default it lives in memory only; remembering it in this browser is opt-in, and it can be removed at any time. It is never written to backups. Only the donations it returned, and the jar's id and name, are saved.
- **Times.** Every donation is stored with its exact moment (Unix time): the API gives it directly, and Monobank's CSV exports — always in Kyiv time, with no zone written in them — are read as Kyiv time. That is why rows from the API and from a CSV of the same jar line up and are never counted twice, wherever your device is. CSV files the app writes stay in Kyiv time, so they re-upload cleanly. Dates you pick mean days on your own clock.
- **Rate limits.** Monobank allows one request per minute per endpoint and 31 days per statement request, so a long range is fetched in parts with a visible countdown and can be stopped at any time. Renews fetch only from the newest saved donation onwards and skip what is already there.
- **Friendly jars.** Donations that came through helpers are in the statement like any other, but it doesn't say who brought them, so [helper jars are tracked separately](#friendly-jars-дружні-збори).

## Tech stack

| | |
| --- | --- |
| UI | React 18 + TypeScript |
| Build | Vite 6, `vite-plugin-pwa` (Workbox) |
| Styling | Tailwind CSS 3 |
| i18n | i18next / react-i18next (Ukrainian) |
| Charts | hand-rolled CSS/SVG charts |
| CSV | PapaParse |
| Excel (.xls, .xlsx) | SheetJS (loaded only when such a file is picked) |
| Image export | `html-to-image` (cards render at native 1080 px and are rasterised offscreen) |
| Monobank | plain `fetch` against the personal API (`src/utils/monobankApi.ts`), which answers browser preflights; a small Cloudflare Worker (`worker/`) only for turning a share link into a long id |
| Storage | IndexedDB (fundraisers, themes) behind a small key-value wrapper with in-memory fallback; localStorage for preferences and, by choice, the token |
| ZIP | a tiny store-only writer (`src/utils/zip.ts`) — PNGs are already compressed, so no dependency |

A few design decisions worth knowing about:

- **Cards are plain React components at 1080 px wide**, scaled down for preview with CSS `zoom` and captured at native size for export — what you see is what you download.
- **Elements** are declared per template (`TEMPLATE_REMOVABLE_ELEMENTS`) and marked with `data-element` in the markup, so every template gets the elements editor for free. Text sizes read a `--el-scale` CSS variable set on those elements.
- **Friendly jars are attribution only.** A helper is `{ name, raised, target?, jarId?, parentJar?, closed?, updatedAt?, syncedAt?, history? }` and is never added to any total: those donations are already in the main jar's statement.
- **Every data change takes one path** (`commitRows` in `AppContext`): save to the library, recompute, open the analytics.
- **The preview's collapse runs on the compositor**, driven by the scroll position (`useCollapsingPreview`), so scrolling causes no React work or layout.
- **Downloads go through one helper** (`src/utils/download.ts`): the share sheet on iOS, an in-document anchor with a delayed `revokeObjectURL` everywhere else.

### Project layout

```
src/
  pages/            Upload, Insights, Gallery, Export (the four steps)
    ExportPage/       editor: canvas, panels, background gestures, ZIP export
  components/
    templates/        the card templates + shared card shell
    insights/         charts, analytics panels, the friends and day-by-day pages
    upload/           new-project options, manual entry, Monobank import, saved-project list and
                      its Редагувати menu; screens/ holds the home page and the focused screens
  context/          app state (reducer) and session wiring
  utils/            parsing, aggregation, insights, storage, export, template config
  i18n/locales/uk/  all UI strings
tests/
  data/             synthetic statements (fake names) used by the tests
  render/           server-render + logic test suites
worker/             the Cloudflare Worker behind adding a jar by link
```

## Development

```bash
npm install
npm run dev          # http://localhost:5173/
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check, then production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run docs:screenshots` | Retake the docs screenshots in WebKit, with made-up data (run `npx playwright install webkit` once first) |
| `npm run lint` | ESLint, zero warnings allowed |
| `npm run test:render` | Run the test suites |
| `npm run test:tz` | Run the time-handling suites under several time zones |

### Tests

`npm run test:render` bundles each `tests/render/*Test.ts(x)` suite with esbuild and runs it in Node. They cover template markup (server-rendered), insight and balance maths, the campaign/theme stores, merging, friendly jars, the Monobank client (windowing, paging, rate limits, mapping, with a faked `fetch` and clock), raffles, the day-by-day maths, Ukrainian plural forms, the backup, and image resizing. Fixtures in `tests/data/` are **synthetic** statements — nothing in the repo is a real donor's data.

To try the app without your own statement, upload `tests/data/Zbir_long.csv`.

### Deployment

**Cloudflare Pages** builds and deploys the site from this repository (its Git integration): every push to `main` goes to `zbory-app.pages.dev`, and every pull request gets its own preview address, posted on the PR. The build command is `npm run build:pages`, which runs lint and the render tests before `npm run build`, so a failing test never reaches the site. The build writes `_headers`, so the site gets its Content-Security-Policy and hardening headers as real HTTP headers. The optional build variable `CF_BEACON_TOKEN` turns on Cloudflare Web Analytics (page visits only, no cookies); use it rather than the dashboard's automatic analytics toggle, whose script the CSP would block. Each preview is its own address, so it starts with no saved data; the jar lookup Worker accepts previews.

`.github/workflows/deploy.yml` still publishes the old address, `yuliana7.github.io/zbory/`, built with `ZBORY_BASE=/zbory/` and `ZBORY_MOVED_TO` set: there the app shows a «Ми переїхали» banner, because each address keeps its own data and people need to carry theirs over with a backup.

Releases are tagged `vX.Y.Z` with notes on GitHub; [CHANGELOG.md](CHANGELOG.md) lists what changed. The footer shows the version and links to its release.

## Roadmap

- **Custom template builder** — compose your own card from the available elements.
- **Friendly jars through an official API** — the personal API exposes nothing about them (`client-info` lists only your own jars, and statement items don't say which helper a donation came through), so the app relies on unofficial endpoints. Being unofficial, none of it is relied on: manual entry always works.

## Contributing

Issues and pull requests are welcome. Please run `npm run lint`, `npm run test:render` and `npm run build` before opening a PR. The repo is public, so tests and screenshots use made-up data only.

## License

[MIT](LICENSE) © 2026 Yuliana Romaniv. Free to use, copy, modify and distribute, with the license notice kept. The Inter font bundled with the app is licensed separately under the SIL Open Font License.
