# Anna Pifko Coaching website

A small website with three pages (About me, Book a session, Feedback), in English and Russian.
Everything is in `index.html`. The photos are in `images/`.

## Changing settings

Open `index.html` and find `SETTINGS` near the bottom:

- `email` is the address shown on the site.
- `sheetUrl` is the Google Apps Script web address. When it's filled in, the forms save
  straight into your Google Sheet (see `forms-setup.md`).
- `calendly` is a booking link. When it's filled in, a "pick a time yourself" button appears.
- `reviews` lists the feedback shown on the Feedback page. Only add feedback the person
  agreed to share, for example `{text: "…", who: "M.", lang: "en"}`.

GitHub Pages publishes the site automatically from the `main` branch.
