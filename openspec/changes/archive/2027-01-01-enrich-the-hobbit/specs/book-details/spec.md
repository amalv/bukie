## ADDED Requirements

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
