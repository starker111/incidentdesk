export function referenceName(reference) {
  if (!reference) return 'Unassigned'
  if (typeof reference === 'object') return reference.name || reference.id || reference._id || 'Unassigned'
  return String(reference)
}
