function stableHash(...parts) {
  const seed = parts
    .flat()
    .filter(part => part !== undefined && part !== null)
    .join("|");

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickStable(options, ...seedParts) {
  if (!Array.isArray(options) || options.length === 0) return null;
  const index = stableHash(seedParts) % options.length;
  return options[index];
}

export { pickStable, stableHash };
