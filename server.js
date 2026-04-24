const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

//PERSONAL DETAILS 
const USER_ID = "sumon_08082004";       
const EMAIL_ID = "sb8037@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2211056010110";


const VALID_EDGE_RE = /^[A-Z]->[A-Z]$/;

function parseInput(data) {
  const validEdges = [];
  const invalidEntries = [];
  const duplicateEdges = [];
  const seenEdges = new Set();

  for (let raw of data) {
    const entry = raw.trim();

    // Basic format check
    if (!VALID_EDGE_RE.test(entry)) {
      invalidEntries.push(raw.trim() === raw ? raw : raw); // preserve original for display
      continue;
    }

    const [parent, child] = entry.split("->");

    // Self-loop is invalid
    if (parent === child) {
      invalidEntries.push(entry);
      continue;
    }

    if (seenEdges.has(entry)) {
      // Only push to duplicates once (first subsequent occurrence rule)
      if (!duplicateEdges.includes(entry)) {
        duplicateEdges.push(entry);
      }
    } else {
      seenEdges.add(entry);
      validEdges.push({ parent, child, raw: entry });
    }
  }

  return { validEdges, invalidEntries, duplicateEdges };
}

function buildGroups(validEdges) {
  // Union Find to group connected nodes
  const parent = {};

  function find(x) {
    if (parent[x] === undefined) parent[x] = x;
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }

  function union(a, b) {
    parent[find(a)] = find(b);
  }

  const allNodes = new Set();
  for (const { parent: p, child: c } of validEdges) {
    allNodes.add(p);
    allNodes.add(c);
    union(p, c);
  }

  const groups = {};
  for (const node of allNodes) {
    const root = find(node);
    if (!groups[root]) groups[root] = new Set();
    groups[root].add(node);
  }

  return Object.values(groups).map((s) => [...s]);
}

function buildAdjacency(validEdges) {
  // child -> first parent 
  const childParent = {};
  // parent -> [children]
  const adj = {};

  for (const { parent: p, child: c } of validEdges) {
    if (!adj[p]) adj[p] = [];
    if (!adj[c]) adj[c] = [];

    if (childParent[c] !== undefined) {
      continue;
    }

    childParent[c] = p;
    adj[p].push(c);
  }

  return { adj, childParent };
}

function detectCycle(nodes, adj) {
  // DFS cycle detection
  const color = {}; // 0=white, 1=gray, 2=black
  for (const n of nodes) color[n] = 0;

  function dfs(u) {
    color[u] = 1;
    for (const v of (adj[u] || [])) {
      if (color[v] === 1) return true; // back edge
      if (color[v] === 0 && dfs(v)) return true;
    }
    color[u] = 2;
    return false;
  }

  for (const n of nodes) {
    if (color[n] === 0 && dfs(n)) return true;
  }
  return false;
}

function buildTree(root, adj) {
  // BFS/recursive tree build
  function recurse(node, visited) {
    const children = adj[node] || [];
    const obj = {};
    for (const child of children) {
      if (!visited.has(child)) {
        visited.add(child);
        obj[child] = recurse(child, visited);
      }
    }
    return obj;
  }

  const visited = new Set([root]);
  const inner = recurse(root, visited);
  return { [root]: inner };
}

function treeDepth(node, adj) {
  const children = adj[node] || [];
  if (children.length === 0) return 1;
  return 1 + Math.max(...children.map((c) => treeDepth(c, adj)));
}

function processData(data) {
  const { validEdges, invalidEntries, duplicateEdges } = parseInput(data);

  const { adj, childParent } = buildAdjacency(validEdges);

  // Collect all nodes that appear in valid edges
  const allNodes = new Set();
  for (const { parent: p, child: c } of validEdges) {
    allNodes.add(p);
    allNodes.add(c);
  }

  // If no valid edges, return empty
  if (allNodes.size === 0) {
    return {
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL_NUMBER,
      hierarchies: [],
      invalid_entries: invalidEntries,
      duplicate_edges: duplicateEdges,
      summary: { total_trees: 0, total_cycles: 0, largest_tree_root: "" },
    };
  }

  // Group nodes using Union-Find on the *original* validEdges (before diamond discard)
  const groups = buildGroups(validEdges);

  const hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;

  for (const group of groups) {
    // Find root(s): nodes not appearing as child in adj (after diamond discard)
    const roots = group.filter((n) => childParent[n] === undefined);

    let root;
    if (roots.length === 0) {
      // Pure cycle — lexicographically smallest node
      root = [...group].sort()[0];
    } else {
      // Sort roots lexicographically and process them individually
      roots.sort();
      root = roots[0];
    }

    // If multiple roots exist in the group (disconnected after diamond discard), handle each
    const rootsToProcess = roots.length === 0 ? [root] : roots;

    for (const r of rootsToProcess) {
      // Determine nodes reachable from r
      const reachable = [];
      const queue = [r];
      const visited = new Set([r]);
      while (queue.length) {
        const cur = queue.shift();
        reachable.push(cur);
        for (const child of adj[cur] || []) {
          if (!visited.has(child)) {
            visited.add(child);
            queue.push(child);
          }
        }
      }

      const hasCycle = detectCycle(reachable, adj);

      if (hasCycle) {
        totalCycles++;
        hierarchies.push({ root: r, tree: {}, has_cycle: true });
      } else {
        const tree = buildTree(r, adj);
        const depth = treeDepth(r, adj);
        totalTrees++;
        hierarchies.push({ root: r, tree, depth });
      }
    }
  }

  // largest_tree_root: max depth non-cyclic tree; tiebreak lexicographic smaller root
  const nonCyclic = hierarchies.filter((h) => !h.has_cycle);
  let largestTreeRoot = "";
  if (nonCyclic.length > 0) {
    nonCyclic.sort((a, b) => {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.root < b.root ? -1 : 1;
    });
    largestTreeRoot = nonCyclic[0].root;
  }

  return {
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL_NUMBER,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: { total_trees: totalTrees, total_cycles: totalCycles, largest_tree_root: largestTreeRoot },
  };
}

app.post("/bfhl", (req, res) => {
  const { data } = req.body;

  if (!Array.isArray(data)) {
    return res.status(400).json({ error: "Request body must contain a 'data' array." });
  }

  try {
    const result = processData(data);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error." });
  }
});

// Serve frontend for any other route
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
