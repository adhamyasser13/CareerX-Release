// Removing a distractor must not change which answer is correct.
export function removeQuizOption(question, key, index) {
  const options=question?.options
  if (!Array.isArray(options) || options.length<=2 || !Number.isInteger(index) || index<0 || index>=options.length || !Number.isInteger(key?.answerIndex) || key.answerIndex<0 || key.answerIndex>=options.length || key.answerIndex===index) return false
  options.splice(index,1)
  if (key.answerIndex>index) key.answerIndex--
  return true
}
