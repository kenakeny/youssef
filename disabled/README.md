# Disabled modules

`contact` (form -> SQLite) was switched off on 2026-11-24: the site now shows contact details instead.
To bring it back: adapt `disabled/modules/contact` into `src/contact/` (and wire its router in `src/__init__.py`) and move `disabled/tests/test_contact.py` to `tests/`.
Stored messages are still in `data/contact.db`.
