// Slugs remain scoped to their original track, keeping established URLs stable.
export function validCatalogHierarchy(items) {
  if (!Array.isArray(items)) return false
  const bySlug=new Map(items.map(item=>[item.slug,item]))
  if (bySlug.size!==items.length) return false
  for (const item of items) {
    const seen=new Set([item.slug]);let parent=item.parentSlug
    while (parent!==undefined) {
      if (typeof parent!=='string' || !parent || seen.has(parent) || !bySlug.has(parent)) return false
      seen.add(parent);parent=bySlug.get(parent).parentSlug
    }
  }
  return true
}

export function catalogParentChoices(items, slug) {
  return items.filter(item=>item.slug!==slug && validCatalogHierarchy(items.map(candidate=>candidate.slug===slug?{...candidate,parentSlug:item.slug}:candidate)))
}
