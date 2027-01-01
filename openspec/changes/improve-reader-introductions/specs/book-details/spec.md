## ADDED Requirements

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
