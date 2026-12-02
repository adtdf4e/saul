# Saul

Hobby projects moved out of pcs-software (Dec 2, 2026).

- `apps/table/` Saul's BJ (multi-player blackjack page; talks to the doorway at pcserv.pcsne.com)
- `apps/saul/` Saul's Card Room

app.pcsne.com loads these as `/apps/table/` and `/apps/saul/`: the Deploy workflow in pcs-software copies this repo into `site/apps` at build time.
The doorway code that hosts the table (`door/table.js`) stays in pcs-software.
