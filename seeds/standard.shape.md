# Generic standard-pack import shape

Any standard fits this shape. **No copyrighted clause prose ships here** — only
clause numbers, titles, and structure. The licensed organisation enters full
`text` in-app. The engine never sees a standard name as a build input; a pack is
imported at runtime and stored as data rows.

```json
{
  "standard": {
    "name": "<imported label, free text>",
    "version": "<year or revision, e.g. 2015>",
    "issuingBody": "<optional>"
  },
  "requirements": [
    { "number": "7",     "title": "...", "parentNumber": null,  "order": 1 },
    { "number": "7.5",   "title": "...", "parentNumber": "7",   "order": 1 },
    { "number": "7.5.1", "title": "...", "parentNumber": "7.5", "order": 1 }
  ]
}
```

## Field notes

- `standard.name` / `standard.version` — free text; **no hardcoded enum**. A
  second, structurally different standard imports through the same shape with
  zero code change. This is the agnosticism litmus test.
- `requirements[].number` — the clause number as a string (`"7.5.1"`). Used to
  reconstruct the nested tree via `parentNumber`.
- `requirements[].parentNumber` — parent clause number, or `null` for top-level.
- `requirements[].order` — display order among siblings.
- `requirements[].type` — optional configurable classification (governance,
  support, operation, ...). Data, not an enum baked into code.

## Copyright-safe rule

Demo/seed packs contain numbers, titles, and structure only. Full normative
prose is entered by the licensed org through the app and never committed to the
repository.
