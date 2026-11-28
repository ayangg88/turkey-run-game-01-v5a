# Midnight Coop Breakout — a stealth turkey escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ayangg88/turkey-run-game-01-v5a/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A night-time stealth escape game for the [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01) bounty on make.fun. You are the turkey. Thanksgiving is coming, the farmer is on patrol with his flashlight, the guard dog is circling the yard, and the only way out is the locked gate at the top of the farm — before dawn breaks.

> Built by [@ayangg88](https://github.com/ayangg88) with Muse. Referral code: `ye9vf8mj`

## How to play

Sneak out of the coop under moonlight. Stay out of the farmer's flashlight cone and the guard dog's sight, hide in haystacks and bushes when the light sweeps your way, and collect all **3 brass keys** to unlock the gate. Corn snacks along the way are worth points and calm your nerves. Watch out for the glowing oven heat by the farmhouse kitchen and the carving knife sweeping the porch — and escape before the dawn timer runs out.

- **Darkness hides you** — your spotted meter drains in shadow and fills in light.
- **Noise exposes you** — dashing is fast but loud; the dog hears it and comes running.
- **The owl hoots** when the farmer turns his flashlight your way. Listen for it.
- **Heartbeat** — when the spotted meter passes 70%, you will hear your own heart pounding. Break line of sight, fast.
- **Caught three times, or caught by dawn, and dinner is served.**

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Shift (hold) | Sneak — slow, quiet, and harder to spot in the cones |
| Space | Dash — fast and loud (short cooldown) |
| Enter / Click | Start, restart |
| R | Restart after being caught or escaping |
| M | Mute / unmute sound |

Mouse: click the on-screen buttons to start and play again.

## Win / lose

- **ESCAPED!** — reach the gate with all 3 keys before dawn. Your score gets a time bonus, and you earn a stealth rating from GHOST (never seen) to LOUD GOBBLER.
- **CAUGHT!** — the farmer or the dog catches you three times, the carving knife gets you, or dawn breaks. The end screen shows your time, score, keys, corn eaten and how close you got to the gate. Press R to try again.

## Play it

Open `game/index.html` in a desktop browser (served over HTTP, e.g. `node serve.ts` then http://localhost:8080), or play the entry on make.fun. No network requests, no build step — plain static files, all art drawn on canvas and all sound synthesised with WebAudio.

## License

MIT — see [LICENSE](LICENSE).
