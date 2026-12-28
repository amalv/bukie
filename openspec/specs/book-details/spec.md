# book-details Specification

## Purpose

Help readers distinguish the original publication of a work from the publication of a specific edition.

## Requirements

### Requirement: Distinguish work and edition dates

The book page SHALL show an eligible work date as "First published" near
the title and an eligible selected edition date as "Published" in Book
details. The page SHALL omit an unresolved date without borrowing the other date.

#### Scenario: BUK-145-AC01 Show a known work date

- **GIVEN** Moby-Dick has a confirmed first publication in 1851 and no selected edition date
- **WHEN** a reader opens Moby-Dick
- **THEN** the header shows "First published 1851" without a "Published" entry in Book details

#### Scenario: BUK-145-AC02 Show a known edition date

- **GIVEN** Dune has a selected edition dated 1965 and an unresolved first publication in the catalog
- **WHEN** a reader opens Dune
- **THEN** Book details shows "Published" with 1965 without a "First published" label
