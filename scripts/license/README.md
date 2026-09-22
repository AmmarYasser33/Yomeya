# License tooling

Operator tools for minting and signing offline device licenses. These scripts never ship with the
packaged app; they run from a checkout on the operator's own machine.

## Release key swap

**Already done for the current release** — `src/main/services/license/verify-key.ts` holds the release
key, and its private half is at `C:\Users\<you>\.yomeya\signing\yomeya-license-private.pem`. A test
guards against the placeholder ever coming back. The steps below are for minting a *new* key pair,
which invalidates every licence already issued and needs a new installer on every machine:

1. `npm run license:keygen -- --out <secure-path-outside-repo>`
2. Move the printed private key file to a secure location **outside** the repository (a password
   manager, an encrypted volume, offline storage). It is written outside the repo tree by design —
   the tool refuses to write inside it.
3. Copy the public key PEM printed to stdout and paste it into `VERIFY_KEY_PEM` in
   `src/main/services/license/verify-key.ts`, replacing the placeholder.
4. Rebuild. From then on, licenses only verify against the swapped-in key.

## Per-customer provisioning

1. Get the customer's full 64-character device fingerprint. On **الإعدادات ← البرنامج ← الترخيص**,
   **«ابعت الكود على واتساب»** sends it to the support line in a prefilled message, and
   **«انسخ رقم الجهاز»** copies exactly that value to paste by hand. (The full-screen activation gate
   has the same buttons, but it only appears when the machine's clock was turned back, so the settings
   panel is the route to tell a customer about.) **Do not use the short dashed code shown on
   screen**; that is a display form of the fingerprint, not the fingerprint itself.
2. Run:
   ```
   npm run license:sign -- --key <private-key-path> --fingerprint <fingerprint> --expires never
   ```
   Use `--expires <unix-ms>` instead of `never` for a time-limited license, and `--license-id <id>`
   to set a specific identifier (defaults to a timestamp-based id).
3. Send the printed license string back to the customer. They open **الإعدادات ← البرنامج ← الترخيص**
   and tap **«فعّل البرنامج»**, which reveals the licence field, «استورد ملف» and «فعّل». They paste
   (or import the file) and tap «فعّل».

## Custody

The private key must never be committed. `keygen.mjs` refuses to write its output inside the
repository tree and refuses to overwrite an existing file unless `--force` is passed. If the private
key is lost, no further licenses can be minted against the matching public key — store it somewhere
durable and access-controlled.
