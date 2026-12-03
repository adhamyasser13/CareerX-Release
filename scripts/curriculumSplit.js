/** Split assessment keys from a roadmap without changing the canonical source.
 * The returned private keys must only be imported using a trusted server connection.
 * No generated output should be published until database access policies are verified.
 */
export function splitRoadmap(roadmap) {
  if (!roadmap || typeof roadmap.id !== 'string' || !Array.isArray(roadmap.stages)) {
    throw new TypeError('Invalid roadmap')
  }
  const publicRoadmap = structuredClone(roadmap)
  const keys = []
  const stageIds = new Set()
  for (const [stageIndex, stage] of publicRoadmap.stages.entries()) {
    if (typeof stage.id !== 'string' || stageIds.has(stage.id)) throw new Error(`Invalid stage at ${stageIndex}`)
    stageIds.add(stage.id)
    const questions = stage.quiz?.questions ?? []
    if (!Array.isArray(questions)) throw new Error(`Invalid questions in ${stage.id}`)
    for (const [questionIndex, question] of questions.entries()) {
      if (!Array.isArray(question.options) || !Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex >= question.options.length) {
        throw new Error(`Invalid answer in ${stage.id} question ${questionIndex}`)
      }
      const key = { stageId: stage.id, questionIndex, answerIndex: question.answerIndex }
      if (Object.hasOwn(question, 'explanation')) key.explanation = question.explanation
      keys.push(key)
      delete question.answerIndex
      delete question.explanation
    }
  }
  return { publicRoadmap, keys }
}

/** Used for parity checks before importing; never send keys to clients. */
export function restoreRoadmap(publicRoadmap, keys) {
  const restored = structuredClone(publicRoadmap)
  const stages = new Map(restored.stages.map(stage => [stage.id, stage]))
  const seen = new Set()
  for (const key of keys) {
    const identity = JSON.stringify([key.stageId, key.questionIndex])
    const question = stages.get(key.stageId)?.quiz?.questions?.[key.questionIndex]
    if (!question || seen.has(identity)) throw new Error('Invalid or duplicate assessment key')
    seen.add(identity)
    question.answerIndex = key.answerIndex
    if (Object.hasOwn(key, 'explanation')) question.explanation = key.explanation
  }
  const expected = restored.stages.reduce((n, stage) => n + (stage.quiz?.questions?.length ?? 0), 0)
  if (seen.size !== expected) throw new Error('Missing assessment key')
  return restored
}
