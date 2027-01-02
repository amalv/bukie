## ADDED Requirements

### Requirement: Complete the three remaining spotlight books

Bukie SHALL show supported original introductions and verified paperback facts for the three remaining picks while preserving earlier work dates, representative jacket scope and existing corrections.

#### Scenario: BUK-164-AC01 Open each spotlight book

- **GIVEN** the five homepage picks are available
- **WHEN** a reader follows any of the three remaining picks
- **THEN** the right book opens with its author, existing cover and an original 80–140 word spoiler-free introduction

#### Scenario: BUK-164-AC02 Distinguish Melville’s novel from its paperback

- **GIVEN** Moby-Dick has a verified Penguin Classics paperback
- **WHEN** a reader checks the dates
- **THEN** 1851 identifies the novel and 2002-12-31 identifies the 720-page paperback with ISBN 9780142437247

#### Scenario: BUK-164-AC03 Place the mystery in its series

- **GIVEN** Faithful Place is the third Dublin Murder Squad novel
- **WHEN** a reader opens the book
- **THEN** the introduction provides that context and the 2010 novel is distinct from the 416-page Penguin Books paperback dated 2011-06-28 with ISBN 9780143119494

#### Scenario: BUK-164-AC04 Identify the adult memoir

- **GIVEN** Born a Crime has several versions
- **WHEN** a reader checks the selected paperback
- **THEN** the 2016 memoir links to the 336-page One World edition dated 2019-02-12 with ISBN 9780399588198

#### Scenario: BUK-164-AC05 Follow the matching edition

- **GIVEN** the three reviewed paperbacks are available
- **WHEN** a reader follows their details
- **THEN** each shows its English language, paperback format and matching publisher link without labelling the work cover as an exact edition jacket

#### Scenario: BUK-164-AC06 Protect existing evidence

- **GIVEN** a paperback’s evidence becomes unavailable
- **WHEN** a reader returns to the book and its publication period
- **THEN** the unsupported date disappears while the reviewed work year and independent introduction remain available
