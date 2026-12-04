# Open Web Arcade SDK (`@openwebarcade/sdk`)

Zero-dependency TypeScript & JavaScript SDK for adding **global leaderboards, verified player accounts, and guest score claiming** to any HTML5, WebGL, or Three.js game hosted on [Open Web Arcade](https://openwebarcade.com).

If the SDK is useful to you, please [star the repository](https://github.com/marginsystems/open-web-arcade-sdk): it helps other developers find it.

## Zero-Dependency One-Liner (No Install Required)

Every hosted game running on `play.openwebarcade.com` automatically receives a frozen `window.OWA` runtime object inside its sandbox:

```js
// Report a points score (higher is better)
window.OWA?.score(14250);

// Report a speedrun or lap time in milliseconds (lower is better)
window.OWA?.score(42810, { unit: "ms" });

// Report a survival or run time in seconds (higher is better)
window.OWA?.score(185, { unit: "sec" });

// Optional: report a custom gameplay milestone
window.OWA?.event("lap_complete", { lap: 3 });

// Optional: notify the host that your game has booted
window.OWA?.ready();
```

Because it uses optional chaining, your build runs identically on GitHub Pages, localhost, or itch.io with **zero external packages** and **zero network permissions required**.

## Typed Helper Package

If you prefer strict TypeScript types and automatic session-best deduplication:

```ts
import { createScoreTracker, ready, reportEvent } from "@openwebarcade/sdk";

const driftScore = createScoreTracker("pts");

ready();

// Only posts when the player beats their current session best
driftScore.submit(totalDriftPoints);

// Emit custom milestones
reportEvent("lap_complete", { seconds: 42.81 });
```

## Server Mode (Realtime Multiplayer)

A game that brings its own WebSocket server can ask Open Web Arcade for a signed player ticket. Server mode is turned on per game by Open Web Arcade, which also allows the sandboxed game to connect to that one server.

```ts
import { realtimeSession } from "@openwebarcade/sdk";

const session = await realtimeSession();
if (session) {
  const socket = new WebSocket(session.server);
  socket.onopen = () => socket.send(JSON.stringify({ t: "hello", v: 1, ticket: session.ticket, world: "main", profile: {} }));
}
```

`realtimeSession()` resolves `{ server, ticket, expiresAt }`, with `expiresAt` in milliseconds, or `null` outside Open Web Arcade, when server mode is off, when the request fails, or after 8 seconds without an answer. The raw `window.OWA?.realtime?.session()` call is not equivalent: outside Open Web Arcade it yields `undefined` instead of `null`, it has no 8-second bound, and it rejects if the host's `session()` throws. Prefer `realtimeSession()`. A ticket lives 5 minutes: ask for a new one for each connection. Your server verifies it with the public key at `https://openwebarcade.com/.well-known/owa-realtime-keys.json`.

## Units & Ranking

| Unit | Meaning | Ranking | Display Format |
| --- | --- | --- | --- |
| `"pts"` (default) | Points score | Highest first (`DESC`) | `14,250 pts` |
| `"ms"` | Speedrun / lap time (milliseconds) | Lowest first (`ASC`) | `42.81s`, `1:12.40` |
| `"sec"` | Survival / run duration (seconds) | Highest first (`DESC`) | `45s`, `3m 05s` |

Valid scores are whole integers between `1` and `1,000,000,000`.

## Reference Example

See [`examples/rainline-bridge.ts`](examples/rainline-bridge.ts) for the live integration used by [Rainline](https://openwebarcade.com/games/rainline), our MIT-licensed Three.js drift racer.

## Documentation & Hosting

- Full SDK reference: [openwebarcade.com/sdk](https://openwebarcade.com/sdk)
- Submit your `.zip` build for free sandboxed hosting: [openwebarcade.com/submit](https://openwebarcade.com/submit)

## License

MIT — built by [Mergestorm](https://mergestorm.ai).
