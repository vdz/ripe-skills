# Skills hold whys, flat rules and shipped code

In Foreman builds 1 to 4 the builders went wrong where a skill asked them to judge, and right where they could copy. So every piece of a Ripe skill is now one of three things: a why (one sentence saying what breaks, and for whom), a flat rule (always or never, checkable by one search), or shipped code (real files a builder copies, changing only the names it says to change). A nuanced bit, whose right and wrong use look the same where it is written, is either removed or moved into shipped code. Where a choice really is the builder's, the skill says nothing. Changing a rule is the owner's act, through a ruling, never the builder's.

## Considered Options

- **Keep rules with their exceptions and explain each exception better.** Rejected because each exception is a place a builder must judge, and more explanation made the guides longer without removing the judgment.
- **Loosen the rules and trust a stronger builder.** Rejected because an unattended builder that fills a gap with its own judgment gives a different app each run, and the owner reviews the result only afterwards.
- **Keep code in the guides as fenced blocks.** Rejected because nothing compiles a fenced block, so two guides drift apart; shipped code is type-checked and tested in a proof app in this repo.

## Consequences

- Dropping an exception can change what a built app looks like. Each such change is put to the owner with its cost before it is written.
- Until shipped code covers a nuanced bit, a builder who must write one leaves a nuance mark and logs it. Audits and reviews look for new marks; each one is a request to improve the skills.
- Every pattern needs a proven example. A pattern with only a contract is not finished.
- The proof app is not shipped, and no skill refers to it or to any actual project: a skill must work anywhere.
- Uniformity of a built app is expected to follow from this. It is observed and reported, never gated on.

## Note of 2026-12-21

The templates of `ripe-init` are shipped code also. They were fenced blocks in five guides. They are now files in `ripe-init/files/` (the files of `src/`) and `ripe-init/files-root/` (the files of the project root), and the proof app type-checks, lints and tests them. A second check makes a project from only the shipped files and runs the type check, the lint, the tests and the nuance check on it.
