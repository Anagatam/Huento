# 09 — Security, Privacy, Headers & Ops

Ship sites that stay safe, fast, and maintainable in production.

## Security Headers (Apply at Framework / Edge Config)
- `Strict-Transport-Security` (HTTPS enforcement)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY` (or CSP `frame-ancestors`)
- `Permissions-Policy` (disable unused camera, microphone, geolocation)
- **Content-Security-Policy (CSP)** tailored to the actual scripts, fonts, images, and API endpoints the app uses (start in `Report-Only` when integrating complex third-party embeds).

## Application & Form Safety
- Validate **all** form inputs, query params, and webhook payloads server-side (e.g., Zod / Valibot) — client validation is UX only.
- Verify **payment webhook signatures** strictly against raw request bodies and enforce idempotency.
- Protect public forms/auth endpoints with **rate limiting** + privacy-friendly bot verification (e.g., Cloudflare Turnstile or honeypot) — never weaken auth rules.
- Keep secrets in `.env.local` / host secret manager only; never prefix secrets with `NEXT_PUBLIC_` or `VITE_`. Add `.env*` (except `.env.example`) to `.gitignore`.
- Use parameterized ORM queries (Drizzle/Prisma) and escape dynamic HTML; avoid `dangerouslySetInnerHTML` except for verified static JSON-LD (`JSON.stringify` with `<` escaped as `\u003c`).

## Privacy, Legal & Ops Checklist
- Cookie-free analytics (Cloudflare Web Analytics / Umami / Plausible) avoids noisy cookie banners when legal in target regions.
- Include plain-language `/privacy`, `/terms`, and contact/support paths on public commercial sites (flag as drafts requiring owner/legal review).
- Configure automated **CI checks** (`typecheck`, `lint`, `build`, `audit-search`, Playwright smoke tests), preview deployments, error tracking (Sentry), and uptime alerts before go-live.
