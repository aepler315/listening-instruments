# The One True Representation

I read twenty-eight attempts to witness the life inside music: the Listening Commons, the Causarium, the Interstice, the Debt Glass, the Afterbody, the Track-Glass, the Evidence Score, the World That Sound Makes, the Prelude Unfolded, the Vivarium, the Zoetrope, the Table of Lives, the Liner-Note Room, the Remainder, the Living Playback, the Resonance Seat, and the rest. They aren't twenty-eight ideas. They are one idea seen from twenty-eight angles:

> **A piece of music is a world, made from time, where lives act on one another. Every action leaves a sound, every relation leaves an interval, every promise leaves a debt, and every silence is someone still in the room. To witness it is to remember it, so the next listening is never the first.**

The instrument is called **The Witnessing**. It has one world, one population, and one ledger. What you can change is how you look at them. Its lenses are depths of the same scene, not separate visualizers, and you can blend them.

## The shared structure, and who supplies each layer

| Layer | What it is | Supplied by |
|---|---|---|
| **0. Ground (World-physics)** | The beat lays down the ground: each onset adds another strip of terrain you can stand on. Pitch raises the horizon. Spectral centroid sets the colour of the sky (dark and warm when the sound is low, cold and bright when it is high). Loudness is gravity. | *The World That Sound Makes*, *The World That Knocks* (the motif as a law), *Vessel*, *Germination*, *The Remainder* |
| **1. Lives (Roles)** | Five residents, one per register: **the Walker** (sub/bass), **the Breath** (low-mid), **the Speaker** (mid), **the Flicker** (high), and **the Knocker** (transients). A resident is a role with habits, not an instrument. | *Listening Commons*, *Table of Lives*, *Listening Glass*, *Witnessing Glass*, *Vivarium*, *Zoetrope* |
| **2. Causality (Evidence)** | No sound exists without an act. Each onset is logged as Agent, Action, Force, Consequence (*strike, step, swell, hold, flutter*), and each act leaves a spoor-mark on the ground. | *Causarium*, *Evidence Score*, *Track-Glass* |
| **3. Bridges (Intervals)** | When two lives move together, the space between them lights up. Music lives in the *interstice*, and the bridge's colour is the harmonic interval of the moment (consonant gold, dissonant violet). | *Interstice*, *Parallel Score*, *Prelude Unfolded* (the harmony implied between single notes) |
| **4. Debts (Tension → Resolution)** | Harmony that drifts from home borrows distance, and a threshold-crossing onset opens a debt thread anchored to the tonic. The thread pulls tighter until the harmony returns home and the debt is paid, or until the song ends and it is recorded as unpaid. | *Debt Glass* ("unfinished business"), *Beethoven's* law of return |
| **5. Silence (Presence)** | A rest is not empty. When the sound drops away, the lives stay visible as hollow outlines that hold their breath. The instrument counts each silence and records it as an event with weight. | *Afterbody*, *Resonance Seat* (the room's ground before the first note), *Remainder* |
| **6. Memory (Fossil)** | When a song ends, a fossil is written to `localStorage`: its chroma, the places its debts formed, its silences, and the paths its lives took. On the next listening the fossil comes back as ghost-traces, and the lives are *seeded* from it. They remember where they went last time. | *Living Playback*, *Patient Listening* (#10), *Solarium* (afterlife), *Liner-Note Room* |
| **Ledger (Liner note)** | At the end, the instrument writes a liner note for the song: who lived in it, who spoke most, which debts were paid and which were carried, how long it held silent, its home key, and how it differed from the last time you heard it. | *Liner-Note Room*, *Evidence Score*, *Afterbody*'s epitaph |

## Why it is one thing and not a collage

All the layers come from a single analysis state per frame: band energies, RMS, flux onsets, centroid, 12-bin chroma, and dominant pitch.

- A **life** is a band.
- An **act** is a band's onset.
- A **bridge** is the correlation between two bands, coloured by the chroma interval.
- A **debt** is chroma distance from the running key.
- A **silence** is RMS below the floor.
- The **ground** is the integral of the onsets.
- A **fossil** is all of the above, compressed.

Switching lenses changes how deep you look into the scene, not what the scene is.

## Keys
`Space` play/pause · `←/→` seek ±5s · `1–7` toggle lenses · `A` all lenses · `D` demo · `O` open file · `L` ledger · `F` forget fossil · `H` help
