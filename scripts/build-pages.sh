#!/usr/bin/env bash
# Static preview of the site for GitHub Pages → ./out
#   bash scripts/build-pages.sh            (uses PAGES_BASE_PATH, default /wedding-website)
# Static hosting has no server, so the preview leaves out the dashboard, the site password, the shared day plan, the editor (/studio) and the
# Sanity webhook, and RSVP runs in demo mode in the browser. The full site deploys to Vercel.
set -euo pipefail
cd "$(dirname "$0")/.."

export PAGES_BASE_PATH="${PAGES_BASE_PATH:-/wedding-website}"
SERVER_ONLY=(proxy.ts "app/(gate)" app/api app/studio app/dashboard app/plan app/media "app/(site)/guestbook/actions.ts" "app/(site)/rsvp/actions.ts" "app/(site)/photos/actions.ts" "app/(site)/icon.tsx" "app/(site)/opengraph-image.tsx" "app/(es)/es/icon.tsx" "app/(es)/es/opengraph-image.tsx" components/dashboard "app/(site)/[slug]/page.tsx" "app/(es)/es/[slug]/page.tsx")

if [ "${CI:-}" != "true" ]; then
  # Local run: put the server-only files back afterwards
  if ! git diff --quiet -- "${SERVER_ONLY[@]}"; then
    echo "Commit or stash your changes in: ${SERVER_ONLY[*]}" >&2
    exit 1
  fi
  trap 'git checkout -- "${SERVER_ONLY[@]}"; rm -f app/\(site\)/{icon,opengraph-image}.png app/\(es\)/es/{icon,opengraph-image}.png; rm -rf .next' EXIT
fi

rm -rf proxy.ts "app/(gate)" app/api app/studio app/dashboard app/plan app/media components/dashboard .next out
cp preview/rsvp-actions.demo.ts "app/(site)/rsvp/actions.ts"
cp preview/guestbook-actions.demo.ts "app/(site)/guestbook/actions.ts"
cp preview/photos-actions.demo.ts "app/(site)/photos/actions.ts"
# "instant" only exists with Cache Components, which a static export can't use
for page in "app/(site)/[slug]/page.tsx" "app/(es)/es/[slug]/page.tsx"; do
  sed -i.bak '/^export const instant/d' "$page" && rm -f "$page.bak"
done
# Generated images can't render on demand on a static host → use pre-made copies
# (refresh them from the full site: preview/icon.png, preview/opengraph-image.png)
for dir in "app/(site)" "app/(es)/es"; do
  rm -f "$dir/icon.tsx" "$dir/opengraph-image.tsx"
  cp preview/icon.png "$dir/icon.png"
  cp preview/opengraph-image.png "$dir/opengraph-image.png"
done

npx next build

# Static export writes icon/share images under one hashed name but links them under another → copy to the linked names
for dir in out out/es; do
  for kind in icon opengraph-image; do
    linked=$(grep -o "${kind}-[a-z0-9]*\.png" "$dir/index.html" | head -1 || true)
    built=$(ls "$dir" | grep -E "^${kind}-[a-z0-9]+\.png$" | head -1 || true)
    if [ -n "$linked" ] && [ -n "$built" ] && [ "$linked" != "$built" ]; then cp "$dir/$built" "$dir/$linked"; fi
  done
done

touch out/.nojekyll
echo "✓ Static preview in ./out (base path ${PAGES_BASE_PATH})"
