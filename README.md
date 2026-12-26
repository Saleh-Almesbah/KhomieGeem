# KhomieGeem

A two-team trivia night in the style of سين جيم. One person hosts from a phone, the phone is mirrored to a TV, and everyone else shouts.

**Play:** https://saleh-almesbah.github.io/KhomieGeem/

## Run it

It is plain HTML, CSS and JavaScript with no build step. Open the live URL, or download the repo and double-click `index.html`. Fonts load from Google Fonts, so without internet you get a plainer typeface.

**Fullscreen on iPhone:** iPhone browsers may not allow the fullscreen button. Use Share, then Add to Home Screen, and open the game from its icon. If there is no sound, check the phone's silent switch.

## How a game works

- 6 topics with 6 tiles each: two at 100, two at 200, two at 300.
- The team whose panel is lit picks a tile and answers.
- Tap **Reveal answer**, then **got it** or **Missed**. A miss offers the question to the other team.
- To keep the answer off the TV during a steal, tap **Missed, offer steal** *before* revealing.
- The other team always picks next, whoever scored.
- Wrong button? Tap the plus/minus icon on the board (or **Fix scores** at the end) to add or remove points.
- The game saves after every tap, so a refresh or a locked phone picks up where you left off.

## Edit the questions

Each topic has one file in `data/`. A question looks like this:

```js
{id:"vg-e-001", difficulty:"easy", question:"...", answer:"...", accept:["other answer"], flagged:false},
```

- `id` must be unique.
- `difficulty` is `easy`, `medium` or `hard`. Each topic needs at least 2 usable questions of each.
- `accept` lists other answers the host should allow. It appears under the answer.
- `flagged:true` means the fact needs checking. The reason is in a `// CHECK:` comment on the same line. **Flagged questions stay out of games** until you change them to `false`.

Find everything flagged with a search for `flagged:true`.

## Change the rules

The settings are at the top of `js/game.js`:

| Setting | Meaning |
| --- | --- |
| `STEAL_FACTOR` | `1` gives full points for a steal, `0.5` gives half |
| `SCORE_STEP` | Points added or removed per tap in Fix scores |
| `SKIP_FLAGGED` | `false` lets flagged questions appear |
| `POINTS` | Points for each difficulty |

Questions you have played are remembered in the browser and avoided until that topic and difficulty runs out. To forget them, clear the site's data.

## Turn on GitHub Pages

1. Open the repo's **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose **main** and **/ (root)**, then **Save**.

GitHub's free plan only publishes Pages from **public** repos. A private repo needs a paid plan.
