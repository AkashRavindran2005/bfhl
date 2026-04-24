# BFHL — Node Hierarchy Analyzer

Takes a list of directed edges between single-letter nodes (like `A->B`) and figures out the tree/cycle structure.

Website URL: https://bfhl-puce-eight.vercel.app/

## Setup

```
npm install
npm start
```

Opens on [http://localhost:3000](http://localhost:3000).

## How it works

You give it edges in `X->Y` format (comma or newline separated). The server parses them and returns:

- **Hierarchies** — connected components, each identified as a tree (with depth) or a cycle
- **Invalid entries** — anything that doesn't match the `[A-Z]->[A-Z]` pattern, or self-loops
- **Duplicate edges** — repeated edges (only the first occurrence is kept)

The largest tree root is determined by depth, with ties broken alphabetically.

## API

**POST** `/bfhl`

Request:
```json
{
  "data": ["A->B", "A->C", "B->D", "X->Y", "Y->Z", "Z->X", "hello"]
}
```

Response:
```json
{
  "user_id": "...",
  "email_id": "...",
  "college_roll_number": "...",
  "hierarchies": [
    { "root": "A", "tree": { "A": { "B": { "D": {} }, "C": {} } }, "depth": 3 },
    { "root": "X", "tree": {}, "has_cycle": true }
  ],
  "invalid_entries": ["hello"],
  "duplicate_edges": [],
  "summary": {
    "total_trees": 1,
    "total_cycles": 1,
    "largest_tree_root": "A"
  }
}
```

## Project structure

```
├── index.js           Express server + edge parsing logic
├── public/
│   └── index.html     Frontend (single file, no build step)
└── package.json
```

## Edge rules

- Must be exactly one uppercase letter on each side: `A->B` ✓, `AB->C` ✗, `1->2` ✗
- Self-loops (`A->A`) are rejected
- If a node already has a parent from an earlier edge, later edges pointing to it are ignored
- Duplicate edges are reported once, then skipped
