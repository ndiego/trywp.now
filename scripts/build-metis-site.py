#!/usr/bin/env python3
"""
Turns a WordPress export of one of the Mētis demo sites into the content its
blueprint imports: public/demo/metis/<site>/content.xml.

The demo sites (https://metis-<site>.mystagingwebsite.com/) are whole sites built with
the theme: pages, posts, menus, and the templates, template parts and styles customized
in the Site Editor. Export one from its Tools > Export screen ("All content") and
pass the file here. The export is kept as it is, apart from:

- trashed posts and pages, which are dropped;
- the authors' email addresses, which are blanked;
- Jetpack's sharing buttons, which are dropped: they need a site connected to
  WordPress.com, which the demo isn't, and would show in the editor as a missing block;
- the fixes in FIXES below, for layout slips in a demo site itself.

Its images stay on the demo site, which WordPress fetches them from during the import.

Usage: python3 scripts/build-metis-site.py <site> <export.xml>
       (site: personal, writer, news or magazine)
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Per site, (what the export has, what to import instead). Each must match the export,
# so a fix the demo site no longer needs fails loudly rather than lingering.
FIXES = {
    "news": [
        # The front page's masthead cuts 4rem off its bottom edge, to crop the giant
        # "News". On narrower screens the statement beside it is the taller column and
        # was cropped too; this keeps it clear of the cut.
        (
            '"padding":{"top":"var:preset|spacing|40","bottom":"var:preset|spacing|40"}}}} -->\n'
            '<div class="wp-block-columns" style="padding-top:var(--wp--preset--spacing--40);'
            'padding-bottom:var(--wp--preset--spacing--40)"><!-- wp:column -->\n'
            '<div class="wp-block-column"></div>',
            '"padding":{"top":"var:preset|spacing|40","bottom":"calc(4rem + var(--wp--preset--spacing--40))"}}}} -->\n'
            '<div class="wp-block-columns" style="padding-top:var(--wp--preset--spacing--40);'
            'padding-bottom:calc(4rem + var(--wp--preset--spacing--40))"><!-- wp:column -->\n'
            '<div class="wp-block-column"></div>',
        ),
    ],
}


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    site, source = sys.argv[1], sys.argv[2]
    with open(source, encoding="utf-8") as file:
        export = file.read()

    host = f"https://metis-{site}.mystagingwebsite.com"
    if f"<wp:base_site_url>{host}</wp:base_site_url>" not in export:
        sys.exit(f"{source} isn't an export of {host}")

    items = re.findall(r"\t*<item>.*?</item>\n?", export, re.S)
    trashed = [item for item in items if "<wp:status><![CDATA[trash]]></wp:status>" in item]
    for item in trashed:
        export = export.replace(item, "")
    export, sharing = re.subn(
        r"<!-- wp:jetpack/sharing-buttons\b.*?<!-- /wp:jetpack/sharing-buttons -->\s*", "", export, flags=re.S
    )
    export, emails = re.subn(
        r"<wp:author_email><!\[CDATA\[.*?\]\]></wp:author_email>",
        "<wp:author_email><![CDATA[]]></wp:author_email>",
        export,
    )
    for old, new in FIXES.get(site, []):
        if old not in export:
            sys.exit(f"A fix for {site} no longer matches its export: {old[:80]}…")
        export = export.replace(old, new)

    out = os.path.join(ROOT, "public", "demo", "metis", site, "content.xml")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as file:
        file.write(export)
    print(f"Wrote {len(items) - len(trashed)} items to {os.path.relpath(out, ROOT)} "
          f"({len(trashed)} trashed dropped, {emails} emails blanked, {sharing} sharing blocks dropped)")


if __name__ == "__main__":
    main()
