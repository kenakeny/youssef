# Disabled modules

`contact` (form -> SQLite) was switched off on 2026-11-24: the site now shows contact details instead.
To bring it back: move `modules/contact` to `app/modules/contact` and `tests/test_contact.py` to `tests/`.
Stored messages are still in `backend/data/contact.db`.
