# Fizz Rizz concept redesign

A responsive seven-page static redesign based on the supplied original website snapshots and the asset archive. Extract this folder, then open `index.html` locally or serve it from any static host. Internal links are relative. Online ordering and gift card purchases link to the live Fizz Rizz site.

## Pages

- `index.html` — home
- `menu.html` — featured drinks and link to current ordering menu
- `events.html` — weekly events and a private event inquiry that opens the visitor's email app
- `about.html` — business story
- `visit.html` — location and directions
- `gift-cards.html` — gift cards
- `contact.html` — contact options

## Original images and logo

All photos and logo artwork in this redesign came from the requester-supplied `Fizz Rizz Website.zip` and `Fizz Rizz LLC_files.zip`. The short home-page video came from the requester-supplied screen recording. The logo is the original `web-logo_1732597461.png`, cropped to its visible artwork and resized without changing its colors or design. Venue images come from the archive's event photos and home-page video thumbnail. No generated or externally sourced imagery is included. Local fonts are embedded to allow offline preview.

The drink and food sections now use the original product photos from the supplied archive. The supplied screenshots were used to match photos to drink names. Current drinks, prices, hours, event schedules and availability should be confirmed before publication. The event form composes an email in the visitor's email app; it does not submit to a server.

## Performance and accessibility

The menu's featured image is scoped to its own grid cell, and drink thumbnails retain their intended size. Images declare dimensions to reserve layout space. Font files are locally hosted in WOFF format and preloaded; key hero images are preloaded. The home video loads only when a visitor selects **Play venue video**, preserving the still image during initial load and respecting visitors who prefer reduced motion.

Local Lighthouse 13.6 mobile audits on a static HTTP server (Chromium 158, 390 px viewport) produced these scores:

| Page | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| Home | 98 | 100 | 100 | 100 |
| Menu | 100 | 100 | 100 | 100 |
| Events | 97 | 100 | 100 | 100 |
| About | 99 | 100 | 100 | 100 |
| Visit | 100 | 100 | 100 | 100 |
| Gift cards | 100 | 100 | 100 | 100 |
| Contact | 100 | 100 | 100 | 100 |

Lighthouse results vary with network, device, and hosting configuration. Set appropriate cache and compression headers on the production host and audit the deployed URL before treating these numbers as production scores.
