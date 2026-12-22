# Sounds on the app's website

Step 6 of [SKILL.md](SKILL.md) for a web page that plays the app's game. The page sounds like the app because it plays the app's files under the app's rules. Observed working on one app.

## Files

- Copy the app's sound files byte for byte into the site's public assets. An edited file is a new file and returns to step 4.
- Add a test that compares each web file with its app file and fails when the bytes differ. The message says to copy the app's file again.
- Run `gate` on the web folder once. Identical bytes pass the same profile, so a failure means the copy went wrong.
- Uncompressed wav is fine for a small set (observed: eleven files, about 400 KB), because nothing loads until the visitor reaches the game.

## Rules

- Port every pitch or cue rule as a pure function with the app's test cases, and pin its Swift source as `thulolab-verify` (WEB-PARITY.md) describes.
- Keep the app's cue map, including the moments that play nothing.
- Play every cue at full volume with no gain node. The level is in the file.

## Playback

- Use the Web Audio API: decode each file once with `decodeAudioData`, then start a new `AudioBufferSourceNode` per play. Sources overlap freely.
- Browsers block audio until a user gesture. Create the `AudioContext` and fetch the files when a pointer first reaches the game (`pointerover`, once), and call `resume()` inside `play` when the context is suspended.
- Drop a tick whose file is still loading. A chime may play when its file lands within about 400 ms of the action; later is out of step.
- On iPhone, set `navigator.audioSession.type = "ambient"` inside `try`. It mixes with other audio and follows the silent switch. Only Safari has the Audio Session API, and its behaviour has shifted between iOS versions, so listen on a real phone.
- A Content-Security-Policy with `default-src 'self'` already allows a same-site `fetch` of the files.

## Switch

- Put a sound switch beside the game: a button with `aria-pressed`, labelled with the app's own Settings word in each language.
- Keep the choice in `localStorage`. Turning it off suspends the context.
- The default follows step 5: off until the ledger is complete. The owner can choose on; record that choice in the ledger.

## What stays unverified

A browser test proves which file started and when (wrap `AudioBufferSourceNode.prototype.start` and read the buffer lengths). How the page sounds on a phone speaker, and whether the silent switch mutes it, stay unverified until the ledger has a row for the website on a real iPhone.
