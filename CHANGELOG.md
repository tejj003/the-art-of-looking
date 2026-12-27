# Changelog

Notable changes to The Art of Looking are recorded here. This initial entry
summarizes the work completed so far rather than assigning a separate time to
each refinement.

## 2026-12-27

### Collection and homepage

- Created a static art-history gallery with 350 locally stored open-access
  artworks: 349 from The Cleveland Museum of Art and one from The Met.
- Replaced the initial editorial homepage with an interactive globe of artwork
  images, inspired by the supplied reference.
- Added rotation by dragging, scrolling, touch, and keyboard, along with artwork
  selection, pause and resume controls, and reduced-motion support.
- Removed the lower collection grid, search and filters, footer, and related
  navigation so the homepage focuses on the globe.
- Added the "Updated monthly" label and aligned the small corner text with the
  header's dividing line. Restyled the rotation control as a text button.

### Artwork experience

- Redesigned artwork details as a dark exhibition view with a large image, a
  scrollable reading panel, and a transition from the selected artwork.
- Expanded the reading area and refined its typography, spacing, and hierarchy.
- Added zoom controls from 100% to 400%, reset, drag and touch panning, and
  keyboard controls. Available detail depends on the source image resolution.
- Kept artwork deep links, a copy-link button, museum records, and image credits.
- Added a subtle divider after the location and a slim, translucent scrollbar,
  with native scrollbar styling in forced-colors mode.

### Typography and About

- Self-hosted the Allo variable font and its license, using one font family
  throughout the gallery.
- Simplified text sizes and metadata styling, removed italics, and refined
  wordmark and artwork-title spacing.
- Rewrote the About text in more approachable language and added Tejj's
  introduction and Instagram link.

### Monthly additions and publishing

- Added a monthly collector that appends 10 eligible Cleveland Museum of Art
  paintings while retaining existing works and links. Images, thumbnails, and
  records are stored locally; visitors do not need a live museum API.
- Ran the collector once, adding 10 works and bringing the local collection to
  360. Added tests for duplicate prevention, monthly idempotency, thumbnail
  generation, and failure handling.
- Prepared a GitHub Actions workflow for monthly updates and GitHub Pages
  deployment. The workflow requires GitHub Pages to be configured to use
  GitHub Actions.
- Discussed using a custom domain and `/arthistory` path; no domain or hosting
  changes have been made.
