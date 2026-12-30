## REMOVED Requirements

### Requirement: Distinguish work and edition dates

**Reason**: The product decision in #150 retires BUK-145-AC02, which required displaying an unverified year.
**Migration**: Retain BUK-145-AC01 below and replace the old Dune example with BUK-150-AC01 through BUK-150-AC04.

## ADDED Requirements

### Requirement: Distinguish work dates from verified edition dates

The book page SHALL show an eligible work date as "First published" near
the title and an eligible selected edition date as "Published" in Book
details. The page SHALL omit an unresolved date without borrowing the other date.
For ISBNs 9780441172719 and 9780553293357, Bukie SHALL use only a reviewed
edition publication date at its supported precision in details, structured
data, catalog results and publication filters. An on-sale date alone SHALL
NOT qualify as publication evidence.

#### Scenario: BUK-145-AC01 Show a known work date

- **GIVEN** Moby-Dick has a confirmed first publication in 1851 and no selected edition date
- **WHEN** a reader opens Moby-Dick
- **THEN** the header shows "First published 1851" without a "Published" entry in Book details

#### Scenario: BUK-150-AC01 Omit the disputed Dune edition year

- **GIVEN** Dune paperback 9780441172719 lacks a confirmed edition date
- **WHEN** a reader opens its book page
- **THEN** Book details omits the inherited year 1965

#### Scenario: BUK-150-AC02 Omit the disputed Foundation edition year

- **GIVEN** Foundation paperback 9780553293357 lacks a confirmed edition date
- **WHEN** a reader opens its book page
- **THEN** Book details omits the inherited year 1951

#### Scenario: BUK-150-AC03 Show the precision of the reviewed edition date

- **GIVEN** either paperback has a reviewed publication date
- **WHEN** a reader views the selected edition
- **THEN** "Published" shows the reviewed date at its supported precision

#### Scenario: BUK-150-AC04 Exclude unresolved dates from publication periods

- **GIVEN** either paperback has an unresolved edition date
- **WHEN** a reader filters by that edition's publication period
- **THEN** the disputed year cannot qualify the book for the period
