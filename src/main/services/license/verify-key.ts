// Release Ed25519 public key for offline license verification. Its private half is held by the owner
// outside this repository and is the only thing that can mint a license this build will accept — if
// it is lost, every installed copy is stuck on whatever license it already has.
//
// This key is baked into the binary, so it cannot be rotated without shipping a new installer.
// Trial/read-only mode does not depend on it (status() falls back to trial state when no license is
// stored); it only gates whether a pasted or imported license file verifies.
export const VERIFY_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAHl5kT1ZSEWQPfaZK4uQwJn7TgT55nb20SKC12iinjOM=
-----END PUBLIC KEY-----
`
