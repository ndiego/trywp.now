# Try WordPress

A WordPress block (`src/block/`, built with `@wordpress/scripts`) whose app is in `src/components/try/`.
It builds two ways from the same source: a static site for trywp.now (`npm run build`, in `out/`) and
a theme for wordpress.org (`theme/`, built by `npm run build:theme` into `build/wporg-try/`). See README.md.

- There is no server and no framework: don't add Next.js back, or anything that needs one.
- WordPress provides React 18 to the block, so keep `react` and `react-dom` on 18 and avoid React 19 APIs.
- Nothing may assume the site's root: files in `public/` are addressed with `asset()`, and the preview
  and demo pages with `getTryConfig()` (`src/components/try/config.ts`).
- Text a visitor reads or hears goes through `__()` from `@wordpress/i18n`, in the `wporg` text domain.
- After a change, run `npm run lint`, then check both `npm run dev` and `npm run wp` in a browser:
  `npm run wp` runs on wordpress.org's real parent theme, which styles things trywp.now's page doesn't.
