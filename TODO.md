# TODO — Next.js Migration (Brain Media)

Source of truth for open questions. Nothing here is implemented by guessing.

## Decisions (approved 2026-11-14)
- [x] Target: existing app in `site/src/app/(frontend)` (Payload stays in the same app).
- [x] Payload CMS is wired from day one (no hard-coded data in the final state).
- [x] Preloader is kept as-is (design decision), revisit only if LCP regresses.
- [x] Contact form posts to an API route that sends email.
- [x] Full i18n now (`ar` default + `en`), including Payload `locale`.
- [x] Art-directed sections use CSS Modules; everything else uses Tailwind v4.

## Known gaps in the prototype (must be solved during migration)
- [ ] Mobile burger has no handler in the prototype. Rebuilt as a real disclosure (`aria-expanded`, Escape, focus return).
- [ ] Contact form has no submit endpoint or validation. Needs `POST /api/contact` + server validation + rate limit + email provider.
- [ ] Language switcher was decorative (`EN` button). Now real routing under `/{locale}`; needs `hreflang` + `alternates` metadata.
- [ ] Accordion and menu had no ARIA (`aria-expanded` count was 0). Add roles/aria for all disclosures.
- [ ] Preloader timing was tied to `load`; keep the visuals, verify it does not delay LCP.
- [ ] Hero word ↔ project mapping was hard-coded `data-w="0..4"`. Must be derived from CMS order.
- [ ] Images had no `width`/`height`. All must go through `next/image` with fixed aspect to keep CLS at 0.
- [ ] `prefers-reduced-motion` was partially handled in CSS only. All hooks must honor it.
- [ ] No git history existed. Baseline commit `chore: baseline before Next.js migration` created.

## Data / CMS
- [x] Payload localization already configured: `ar` (rtl, default) + `en`, fallback on.
- [ ] `projects` and `media` tables exist but are empty. Until the CMS is seeded, `getHomeProjects()` falls back to `src/content/projects.ts`.
- [ ] `payload-types.ts` is not generated yet. Run `npm run payload generate:types` and replace the local `ProjectDoc` interface.
- [ ] Projects collection lacks: `code` (e.g. `LD·01`), second brand name field, `frames` for the hero, SEO fields.
- [ ] `public/media/` is git-ignored (Payload uploads). Add a storage adapter (S3/R2) before deploy.
- [ ] Seed script for projects/media (once the assets are approved) + `revalidateTag('projects')` on save.

## Internationalization
- [ ] Locale negotiation currently uses `Accept-Language` only. Add a `NEXT_LOCALE` cookie set by the switcher.
- [ ] Dictionary is imported statically (server-only). Move to per-locale JSON imports if the dictionary grows.
- [ ] English hero copy is a direct translation; needs a copywriting pass (word lengths differ).
- [ ] Arabic display font has no Latin fallback tuning for the `en` headline (currently Space Grotesk).

## Motion
- [ ] Consolidate all rAF loops into a single scheduler hook (`useRafLoop`).
- [ ] Hero belt + beat machine + C-1 word flip not yet ported (next phase).
- [ ] Process board SVG masks not yet ported (needs asset parity check).
- [ ] Marquee and giant parallax are still CSS/markup only.

## Phase log
- 2026-11-14 — Phase 0: git baseline, TODO.md, Next 16 docs reviewed.
- 2026-11-14 — Phase 1 (setup): i18n routing (`/[lang]` + `proxy.ts`), dictionaries, next/font (6 families), design tokens, UI primitives (`Button`, `SectionLabel`, `Reveal`), Payload data layer (`getHomeProjects` with `'use cache'` + seed fallback), header (with accessible mobile menu + locale switch), footer, static hero. `npm run build` green; `/ar` + `/en` prerendered.

## Ops
- [x] Tailwind v4 runs through PostCSS (`postcss.config.mjs`). The previous Turbopack `*.css` rule forced every file to global CSS and silently disabled CSS Modules — removed.
- [ ] Install `sharp` (Payload warns on image resizing; needed before media uploads are used).
- [ ] `npm run build` parity check after each phase.
- [ ] Lighthouse budget: LCP < 2.5s, CLS 0, hero client JS ≤ 35 KB gz.
- [ ] Error monitoring / analytics decision.
