// A retry or completed write invalidates older in-flight hydration results.
export function createHydrationGate() {
  let generation=0, pending=true
  return {
    start() { pending=true; return ++generation },
    invalidate() { pending=true; generation+=1 },
    finish(version) { if(version!==generation) return false; pending=false; return true },
    isPending() { return pending },
  }
}
