# License tooling

Operator tools for minting and signing offline device licenses. These scripts never ship with the
packaged app; they run from a checkout on the operator's own machine.

## Release key swap

The verify key committed in `src/main/services/license/verify-key.ts` is a development placeholder.
Before shipping a release, swap in a real key pair:

1. `npm run license:keygen -- --out <secure-path-outside-repo>`
2. Move the printed private key file to a secure location **outside** the repository (a password
   manager, an encrypted volume, offline storage). It is written outside the repo tree by design —
   the tool refuses to write inside it.
3. Copy the public key PEM printed to stdout and paste it into `VERIFY_KEY_PEM` in
   `src/main/services/license/verify-key.ts`, replacing the placeholder.
4. Rebuild. From then on, licenses only verify against the swapped-in key.

## Per-customer provisioning

1. Get the customer's full 64-character device fingerprint (the app exposes it via the "copy device
   ID" action).
2. Run:
   ```
   npm run license:sign -- --key <private-key-path> --fingerprint <fingerprint> --expires never
   ```
   Use `--expires <unix-ms>` instead of `never` for a time-limited license, and `--license-id <id>`
   to set a specific identifier (defaults to a timestamp-based id).
3. Send the printed license string back to the customer to paste into the activation screen.

## Custody

The private key must never be committed. `keygen.mjs` refuses to write its output inside the
repository tree and refuses to overwrite an existing file unless `--force` is passed. If the private
key is lost, no further licenses can be minted against the matching public key — store it somewhere
durable and access-controlled.
