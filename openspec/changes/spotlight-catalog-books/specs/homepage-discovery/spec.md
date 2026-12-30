## Purpose

Help readers discover a book immediately and continue browsing the catalog with a keyboard or pointer.

## ADDED Requirements

### Requirement: Discover books from the first screen

The default homepage SHALL present search and a selectable featured book without scrolling at the supported reference sizes. It SHALL use catalog identities and a cover or typographic fallback. Readers SHALL control selection without automatic rotation. Advanced filters SHALL remain reachable and preserve shareable results.

#### Scenario: BUK-153-AC01 See a book and search immediately

- **GIVEN** the homepage at 390 × 844 or 1280 × 720
- **WHEN** the catalog loads
- **THEN** search and a selectable book with its cover or fallback, title and author are fully visible without scrolling

#### Scenario: BUK-153-AC02 Open the displayed book

- **GIVEN** a featured selection
- **WHEN** a reader opens the displayed book
- **THEN** its own detail page appears

#### Scenario: BUK-153-AC03 Apply an advanced filter

- **GIVEN** the homepage
- **WHEN** a reader opens Filters and applies a category
- **THEN** the matching catalog opens at its shareable URL

#### Scenario: BUK-153-AC04 Explore with the keyboard

- **GIVEN** the featured selection
- **WHEN** a reader uses the keyboard to explore another pick
- **THEN** the visible book changes with its title, author and matching link together
