# MINE Raft Wars

Turn-based raft battles for 2 to 9 friends, in the browser. Pick a crew, lob things at the other rafts, spend your winnings between rounds, and be the last raft afloat. Works with touch on phones and tablets, and with mouse and keyboard on desktop.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run build
npm start        # http://localhost:3000, or set PORT
```

For development, `npm run dev` runs the server and Vite together with live reload at http://localhost:5173.

| Command | What it does |
|---|---|
| `npm test` | Room, turn, shop, reconnect and weapon tests |
| `npm run test:balance` | Plays thousands of shots and rounds through the real server simulation. Exits non-zero if any balance limit is missed. Add `-- --out report.md` to save the report |

## Play

1. Create a room and share the invite link. Everyone picks a crew.
2. The host chooses Free-for-All or Team Clash and how many round wins take the match.
3. On your turn, set the angle and power, pick a weapon and fire. You have 25 seconds.
4. Knock crew off either end of their raft and they're out, whatever health they had left.
5. Between rounds you get 20 seconds in the shop for raft upgrades and ammo.

| | Touch | Mouse and keyboard |
|---|---|---|
| Aim | Drag anywhere: up and down turns, sideways sets power. Slow drags are finer | Point, or use the arrow keys (Shift for bigger steps) |
| Fire | FIRE button | Click, or Space |
| Cancel | Drop on the bottom panel, or tap a second finger | |
| Weapons | Tap | 1 to 5 |

Refreshing or coming back from a locked phone puts you back in your seat. Opening the link in a new tab joins as another player.

## Deploy on Render

`render.yaml` has everything set up. In Render, choose **New > Blueprint**, pick this repository and apply. For a plain Web Service instead, use:

- Build command: `npm install && npm run build`
- Start command: `npm start`
- Health check path: `/healthz`

Rooms are kept in memory, so use a single instance, and expect a deploy or restart to end games in progress. On Render's free plan the service sleeps when nobody is connected, which also clears its rooms.

## Code layout

- `shared/`: weapons, rafts, themes, obstacles and physics constants used by the server, the balance suite and the client
- `server/`: rooms and turns (`room.js`), socket events (`sockets.js`), and the shot simulation (`sim/`)
- `server/scripts/balanceTest.js`: the balance suite, with its limits in `balanceBands.js`
- `client/src/`: React screens (`ui/`), the canvas battlefield (`game/`), and all artwork, drawn in code (`art/`)
