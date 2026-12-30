# Design

## Context

The existing homepage stacks introductory copy, filters and category navigation before the first book. All 500 catalog records share one addition timestamp. Editorial selection is independent of the existing added-date ordering.

## Goals / Non-Goals

Show a real book at 390 × 844 and 1280 × 720. Keep existing filters, search, pagination, keyboard access, reduced motion and themes. No new ranking, account, data ingestion or production writes.

## Decisions

- A compact masthead pairs the wordmark with search, filters and theme. The homepage puts an illustrated feature above the category links and shelves. Results retain their filter context and omit editorial content.
- Select one work per category by stable ID. Read the small set as a batch through the catalog summary projection. Skip unavailable picks. Keep the rest of the homepage available if the read fails.
- Render the first pick on the server. Manual controls update a single linked book, with visible keyboard focus and a polite announcement. Use local decorative artwork and the current cover path. A typeset fallback carries no edition claims.
- Use warm paper and ink in light mode, slate in dark mode and a copper accent for interactive elements. The fallback pairs title and author with a genre motif. Cards request `?fallback=typeset` so missing media reveals that design. Other clients retain the existing placeholder redirect.
- Preserve direct links to categories, added-date browsing and work pages. Keep the explanation for each shelf available while reducing the space it consumes.

## Risks / Trade-offs

Missing media or an unavailable selection must leave useful text and navigation. Check the first screen, layout at narrow widths, filter state and keyboard behavior in real browsers.

## Shelf density and reader control

Use the shared page container and a grid with two to eight columns. Target three at 390px, five at 768px and eight at 1280px. At 320px retain two columns for legibility. Keep 24 books per page. The New Arrivals preview fetches at most eight, shows up to two rows on small screens and one row from tablet widths, and retains its full collection link.

Reuse the compact presentation for List with 66 × 99px jackets and room for long titles. Default to Grid for browsing and List for text searches. Keep presentation as local state of the current results. The view control changes rendering only, keeping focus, filters, order and pagination intact. A new query or reload uses the default. Do not mount duplicate lists or add a view parameter to shared URLs.
