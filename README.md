# DFAMin — DFA Minimization Learning Tool

An interactive, browser-based tool for learning and visualizing DFA (Deterministic Finite Automaton) minimization. Step through the partition refinement algorithm, explore the table-filling (Myhill–Nerode) method, and build genuine intuition — not just formulas.

---

## Features

- **Step-by-step Visualizer** — Walk through partition refinement one step at a time with Play/Pause/Prev/Next controls and adjustable speed
- **Live DFA Graph** — Canvas-drawn graphs of both the original and minimized DFA, with colour-coded partition groups
- **WHAT / WHY / HOW Explanations** — Every step is explained clearly: what happened, why it happened, how it affects the DFA
- **Transition Table** — Live transition table that highlights the states/symbols involved at each step
- **Result Summary** — State count reduction, formal 5-tuple (Q, Σ, δ, q₀, F), and merge history
- **Table-Filling Method** — Full Myhill–Nerode distinguishability table with step-by-step marking log and equivalent pairs
- **Theory Reference** — Nine reference cards covering DFA definition, distinguishability, Myhill–Nerode theorem, partition refinement, complexity, and more
- **How This Tool Works** — In-app guide explaining every feature and button
- **5 Built-in Examples** — Classic 5-state DFA, redundant states, already-minimal DFA, 6-state DFA, even-length strings
- **Custom DFA Input** — Define any DFA with validation and live preview

---

## Project Structure

```
dfa-app/
├── index.html   — All HTML markup: titlebar, five tab panels, canvases
├── style.css    — Complete stylesheet (light mode, CSS variables, responsive layout)
├── app.js       — All application logic: parsing, minimization, graph drawing, rendering
└── README.md    — This file
```

No build tools, no dependencies, no server required. Open `index.html` directly in any modern browser.

---

## How to Run

```bash
# Option 1: just open the file
open index.html

# Option 2: serve locally (avoids any browser file:// restrictions)
python3 -m http.server 8080
# then visit http://localhost:8080
```

---

## Using the Tool

### 1. Input DFA tab
- Pick a preset example by clicking any example card, or type your own DFA
- Fields: **States** (comma-separated), **Alphabet**, **Start state**, **Final states**, **Transitions** (one per line: `from,symbol,to`)
- The preview graph updates live as you type
- Click **Run Minimization →** (below the preview) to compute and switch to the Visualizer

### 2. Visualizer tab
- **Playback bar** — ↺ restart, ‹ Prev, ▶ Play / ⏸ Pause, Next ›, Speed slider
- **Left 65%** — Original DFA (left) and Minimized DFA (right), drawn with coloured partition groups. Below: WHAT/WHY/HOW step explanation, then current partition pills
- **Right 35%** — Live transition table (highlighted rows = states being split), Result box with state count, formal tuple, and merge history

### 3. Table-Filling Method tab
- Run minimization first from Input DFA
- **Left** — Distinguishability table (✗ = distinguishable, ≡ = equivalent) + step-by-step marking log + equivalent pairs found
- **Right** — The four rules of the table-filling method for reference

### 4. Theory tab
- Nine reference cards (no interaction needed) — use while stepping through the Visualizer

### 5. How This Tool Works tab
- Full walkthrough of every section, field, button, and graph element

---

## Algorithm

### Partition Refinement (Hopcroft-style)
1. Remove unreachable states (BFS from start state)
2. Initial partition: `Π = {F, Q\F}` (accept states vs reject states)
3. Repeat: for each group G and each symbol a, if members of G transition to different groups on a, split G
4. Stop when no group can be split (fixed point)
5. Each final group → one state in the minimal DFA

**Complexity:** O(n² · |Σ|) naive, O(n log n · |Σ|) with Hopcroft's optimisation

### Table-Filling (Myhill–Nerode)
1. Mark (p, q) if exactly one is a final state (base case: ε distinguishes them)
2. Mark (p, q) if ∃ a ∈ Σ such that (δ(p,a), δ(q,a)) is already marked
3. Repeat step 2 until no new marks
4. Unmarked pairs = equivalent states → merged in the minimal DFA

---

## Graph Legend

| Symbol | Meaning |
|--------|---------|
| Green arrow → | Points to the start state |
| Double ring | Accept (final) state |
| Node colour | Current partition group |
| Red glow | Node in the group currently being split |
| Edge label | Input symbol for that transition |
| Curved bidirectional arrows | Two states with transitions to each other (arcs curve to opposite sides for readability) |

---

## Input Format

**States:** `q0,q1,q2,q3`  
**Alphabet:** `a,b`  
**Start state:** `q0`  
**Final states:** `q2,q3`  
**Transitions (one per line):** `q0,a,q1`

All whitespace around commas is trimmed. Duplicate transitions overwrite each other silently.

---

## Browser Support

Works in any modern browser with Canvas 2D support: Chrome, Firefox, Safari, Edge. No polyfills needed.

---

## License

MIT — free to use, modify, and distribute.
