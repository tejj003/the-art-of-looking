# The Art of Looking

A static, exploratory art-history gallery. Its first collection brings together 349 open-access works from The Cleveland Museum of Art and one from The Metropolitan Museum of Art. Images and collection data are stored locally; the published site makes no runtime museum or AI API calls.

See the [changelog](CHANGELOG.md) for the project's history.

The landing page renders a sphere of artwork thumbnails with perspective and depth. Drag or use the mouse wheel to rotate it, and select an image to open its story. On a keyboard, focus the sphere, rotate it with the arrow keys, and press Enter to open the central artwork. The rotation can be paused and starts paused when reduced motion is enabled.

Selected works open in an exhibition view with a scrollable story and links to the museum record. Use the zoom buttons to enlarge the image, then drag to pan; Reset restores the full view. Focus the artwork viewer to use plus and minus to zoom, arrow keys to pan, and zero to reset. Zoom enlarges the locally stored image, so available detail depends on its resolution. The selected image expands into the view; this transition is disabled when reduced motion is enabled. Use Back to gallery or Escape to return.

## Ways to explore

- Open **Explore** in the header to find mood journeys, guided looking, grid view, today's artwork, and recently viewed works.
- **Surprise me** chooses a work, avoiding the 20 most recently viewed works when possible. **Today's artwork** is the same for everyone and changes at midnight UTC; use its artwork link to share it.
- **Explore by mood** gathers a small, handpicked selection on the sphere with a smooth rearrangement and separated previews. Very wide or tall works use a cropped preview; open a work to see its full image. Select **Show all artworks** to return to the full collection. Grid view can be searched by artwork title or artist; returning from an artwork preserves the results.
- Save works in **My gallery** and revisit the last 20 in **Recently viewed**. These are stored only in the current browser on the current device; clearing browser data removes them. Browser storage must be available.
- Fifteen works have guided-looking prompts with optional hints and image zoom. Find these in Explore, where each painting is paired with its observation question. The explanations are based on museum records. Related works identify connections using available artist, curated mood, origin, medium, date, and collection information; they are not AI-generated recommendations.
- The artwork view includes previous and next controls, a fullscreen option where supported, and the original museum sources and credits.

## Run locally

```sh
node scripts/serve.mjs
```

Open `http://127.0.0.1:8001`. Serve over HTTP rather than opening the HTML file directly so the browser can load the local collection data.

## Publish

Upload this folder to a separate GitHub repository with `main` as its default branch. Under Settings → Pages, select **GitHub Actions** as the build and deployment source. The included workflow publishes on pushes to `main` and after each scheduled update. All paths are relative, so it works under a GitHub Pages project subpath.

## Artwork sources and rights

- The site uses [Allo](https://github.com/joshpuckett/allo) by Josh Puckett, distributed under the [SIL Open Font License 1.1](assets/fonts/OFL.txt).
- The search icon is from [Phosphor Icons](https://phosphoricons.com/), distributed under the [MIT License](assets/icons/LICENSE.txt).
- The Met's [Open Access program](https://www.metmuseum.org/hubs/open-access) releases eligible public-domain artwork images and basic collection data under CC0.
- The Cleveland Museum of Art's [Open Access program](https://www.clevelandart.org/open-access) releases eligible images and its open-access dataset under CC0. Its museum-authored descriptions and "Did you know" entries are attributed to the museum.
- Each entry includes a link to its museum record and credit information. Museum metadata and locations can change, so the museum record is the authoritative current source. Image reuse is limited to records identified as open access at collection time; users should check applicable third-party rights.
- Records without a sourced story link to the original museum record rather than inventing one.

The collection is a curated selection from two museums, not a ranking of the world's best artworks. Inclusion in a collection does not guarantee that a work is currently on view.

## Refreshing the collection

On the first day of each month at 06:17 UTC, the GitHub Actions workflow adds 10 previously unseen, CC0 Cleveland Museum of Art paintings with museum-sourced stories. It saves the images and thumbnails locally, commits the expanded collection, and deploys the site. Existing artworks and their links remain available. GitHub schedules can be delayed or disabled after repository inactivity, and branch protection or disabled Actions permissions can prevent automatic commits.

The update runs at most once per UTC month, including manual workflow runs. To run it locally, use Node.js 20.9 or later:

```sh
npm ci
npm run update:art
```

The updater fails without changing the collection if it cannot find 10 eligible works or process their images. Its museum API calls happen only during updates, never in the published site. This automatic selection is not an editorial review; inspect museum records and rights if you need additional curation.

The older `node scripts/collect.mjs` script rebuilds the original seed collection rather than adding monthly works; do not use it to update an existing collection.
