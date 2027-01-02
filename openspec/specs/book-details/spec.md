# book-details Specification

## Purpose

Help readers distinguish the original publication of a work from the publication of a specific edition.

## Requirements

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

### Requirement: Follow The Hobbit from spotlight to a verified print edition

Bukie SHALL keep the work identity and show only copy approved under the current editorial policy and supported facts. Work dates SHALL be separate from edition dates. A representative jacket SHALL NOT imply an exact ISBN match. Unresolved data SHALL be omitted and unrelated records SHALL remain unchanged.

#### Scenario: BUK-156-AC01 Follow the spotlight to Tolkien’s work

- **GIVEN** The Hobbit is featured on the homepage
- **WHEN** a reader opens the featured book
- **THEN** the correct work by J. R. R. Tolkien is displayed

#### Scenario: BUK-156-AC02 Read the reviewed introduction

- **GIVEN** The Hobbit has an approved description
- **WHEN** a reader opens its book page
- **THEN** an original, spoiler-free description of 80–140 words appears in About the book

#### Scenario: BUK-156-AC03 Recognize the original year

- **GIVEN** the original publication year is verified
- **WHEN** a reader views the book heading
- **THEN** First published identifies 1937 independently of the selected edition

#### Scenario: BUK-156-AC04 Identify the English paperback

- **GIVEN** a preferred print edition has been verified
- **WHEN** a reader views Book details
- **THEN** its ISBN, publisher, language, format, publication date and page count appear where confirmed

#### Scenario: BUK-156-AC05 See the complete jacket

- **GIVEN** an eligible cover has been approved
- **WHEN** a reader views The Hobbit
- **THEN** the displayed artwork correctly represents the book without distortion

#### Scenario: BUK-156-AC06 Omit unresolved facts

- **GIVEN** a bibliographic fact remains unresolved
- **WHEN** a reader opens the book page
- **THEN** the disputed information is omitted without leaving an empty field or section

#### Scenario: BUK-156-AC07 Preserve other works

- **GIVEN** other catalogue books have not been selected for enrichment
- **WHEN** a reader opens another book
- **THEN** its existing information remains unchanged

### Requirement: Read trustworthy introductions and find the selected edition

Bukie SHALL automatically accept original introductions with verified support and no unresolved warnings. Warnings SHALL require review. Failed checks SHALL block publication. Edition links and bibliographic facts SHALL match the selected edition.

#### Scenario: BUK-158-AC01 Read a full introduction

- **GIVEN** an original introduction for Dune or The Hobbit passes the editorial checks
- **WHEN** a reader opens the book
- **THEN** the reader sees 80–140 spoiler-free words without waiting for routine editorial sign-off

#### Scenario: BUK-158-AC02 Keep uncertainty out of the page

- **GIVEN** an introduction has an unresolved warning or fails a required check
- **WHEN** a reader opens the book
- **THEN** the reader sees only previously eligible content until the concern is resolved

#### Scenario: BUK-158-AC03 Separate the novel and paperback

- **GIVEN** a reader opens Dune with its matching Ace paperback
- **WHEN** they compare the heading and Book details
- **THEN** 1965 identifies the novel and the paperback shows its own format, publisher, language, length and ISBN

#### Scenario: BUK-158-AC04 Start reading on a phone

- **GIVEN** a reader views Dune on a narrow phone
- **WHEN** the page loads
- **THEN** the title, author and beginning of the introduction are visible without horizontal scrolling

#### Scenario: BUK-158-AC05 Follow the matching edition

- **GIVEN** a supported paperback has a verified publisher destination
- **WHEN** the reader follows its publisher link
- **THEN** the link identifies the same ISBN as Book details

### Requirement: Retain verified pilot books across catalog reads

Bukie SHALL retain approved introductions and verified edition evidence for Dune and The Hobbit. Publication filters, ordering and book details SHALL use the same eligible edition date. The update SHALL preserve other works and prior evidence.

#### Scenario: BUK-161-AC01 Recognize the two dates

- **GIVEN** Dune’s Ace paperback is verified
- **WHEN** a reader opens Dune
- **THEN** 1965 identifies the novel and 1990-09-01 identifies ISBN 9780441172719

#### Scenario: BUK-161-AC02 Find the paperback by date

- **GIVEN** the reviewed Dune paperback is available
- **WHEN** a reader filters for 1950–1999 and sorts by publication
- **THEN** Dune appears once with its 1990 edition date

#### Scenario: BUK-161-AC03 Keep a complete copy

- **GIVEN** both pilot records have been saved
- **WHEN** a reader opens The Hobbit again
- **THEN** the original introduction and the Del Rey paperback details remain available together

#### Scenario: BUK-161-AC04 Respect withdrawn evidence

- **GIVEN** the publication evidence for Dune’s paperback is withdrawn
- **WHEN** a reader checks the book and its publication period
- **THEN** the unsupported edition date disappears from both while the original work year remains

#### Scenario: BUK-161-AC05 Protect unrelated books

- **GIVEN** Foundation still lacks a verified paperback date
- **WHEN** a reader opens Foundation after the pilot update
- **THEN** its existing details remain free of a borrowed publication date
