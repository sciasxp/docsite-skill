# Docsite components

## Choose by the question

Pick the piece that makes the answer easiest to find. This is a catalogue, in no order of preference.

- **Diagram** (`figure` + `svg.dia`): flow, architecture, life cycle, "from X to Y".
- **Chart** (`svg.plot` + `.stats`): a quantity that changes with time or a parameter.
- **Structured grid**: `.lanes` (two modes side by side per step), `.timeline` (phases), `.gate-grid` (criteria), `.roadmap` (proposals with gate and dependency), `.compare-row` + `.pill` with `same`, `adapt` or `gap` (origin against implementation).
- **Anatomy** (`.split` with `.file` + `.anatomy`): a record or file, field by field.
- **Table** (`.scroll` > `table`): data to look up.
- **Prose**: a direct rule, a caveat, or an answer that fits in a sentence.

When drawing a flow, check what each arrow claims. Tell sequence from cause, state the condition of each branch, and include exceptions that change the action. In charts, name the unit, the period and where the values come from. Mark illustrative data. Compare the caption's conclusion and the accessible description with what the figure shows.

## Colors by role

| Token | Role |
|---|---|
| `--w1` | main flow, links, focus, emphasis |
| `--w2` | success, reinforcement, "same" |
| `--w3` | control, alternative, second axis |
| `--inv` | attention, gap |
| `--danger` | limit, error |

Use `.legend` with `.key` whenever a figure uses more than one color. Color is never the only signal: label the shape too.

## Supporting pieces

- `.callout` with `<b>`: the conclusion of a figure.
- `details.reference`: look-up material that would interrupt the reading.
- `.command` with `.cmd-tabs` and a copy button: commands.
- `.tree`: folder structure.
- `figure.editorial`: a diagram without a frame, part of the text.
- `.scroll`: around anything wider than a phone (tables, `svg.dia`).
