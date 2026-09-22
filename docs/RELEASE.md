# Releasing Yomeya

Operator runbook for the person cutting a build and handing it to shop owners. Everything here runs
from a checkout on your own machine; none of it ships with the app.

## What v1.0 is

A **tester release**: the full product, licensed by the built-in 30-day trial. Every fresh install
gets 30 days of unrestricted use. On day 31 the app goes **read-only** — the books, the ledgers and
all six reports stay open, but selling and every other money write stop until a licence is imported.

Deliberately **not** in this build:

| Not included | Consequence for the tester |
| --- | --- |
| Google Drive backup | Copies are local + USB only. The cloud row is not shown at all. |
| Update feed | None is published, so the app never polls and never offers an update. Settings reads «البرنامج محدّث», which is the calm state, not an error. You ship new versions by hand (below). |
| Code signing | Windows SmartScreen warns on install. See *Installing*, below. |

## Building the installer

```
npm run dist
```

This flips the native binary to the Electron ABI, builds, and runs electron-builder. It produces
`dist/yomeya-<version>-setup.exe`, for example `dist/yomeya-1.0.1-setup.exe`. Afterwards run `npm run rebuild:node` so the repo is back on the Node
ABI and the test suite runs.

Before shipping, confirm the gate is green:

```
npm run rebuild:node
npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.web.json --noEmit
npx vitest run
npx oxlint --config .oxlintrc.json src/renderer
```

## Installing (what the tester sees)

The installer is unsigned, so Windows shows **"Windows protected your PC"**. Tell the tester:
click **More info**, then **Run anyway**. There is no way around this without a code-signing
certificate.

On first launch they get the setup wizard (shop name, opening drawer, a first item, printer), then
the sale screen. The settings screen shows how many trial days remain.

## The signing key

The private key that mints licences lives at:

```
C:\Users\<you>\.yomeya\signing\yomeya-license-private.pem
```

Its public half is compiled into `src/main/services/license/verify-key.ts` and therefore into every
installer you have already shipped. **Back this file up now** — a password manager and an offline
copy. If it is lost, no installed copy can ever be licensed again; the only remedy is a new key, a
new installer, and a reinstall on every machine. Never commit it, and never send it to anyone.

The file sits in your user profile with ordinary permissions; the tooling keeps it out of the repo
but does not lock it down. To restrict it to your account:

In **Command Prompt**:

```
icacls "%USERPROFILE%\.yomeya\signing\yomeya-license-private.pem" /inheritance:r /grant:r "%USERNAME%:(R)"
```

Never run `npm run license:keygen` again unless you intend to invalidate every licence already
issued — it mints a *different* pair, and licences signed with the old key stop verifying.

## Licensing a tester who wants to keep the app

1. The tester opens **الإعدادات ← البرنامج ← الترخيص** and taps **«ابعت الكود على واتساب»**. That
   opens a WhatsApp chat to the support line (`201069262663`) with the request already written,
   including the full 64-character fingerprint, which is what you need — *not* the short dashed code
   shown on screen, which is only a display form of it. If WhatsApp will not open on that PC,
   **«انسخ رقم الجهاز»** copies the same fingerprint to paste by hand. This panel is the reliable
   route: the full-screen activation gate only appears if the machine's clock was turned back.
2. Mint the licence against that fingerprint. Call the script directly:

   ```
   node scripts/license/sign.mjs --key "C:\Users\<you>\.yomeya\signing\yomeya-license-private.pem" --fingerprint <the 64-character fingerprint> --expires never
   ```

   (One line — deliberately not wrapped, so it pastes into PowerShell, Command Prompt or Git Bash
   unchanged.)

   It prints one line of JSON. Two ways to capture it go wrong, and both end with the tester being
   told «ملف الرخصة تالف» and no way to work out why:

   - **`npm run license:sign ... > licence.json`** — npm prefixes its own banner, so the file is no
     longer JSON. Always call `node` directly, as above.
   - **`> licence.json` in PowerShell** — PowerShell writes UTF-16, and the app reads the file as
     UTF-8. In PowerShell use `| Out-File -Encoding ascii licence.json` instead. A plain `>` is fine
     in Command Prompt and Git Bash.

   Safest of all: select the printed line and paste it straight into the WhatsApp reply. The tester
   can paste it into the licence field without a file at all.
3. The tester returns to **الإعدادات ← البرنامج ← الترخيص** and taps **«فعّل البرنامج»**, which
   opens the licence field, **«استورد ملف»** and **«فعّل»**. They pick the file (or paste the line),
   tap **«فعّل»**, and selling resumes immediately. Once activated, the same button reads
   **«استورد رخصة جديدة»**, for a replacement licence.

A licence is bound to one device: it carries that machine's fingerprint, and the app refuses it
anywhere else with «الرخصة مربوطة بجهاز تاني». If a tester changes machines, they send you the new
device's fingerprint and you mint a second licence. There is no deactivation in this release: the old
machine keeps working until you stop honouring it.

Use `--expires <unix-ms>` instead of `never` for a time-limited licence. Note the app has no UI for a
licence expiry date: an expired licence reads as an ended trial, so prefer `never` for real customers.

## Backups a tester should know about

The app takes a copy **at every close**, plus whenever they press «خد نسخة دلوقتي»:

- On the machine: `%APPDATA%\yomeya\backups\local` (last 60 kept)
- On a USB stick, if one is plugged in: `Yomeya Backups` on the stick (last 30 kept)

Tell testers to leave a dedicated stick in the machine. When a close's copy stays on the machine
because no stick was in, or the stick refused it, the close screen says so in an amber line under
the backup pill, and «خد نسخة دلوقتي» says so in its message. Settings → النسخ الاحتياطي shows when
a stick last took a copy. The top-bar pill judges the copy on the machine only, so a shop that never
uses a stick is not nagged on every screen. Restoring is Settings → النسخ الاحتياطي →
«اختار نسخة للاسترجاع», which previews the copy before a red confirm.

## Shipping a new version to testers

There is no update feed, so you send the installer yourself. Bump `version` in `package.json`, run
`npm run dist` again, and send the file it produces — the name carries the version, so 1.0.1 builds
as `yomeya-1.0.1-setup.exe`. Testers run it over the existing install.

Their data lives in `%APPDATA%\yomeya` and reinstalling does not touch it: the installer's `nsis`
block in `electron-builder.yml` leaves `deleteAppDataOnUninstall` unset, so it stays false. Check it
is still unset before every build — set to true, an upgrade would wipe every tester's books. Have
them take a backup first anyway — «خد نسخة دلوقتي» in settings, or just close the day.

Before sending a new version to anyone, install it once yourself over the previous version on a
machine that holds real sales and closes. Confirm the books, `backups\local` and the trial days left
all survive, and that the app boots straight to the sale screen. An upgrade over a populated install
is the one path no automated test covers.
