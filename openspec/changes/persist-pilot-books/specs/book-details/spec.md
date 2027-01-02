## ADDED Requirements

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
