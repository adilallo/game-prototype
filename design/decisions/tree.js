// Shared by the viewer and the offline design checks.
function readTree(nodes, statuses) {
  const byId = Object.create(null), kids = Object.create(null), problems = [];
  const known = new Set(statuses);
  let root = null;
  for (const n of nodes) {
    if (!n?.id || typeof n.id !== 'string') { problems.push('An entry has no id'); continue; }
    if (byId[n.id]) { problems.push('Duplicate id ' + n.id); continue; }
    if (!known.has(n.status)) problems.push('Unknown status on ' + n.id);
    for (const field of ['label', 'line', 'source']) if (!n[field]) problems.push('Missing ' + field + ' on ' + n.id);
    byId[n.id] = n;
    kids[n.id] = [];
  }
  for (const n of Object.values(byId)) {
    if (n.parent === null) {
      if (root) problems.push('Extra root ' + n.id);
      else root = n;
    } else if (!byId[n.parent]) problems.push('Missing parent of ' + n.id);
    else kids[n.parent].push(n);
    if (n.today && byId[n.today]?.status !== 'current') problems.push('Missing current rule for ' + n.id);
  }
  if (!root) problems.push('Missing root');
  const ancestors = n => {
    const path = [], seen = new Set([n.id]);
    while (n.parent != null && (n = byId[n.parent])) {
      if (seen.has(n.id)) { problems.push('Cycle at ' + n.id); break; }
      path.push(n);
      seen.add(n.id);
    }
    return path;
  };
  for (const n of Object.values(byId)) {
    if (n !== root && !ancestors(n).includes(root)) problems.push('Detached node ' + n.id);
  }
  const today = n => byId[[n, ...ancestors(n)].find(a => a.today)?.today];
  const fromHash = hash => {
    try { return byId[decodeURIComponent(hash.slice(1))]; }
    catch { return undefined; }
  };
  const matches = (n, filter) => filter === 'lasts' ? !!n.lasts : n.status === filter;
  return {byId, kids, root, problems, ancestors, today, fromHash, matches};
}
if (typeof module !== 'undefined') module.exports = readTree;
