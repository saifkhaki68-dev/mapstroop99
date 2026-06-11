# MAPS Troop 99 Muslim Scouts Website

A self-contained static website for Troop 99, a Muslim Boy Scouts troop at MAPS Redmond.

## Open the Site

Open `index.html` in a browser.

Local site link:

```text
http://maps-troop99.localhost:8000/index.html?v=13
```

Optional admin-style link:

```text
http://maps-troop99.localhost:8000/index.html?v=13&admin=1
```

## Editable Content

The page lets you edit:

- Scoutmaster, SPL, and ASPL position titles and names
- Patrol names
- Patrol Leader names
- Additional patrols

Changes are saved in the browser with `localStorage`, so they persist on the same device and browser. The public and admin-style links use the same saved data, and edits sync between open tabs in the same browser automatically.
