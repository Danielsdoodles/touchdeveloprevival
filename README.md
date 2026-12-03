# TouchDevelop Revival (Cloudflare Worker)

Deploy (run inside this folder):

    npm install
    npx wrangler login
    npx wrangler d1 create touchdeveloprevival      # copy the database_id into wrangler.toml
    npx wrangler d1 execute touchdeveloprevival --remote --file=schema.sql
    openssl rand -base64 32 | npx wrangler secret put TOKEN_SECRET
    npx wrangler deploy

Live at https://touchdeveloprevival.danielsdoodles.workers.dev

Local test: put `TOKEN_SECRET=anything` in `.dev.vars`, run
`npx wrangler d1 execute touchdeveloprevival --local --file=schema.sql`, then `npx wrangler dev`.

Backend implemented: sign-in/create account (/oauth/dialog), me, settings, publish/list/get/delete scripts,
script text, user profiles. All other old API routes return an empty list / {}.
