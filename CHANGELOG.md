# Changelog

Notable changes to The Art of Looking are recorded here. This initial entry
summarizes the work completed so far rather than assigning a separate time to
each refinement.

## 2026-12-27

### Discovery and looking closer

- Grouped the homepage discovery options under an Explore menu in the header.
- Placed Surprise me at the upper left and kept rotation controls at the lower right.
- Centered the artwork hover title in a dedicated space beneath the globe.
- Added a thumbnail-to-artwork transition and subtle hover feedback for related
  works, with reduced-motion and keyboard support.
- Highlighted Keep looking and Surprise me again in the gallery's green accent.
- Removed underlines from the artwork navigation buttons.
- Centered the collection and recent searches, refined their text spacing, and
  added a rounded search bar, button, and icon.
- Matched the collection and About dialog scrollbars to the slim, transparent
  artwork-panel scrollbar.
- Added Surprise me, a shared daily artwork, six curated mood journeys, and a
  searchable grid view.
- Added device-local saved artworks and recently viewed works, with no account.
- Added museum-sourced guided-looking prompts and zoom reveals for 15 artworks.
- Added related artworks, previous and next controls, a fullscreen option, and
  more readable museum descriptions.
- Prioritized front-facing thumbnail loads, refined the hover label, and made
  the sphere and touch targets larger on mobile.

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

## 2026-12-30

### Discovery and mobile refinements

- Separated mood previews and cropped unusually wide or tall previews while
  retaining the complete image in the artwork view.
- Preserved search and guided-looking collections when returning from a work.
- Moved guided questions and actions ahead of the image on mobile, placed the
  loading counter with collection metadata, and made recommendation reasons specific.
- Refined mood journeys with descriptive choices and a smooth sphere
  rearrangement when moods change.
- Added a Guided Looking entry with searchable prompt-led artwork tiles and a
  more prominent observation prompt in the artwork viewer.
- Kept mobile navigation and artwork controls within reach, with swipeable
  related works and more compact mood choices.
