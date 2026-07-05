// convex/auth.config.ts
// Tells Convex to accept Clerk-issued JWTs. The issuer domain is read from the
// Convex deployment env var CLERK_JWT_ISSUER_DOMAIN (set it in the Convex
// dashboard OR run `npx convex env set CLERK_JWT_ISSUER_DOMAIN <url>`).
// `applicationID` must match the audience ("aud") of your Clerk "convex" JWT
// template — Clerk's template ships with aud = "convex" by default.

export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
};
