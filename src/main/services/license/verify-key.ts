// Placeholder Ed25519 public key for offline license verification. This is a DEVELOPMENT key — real
// production licenses are issued against the release key, swapped in before shipping. Trial/read-only
// mode does not depend on it (status() falls back to trial state when no license is stored); it only
// gates whether a pasted license file verifies.
export const VERIFY_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAEugsG7bdW2EzxTaCWcJBqojqsV9SvBdh4dvLWVlEXZc=
-----END PUBLIC KEY-----
`
