# Patinhas

Patinhas connects people looking to adopt an animal with shelters and independent rescuers.

This repository contains the web application. It is designed for mobile browsers and uses React, Vite, and Supabase.

## Run locally

You need Node.js and npm.

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to values from your own Supabase project.
4. Start the development server: `npm run dev`

The application uses only the public Supabase URL and anonymous key in the browser. Do not put service-role keys or other secrets in `.env` values prefixed with `VITE_`.

Useful checks:

- `npm run lint`
- `npm run build`

## Privacy

Use your own Supabase project and review its configuration, access policies, and privacy notice before handling personal data. The example environment file contains placeholders only.

The contact email currently shown in the application is a temporary placeholder. It will be updated after the project domain is acquired.

## License and brand

The source code is available under the PolyForm Noncommercial License 1.0.0. See [LICENSE](./LICENSE). This license is provisional pending legal review.

The Patinhas name, logo, and other brand assets are not covered by the software license. See [NOTICE](./NOTICE).
