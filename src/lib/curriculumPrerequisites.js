// Keep optional display metadata aligned with the server's sequential order.
// Roadmaps that never had this metadata remain unchanged.
export function syncSequentialPrerequisites(roadmap) {
  if (!roadmap.stages.some(stage => Object.hasOwn(stage, 'prerequisiteStageIds'))) return
  const ordered=[...roadmap.stages].sort((a,b)=>a.order-b.order)
  for (let index=0;index<ordered.length;index++) ordered[index].prerequisiteStageIds=index ? [ordered[index-1].id] : []
}
