const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const USER_ID = "RAkash_16022005";
const EMAIL_ID = "ra9650@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2311030020124";

const VALID_EDGE = /^([A-Z])->([A-Z])$/;

function processData(data) {
    const invalid_entries = [];
    const duplicate_edges = [];
    const seenEdges = new Set();
    const duplicateReported = new Set();
    const validEdges = [];
    const nodeFirstSeen = new Map();
    let order = 0;

    for (const rawEntry of data) {
        const entry = typeof rawEntry === "string" ? rawEntry.trim() : String(rawEntry).trim();
        const match = entry.match(VALID_EDGE);

        if (!match || match[1] === match[2]) {
            invalid_entries.push(rawEntry);
            continue;
        }

        const [, parent, child] = match;
        const key = `${parent}->${child}`;

        if (seenEdges.has(key)) {
            if (!duplicateReported.has(key)) {
                duplicate_edges.push(key);
                duplicateReported.add(key);
            }
            continue;
        }

        seenEdges.add(key);
        validEdges.push({ parent, child });

        if (!nodeFirstSeen.has(parent)) nodeFirstSeen.set(parent, order++);
        if (!nodeFirstSeen.has(child)) nodeFirstSeen.set(child, order++);
    }

    const childToParent = {};
    const parentToChildren = {};

    for (const { parent, child } of validEdges) {
        if (child in childToParent) continue;
        childToParent[child] = parent;
        if (!parentToChildren[parent]) parentToChildren[parent] = [];
        parentToChildren[parent].push(child);
    }

    const allNodes = new Set([
        ...Object.keys(childToParent),
        ...Object.keys(parentToChildren),
    ]);

    const adj = {};
    for (const node of allNodes) adj[node] = new Set();

    for (const { parent, child } of validEdges) {
        if (childToParent[child] !== parent) continue;
        adj[parent].add(child);
        adj[child].add(parent);
    }

    const visited = new Set();
    const components = [];

    const bfsComponent = (start) => {
        const comp = [];
        const queue = [start];
        visited.add(start);
        while (queue.length) {
            const node = queue.shift();
            comp.push(node);
            for (const nb of adj[node]) {
                if (!visited.has(nb)) {
                    visited.add(nb);
                    queue.push(nb);
                }
            }
        }
        return comp;
    };

    const orderedNodes = [...allNodes].sort(
        (a, b) => (nodeFirstSeen.get(a) ?? 999) - (nodeFirstSeen.get(b) ?? 999)
    );

    for (const node of orderedNodes) {
        if (!visited.has(node)) {
            components.push(bfsComponent(node));
        }
    }

    const hasCycleInComponent = (root) => {
        const stack = [root];
        const inStack = new Set([root]);
        const visitedDFS = new Set();

        const dfs = (node) => {
            visitedDFS.add(node);
            for (const child of parentToChildren[node] || []) {
                if (inStack.has(child)) return true;
                if (!visitedDFS.has(child)) {
                    inStack.add(child);
                    if (dfs(child)) return true;
                    inStack.delete(child);
                }
            }
            return false;
        };

        return dfs(root);
    };

    const buildTree = (node) => {
        const children = parentToChildren[node] || [];
        const subtree = {};
        for (const child of children) subtree[child] = buildTree(child);
        return subtree;
    };

    const calcDepth = (node) => {
        const children = parentToChildren[node] || [];
        if (!children.length) return 1;
        return 1 + Math.max(...children.map(calcDepth));
    };

    const hierarchies = [];

    for (const comp of components) {
        const compRoots = comp.filter((n) => !(n in childToParent));

        let root;
        let isCyclic;

        if (compRoots.length === 0) {
            root = comp.slice().sort()[0];
            isCyclic = true;
        } else {
            root = compRoots.sort()[0];
            isCyclic = hasCycleInComponent(root);
        }

        if (isCyclic) {
            hierarchies.push({ root, tree: {}, has_cycle: true });
        } else {
            const tree = { [root]: buildTree(root) };
            const depth = calcDepth(root);
            hierarchies.push({ root, tree, depth });
        }
    }

    const nonCyclic = hierarchies.filter((h) => !h.has_cycle);
    const cyclic = hierarchies.filter((h) => h.has_cycle);

    let largest_tree_root = "";
    if (nonCyclic.length > 0) {
        const best = nonCyclic.reduce((a, b) => {
            if (b.depth !== a.depth) return b.depth > a.depth ? b : a;
            return a.root < b.root ? a : b;
        });
        largest_tree_root = best.root;
    }

    return {
        user_id: USER_ID,
        email_id: EMAIL_ID,
        college_roll_number: COLLEGE_ROLL_NUMBER,
        hierarchies,
        invalid_entries,
        duplicate_edges,
        summary: {
            total_trees: nonCyclic.length,
            total_cycles: cyclic.length,
            largest_tree_root,
        },
    };
}

app.post("/bfhl", (req, res) => {
    const { data } = req.body;
    if (!Array.isArray(data)) {
        return res.status(400).json({ error: "'data' must be an array of strings." });
    }
    res.json(processData(data));
});

app.get("*", (_req, res) =>
    res.sendFile(path.join(__dirname, "public", "index.html"))
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server live on http://localhost:${PORT}`));

module.exports = app;