# Retired: standalone Home Inventory (Nov 2026)

Replaced by **Life → Inventory** and **Life → Cellar** in Life OS.

| Standalone feature | Where it lives now |
|---|---|
| Items, places, bookcases, shelf-photo capture, sort by author/title/subject | Life OS Inventory (built in) |
| Colour-spectrum shelf fitting (rainbow, neutrals light→dark at the end) | Inventory › Shelves › 🌈 Arrange by colour (`lifeos/src/invextra.jsx`) |
| Valuables insurance report | Inventory › Report & import (HTML with photos, CSV) |
| Wine origin map | Cellar › Origins (`lifeos/src/cellarmap.jsx`) |
| Drinks list | Cellar (66-bottle inventory) |
| Room planner, AI shelf designer, bookcase catalogue search, similar books | Not ported (low value once shelves are set up) |

**Moving data:** in this app, Report → *Copy everything as JSON*, then paste into Life OS Inventory › Report & import.
Books keep their bookcase/shelf and spine colour (`hex` → `color`); valuables keep their room.
