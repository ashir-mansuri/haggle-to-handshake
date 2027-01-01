# Negotiation Simulator

Five short negotiations, seen from above the table. You ask questions, make offers and sign. Then you turn the table around and read what the other person wrote down while you talked.

**Play it:** https://ashir-mansuri.github.io/haggle-to-handshake/

Free, with no accounts, cookies or tracking. Your results are saved in the browser.

![A negotiation table seen from above, with an offer sheet, notes and two pens](preview.png)

## The five meetings

| Meeting | Across the table | What they try |
| --- | --- | --- |
| Buy the jars | Nora Pruett, glassworks | “Another buyer wants them today” |
| Rent the flat | Mr Halas, landlord | An offer that ends tonight |
| Price the website | Bruno Castellan, bicycle shops | A loud flinch at your price |
| Answer the job offer | Odile Marchetti, furniture maker | “That’s policy” |
| Move the launch | Jonah Adeyemi, product manager | Take it or leave it |

Each person has three possible secrets, so a second visit is a different negotiation. A meeting lasts 40 minutes on the watch in the game. The people and companies are invented.

## What you practice

- Prepare: know your backup plan before you talk about price
- Probe: ask questions that uncover why something matters to them
- Package: trade things that cost you little and help them a lot
- Pin down: agree on the details, including the last small request at the door

In tests with simulated players, pushing on price alone never got more than 15% of the best possible deal. Asking, building trust and trading got 73 to 86%.

## Run it

There is nothing to install or build. The scripts are modules, so open the page through a web server:

```
npm start        # http://localhost:8000
npm test         # simulated players, then 90,000 random meetings
```

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | The page |
| `rounds.js` | The people, their secrets, the numbers and everything they say |
| `engine.js` | The rules: trust, limits, offers and the review at the end. No screen code |
| `art.js` | The five rooms and what lies on the tables |
| `game.js` | Camera, panel, pens and gestures |
| `test.js` | Checks that the rules hold and no way of playing breaks them |

## License

Code: MIT, see `LICENSE`. The typefaces are used under the SIL Open Font License, see `font-licenses.txt`.
