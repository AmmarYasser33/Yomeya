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
| Update feed | The app never finds an update. You ship new versions by hand (below). |
| Code signing | Windows SmartScreen warns on install. See *Installing*, below. |

## Building the installer

```
npm run dist
```

This flips the native binary to the Electron ABI, builds, and runs electron-builder. It produces
`dist/yomeya-1.0.0-setup.exe`. Afterwards run `npm run rebuild:node` so the repo is back on the Node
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

## Licensing a tester who wants to keep the app

1. The tester opens the activation screen and taps **«ابعت الكود على واتساب»**. The message they send
   you already contains their full 64-character device fingerprint on the «الرقم الكامل» line. (If
   they are already past the trial, the same code is in Settings → الترخيص → «انسخ رقم الجهاز».)
2. Mint the licence against that fingerprint:

   ```
   npm run license:sign -- --key "C:\Users\<you>\.yomeya\signing\yomeya-license-private.pem" \
     --fingerprint <the 64-character fingerprint> --expires never
   ```

   It prints one line of JSON. Save it as `licence.json` and send it back.
3. The tester opens the activation screen (or Settings → الترخيص), taps **«استورد ملف»**, picks the
   file, and taps **«فعّل»**. Selling resumes immediately.

A licence is bound to one device. If a tester changes machines they use **«نقل الترخيص لجهاز جديد»**
to release it, then send you the new device's fingerprint.

Use `--expires <unix-ms>` instead of `never` for a time-limited licence. Note the app has no UI for a
licence expiry date: an expired licence reads as an ended trial, so prefer `never` for real customers.

## Backups a tester should know about

The app takes a copy **at every close**, plus whenever they press «خد نسخة دلوقتي»:

- On the machine: `%APPDATA%\Yomeya\backups\local` (last 60 kept)
- On a USB stick, if one is plugged in: `Yomeya Backups` on the stick (last 30 kept)

Tell testers to leave a dedicated stick in the machine. Restoring is Settings → النسخ الاحتياطي →
«اختار نسخة للاسترجاع», which previews the copy before a red confirm.

## Shipping a new version to testers

There is no update feed, so send them a new `yomeya-1.0.0-setup.exe` (bump the version in
`package.json` first) and have them run it over the existing install. Their data lives in
`%APPDATA%\Yomeya` and is untouched by reinstalling. Have them take a backup first anyway.
