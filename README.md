# trywp.now

Try WordPress in your browser: a full-screen, live WordPress site with nothing to sign up for or install.
A proof of concept powered by [WordPress Playground](https://wordpress.github.io/wordpress-playground/),
and a sibling of the (private) wordpress.org download-page redesign demo, where this experience started.

**[Try it at trywp.now →](https://trywp.now)**

[![A WordPress site running the Mētis theme's Business starter site, with the trywp.now control bar along the bottom.](.github/screenshots/metis.jpg)](https://trywp.now/?site=metis-business)

| | |
| --- | --- |
| ![The welcome dialog: "Howdy! Your playground is ready".](.github/screenshots/welcome.jpg) | ![The Ipsum blog with the control bar.](.github/screenshots/site.jpg) |
| The welcome names the WordPress version and the site that's running. | The control bar floats over the site and can be dragged to six spots. |

![The site picker: seven sites to try, each with a picture.](.github/screenshots/sites.jpg)

The site picker: the Ipsum blog, or one of the six starter sites of the Mētis theme.

A WordPress block, built with `@wordpress/scripts`. trywp.now is a static site that hosts the
block outside WordPress; for wordpress.org it comes with a theme of its own (see [The theme](#the-theme)).

```sh
npm install
npm run dev          # trywp.now at http://localhost:3000, rebuilt on changes
npm run build        # the static site, in out/
npm run start        # serves a finished build
npm run build:theme  # the theme for wordpress.org, in build/wporg-try/
npm run setup:wp     # once: fetches wordpress.org's parent theme and mu-plugins
npm run wp           # the theme in a local WordPress, at http://127.0.0.1:9400/
npm run lint
```

## What visitors get

- **A real WordPress site** running in their browser, logged in as "Administrator" (with a Wapuu for a
  profile picture), with a demo theme and content.
- **A welcome dialog** naming the WordPress version and the site they're running, with that release's
  artwork and a shortcut to the other sites.
- **A choice of sites**: the Ipsum blog, or one of the six starter sites of the Mētis theme, picked from
  a gallery in the control bar.
- **A floating control bar**: Get WordPress, Homepage, Dashboard, Edit Site, Try another site, Reset
  (which asks first), and hide. It can be dragged to any of six spots along the top and bottom edges (or moved
  with Shift and the arrow keys), and remembers its spot.
  On phones it's a round WordPress button that opens a menu of the same options, and drags the same way.
- **Previews that work**: pages WordPress opens in a new tab, like the editor's Preview, open on
  trywp.now and show the visitor's live site.

Playground needs service workers, which the browsers inside iOS apps (X, LinkedIn, Instagram) don't have.
Rather than a loader that never finishes, those visitors get a card asking them to open the page in
Safari, as playground.wordpress.net does, with a button that does it (or opens the share sheet in X) and
one that copies the link.

## Choosing versions

Like playground.wordpress.net, the page takes the versions to run from its URL:

- `?wp=` a WordPress release (`6.8`), `latest`, `beta`, or `nightly`. Defaults to the 7.2 beta
  until 7.2 is released, since Ipsum needs it.
- `?php=` a PHP version from 7.4 to 8.5 (`8.2`). Defaults to 8.3.
- `?site=` the site to start in: `ipsum` (the default) or `metis-business`, `metis-news`,
  `metis-magazine`, `metis-portfolio`, `metis-writer`, `metis-personal`. The site switcher sets it too.

For example, https://trywp.now/?wp=7.0&php=8.2. Releases older than the demo theme supports (Ipsum
needs 7.2) get plain WordPress instead: that version's default theme and sample content. Values in
the wrong format fall back to the defaults; a release number Playground can't run (`?wp=9.9`) shows an
error with a button to use the latest version instead. Reset keeps the same versions.

## How it's put together

The app lives in `src/components/try/`; the block in `src/block/` starts it (see [The block](#the-block)).

| File | What it does |
| --- | --- |
| `TryWordPress.tsx` | The page: boot state, the loader, dialogs, and the controls. |
| `PlaygroundFrame.tsx` | Boots Playground into a full-screen iframe; remounting it boots a fresh site. |
| `blueprint.ts` | The blueprints a visitor can land in (see below). |
| `controls/FloatingDock.tsx` | The control bar and its collapse animation; destinations are in `destinations.ts`. |
| `controls/PhoneDock.tsx` | The phone version of the controls: a button that opens a menu. |
| `controls/useDockPosition.ts` | Dragging the bar between its six spots, and remembering the spot. |
| `TryModal.tsx` | The dialog shell, used by `WelcomeModal.tsx`, `ResetModal.tsx` and `SitesModal.tsx`. |
| `release-art.ts` | Which artwork the welcome shows for each WordPress release (see below). |
| `preview-tabs.ts` | Keeps WordPress's new tabs on trywp.now (see below). |
| `browser-support.ts` | Spots browsers that can't run Playground, like the ones inside iOS apps; `UnsupportedNotice.tsx` is what they get instead. |
| `config.ts` | Where the hosting page keeps things: the demo's files, the preview page, the demo itself. |
| `try.css` | All of the above's styles. |

### The block

`src/block/` is the block, `wporg/try-wordpress`, laid out like the blocks in
[wporg-main-2022](https://github.com/WordPress/wporg-main-2022): `block.json`, `index.php` (registers it
and renders its element), `index.js` (a placeholder for the editor) and `view.tsx` (starts the app in
that element). It takes one attribute, `view`: `try` for the demo, or `preview` for the page that shows
previews, which is a page below the demo's with the slug `preview`.

The render callback tells the app where things are through the element's data attributes: the folder
holding `public/`'s files (the `wporg_try_wordpress_assets_url` filter), the preview page, and the demo's
page. The app downloads the themes and demo content itself, so if they're served from another host, that
host has to allow cross-origin requests.

What the app says is translatable: its text goes through `__()` from `@wordpress/i18n` in the `wporg`
text domain, wordpress.org's own, so on WordPress it's translated with the rest of the site (trywp.now
has no translations, and shows the English). A heading's italic word is an `<em>` inside the string
(`emphasize.tsx`), so a translation can put the emphasis where it belongs. Not translated: Playground's
own captions while a site starts, and the demo sites' content.

The same source builds two ways: `npm run build` bundles React into the block's script and writes the two
pages that stand in for the WordPress ones (`scripts/site.mjs`), with `public/` copied beside them; and
`npm run build:theme` builds it for WordPress, which provides React (WordPress ships React 18, so that's
what this repository uses too).

### The theme

`theme/` is a theme for a site of its own at wordpress.org/try/, in the way
[wporg-gutenberg](https://github.com/WordPress/wporg-gutenberg) is the theme for wordpress.org/gutenberg/.
It's a child of wordpress.org's [wporg-parent-2021](https://github.com/WordPress/wporg-parent-2021), which
gives it the site's fonts, colors and global styles, and it has two templates that hold nothing but the
block: `front-page.html` runs the demo, and `page-preview.html` shows its previews, on a page with the slug
`preview` (the one page the site needs). It turns off the admin bar, which would sit over the demo's own.

`npm run build:theme` puts the whole theme in `build/wporg-try/` (`scripts/theme.mjs`): `theme/`, the
block's PHP and its built script and styles, and the demo's files from `public/` in `assets/`, where the
block looks for them unless the `wporg_try_wordpress_assets_url` filter says otherwise. Those files add about 11 MB; where they should
live on wordpress.org is still open.

wordpress.org deploys a theme from its repository's `build` branch: the finished theme and nothing
else. `.github/workflows/build.yml` keeps that branch in step with `main`, as one commit that each build
replaces. It deploys nothing itself; a sync script on wordpress.org's side would copy the branch.

`npm run wp` runs that build in a local WordPress on the real parent theme and wordpress.org's
mu-plugins, fetched once into `env/wporg/` by `npm run setup:wp`, with the preview page from
`env/blueprint.json`. Open it at `127.0.0.1`, not `localhost`: the demo's files are only reachable from
the address WordPress itself uses.

Inside a wordpress.org page the block sits in `.wp-site-blocks`, where the parent theme styles what
trywp.now's bare page doesn't (it spaces out headings, for one), so check changes to `try.css` here too.

### Blueprints

What the visitor lands in is one of the blueprints in `blueprint.ts` (`tryBlueprints`; the first is the
default), and `SitesModal.tsx` is the gallery that switches between them. Each adds its own steps between
shared setup (removing WordPress's default content, naming the account) and cleanup (emptying the trash,
installing the new-tab plugin), and declares the oldest WordPress release it supports (`requiresWp`).
Today there are seven:

- The [Ipsum](https://github.com/WordPress/ipsum) theme and its demo content.
- The six starter sites of the [Mētis](https://github.com/WordPress/metis) theme, built two ways:
  - **News, Magazine, Writer and Personal** are copies of the theme's own demo sites
    (`https://metis-<site>.mystagingwebsite.com/`), imported from each site's export: its pages, posts,
    menu and writers, and the templates, template parts and styles customized in its Site Editor
    (`metisSite` in `blueprint.ts`). The demo sites' contact and newsletter forms are Jetpack's, which
    these copies don't run, so each form is redrawn with core blocks: it looks like the form, and
    does nothing.
  - **Business and Portfolio** have no demo site yet, so they're put together from the theme (`metis`
    in `blueprint.ts`). They share one set of posts; each sets its starter site's design as the Front
    Page template, and has its own pages and menu (`pages` in its definition), so it reads as one
    site rather than a tour of the theme's designs. A page is a stack of the theme's section
    patterns, the page that lists the posts, or a link to a category. The theme's headers and
    footers that list placeholder links are customized to show the site's menu instead. The theme's
    other templates (pages, posts, archives) share one header, footer and yellow fade whatever the
    starter, so each site customizes them to use its starter's header and footer, and sets the fade
    to its `color` with Additional CSS.

A theme's files are served from `public/demo/<theme>/`: the theme zip, `content.xml`, the pictures the
gallery shows, and a `SOURCE` file recording the commit they came from. Refresh them with
`scripts/build-demo-content.sh [theme] [git-ref]` (defaults: `ipsum`, `trunk`). To add a site, add its
theme to that script, run it, and add its definition to `tryBlueprints`.

Mētis doesn't publish demo content yet, so `scripts/build-metis-content.py` rebuilds it from the
theme's [public demo site](https://metisdemo.mystagingwebsite.com/): its posts (converted back to
blocks), their images, categories, tags and comments. It leaves out that site's showcase pages, which
can't be converted. Swap it for the theme's own export once there is one.

The four imported sites each have their own content, in `public/demo/metis/<site>/content.xml`. To
refresh one, export the demo site (Tools → Export → All content) and run
`python3 scripts/build-metis-site.py <site> <export.xml>`, which drops trashed posts, blanks the
authors' email addresses, removes Jetpack's sharing buttons, and redraws each Jetpack form with core
blocks. Exports
leave settings out, so the site's name, tagline and logo are in its definition in `blueprint.ts`. The
images stay on the demo sites, and are fetched from there when a visitor's site is built.

### Release artwork

The welcome shows the hero artwork from the running release's page on wordpress.org, read from
`release-art.ts`. Each entry covers a major release and its minor updates (7.1 covers 7.1.x), so a site
on 7.1.2 gets the 7.1 art. Versions without an entry get the welcome without artwork.

To add a release, save its hero image at full size as `public/release-art/<major>.jpg` and add an entry
with its dimensions.

### New tabs and previews

Playground serves the site from its sandbox origin, `wpsandbox.wordpress.net/scope:…/`, through a
service worker. Browsers partition service workers by the site embedding them, so a top-level tab on
that URL gets a different service worker that knows nothing about the visitor's site, and can't show it.
A must-use plugin the blueprint installs (`preview-tabs.ts`) opens those tabs on trywp.now's `/preview/`
page instead, which embeds the URL and so reaches the WordPress still running in the visitor's original
tab. That covers tabs WordPress opens (`window.open()`, links with a `target`) and links the visitor
opens in a new tab with a middle-click or Cmd/Ctrl/Shift-click. The browser's own "Open link in new tab"
menu item can't be rerouted.

`/preview` only embeds URLs on the hosts listed in `PLAYGROUND_SITE_HOSTS`. If Playground changes where
it serves sites from, previews show "This preview isn't available" until the new host is added there.

Without a preview to show, `/preview` sends the visitor to the demo instead (`TryPreview.tsx`): when
someone lands on it directly, when its link isn't to a Playground site, and when WordPress opens the tab
but its preview hasn't arrived after 15 seconds.

### Look and feel

The UI uses wordpress.org's design tokens, block styles, fonts (EB Garamond, Inter), and Dashicons. On wordpress.org
the theme provides them. For trywp.now, that
CSS and the fonts and assets it references are vendored into `public/wporg/`, and the site's pages
(`scripts/site.mjs`) load it in the order listed in `src/wporg-styles.json`. Refresh them from the live site
with `python3 scripts/vendor-wporg.py`. The dialogs follow the latest release page's typography.

## Deployment

Live at **https://trywp.now**, hosted on [Spacefast](https://spacefast.com) as the public space
`trywp-now` (also reachable at https://trywp-now.view.fast/). The space is linked in
`.spacefast/space.json`. DNS for trywp.now is managed at Porkbun: A records for the apex and `www` point
at Spacefast, and `www` redirects to the apex.

- Pushes to `main` deploy automatically through the Spacefast GitHub App. Pull requests and other
  branches get preview versions, which are private to the space's members.
- Manual deploy: `npm run build && sf publish out`

## License

GPL-2.0-or-later (see `LICENSE`). WordPress, the Ipsum and Mētis themes, and the vendored wordpress.org CSS
are GPL. The Mētis demo sites, posts and pictures come from the theme's public demo sites.
The release artwork in `public/release-art/` comes from wordpress.org's release pages. The Administrator's picture,
`public/avatar/wapuu.png`, is the original [Wapuu](https://github.com/jawordpressorg/wapuu) by Kazuko Kaneuchi
(GPL-2.0-or-later), cropped.
