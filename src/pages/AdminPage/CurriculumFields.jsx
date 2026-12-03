import { useState } from 'react'
import { Button } from '../../components/Button/Button.jsx'
import { syncSequentialPrerequisites } from '../../lib/curriculumPrerequisites.js'
import { setLessonYoutubeId, setLessonYoutubeUrl } from '../../lib/curriculumVideoSource.js'
import { moveLessonGroup } from '../../lib/curriculumLessonGroups.js'
import { removeQuizOption } from '../../lib/curriculumQuizOptions.js'

// Edits retain fields not shown here, including approved IDs and source metadata.
export function CurriculumFields({ payloadText, keysText, placementsText, sharedLessons, onPayload, onKeys, onPlacements, t }) {
  const [stageId, setStageId] = useState('')
  let payload, keys, placements
  try { payload = JSON.parse(payloadText); keys = JSON.parse(keysText); placements = JSON.parse(placementsText) } catch { return <p role="alert">{t('structuredInvalid')}</p> }
  if (!Array.isArray(payload.stages) || !Array.isArray(keys) || !Array.isArray(placements)) return <p role="alert">{t('structuredInvalid')}</p>
  const index = payload.stages.findIndex(stage => stage.id === stageId)
  const stage = payload.stages[index]
  const orderedStages = [...payload.stages].sort((a,b) => a.order-b.order)
  const orderIndex = orderedStages.findIndex(item => item.id === stageId)
  function changePayload(update) {
    const next = structuredClone(payload); update(next); onPayload(JSON.stringify(next,null,2))
  }
  function changeKey(questionIndex, update) {
    const next = structuredClone(keys)
    const item = next.find(key => key.stageId === stageId && key.questionIndex === questionIndex)
    if (!item) return
    update(item); onKeys(JSON.stringify(next,null,2))
  }
  function changeAll(update) {
    const nextPayload = structuredClone(payload), nextKeys = structuredClone(keys), nextPlacements = structuredClone(placements)
    update(nextPayload,nextKeys,nextPlacements)
    onPayload(JSON.stringify(nextPayload,null,2)); onKeys(JSON.stringify(nextKeys,null,2)); onPlacements(JSON.stringify(nextPlacements,null,2))
  }
  function addStage() {
    const id = `stage-${crypto.randomUUID()}`, videoId = `lesson-${crypto.randomUUID()}`
    changeAll((next,nextKeys) => {
      next.stages.push({id,order:Math.max(0,...next.stages.map(item=>Number(item.order)||0))+1,title:t('structuredNewStage'),goal:'',estimatedHours:0,videos:[{id:videoId,title:t('structuredNewLesson'),youtubeUrl:'',youtubeId:'',channel:'',language:'en',durationMin:0}],project:{title:t('structuredNewProject'),description:t('structuredNewProject')},quiz:{passingScore:70,questions:[{text:t('structuredNewQuestion'),options:[t('structuredNewOption'),t('structuredNewOption')]}]}})
      syncSequentialPrerequisites(next)
      nextKeys.push({stageId:id,questionIndex:0,answerIndex:0,hasExplanation:false,explanation:null})
    })
    setStageId(id)
  }
  function removeStage() {
    changeAll((next,nextKeys,nextPlacements) => {
      next.stages.splice(index,1)
      syncSequentialPrerequisites(next)
      for (let i=nextKeys.length-1;i>=0;i--) if (nextKeys[i].stageId===stageId) nextKeys.splice(i,1)
      for (let i=nextPlacements.length-1;i>=0;i--) if (nextPlacements[i].stageId===stageId) nextPlacements.splice(i,1)
    })
    setStageId('')
  }
  function moveStage(direction) {
    const neighbor = orderedStages[orderIndex + direction]
    if (!stage || !neighbor) return
    changePayload(next => {
      const current = next.stages.find(item => item.id === stageId)
      const adjacent = next.stages.find(item => item.id === neighbor.id)
      ;[current.order, adjacent.order] = [adjacent.order, current.order]
      syncSequentialPrerequisites(next)
    })
  }
  function moveQuestion(questionIndex, direction) {
    const destination = questionIndex + direction
    if (destination < 0 || destination >= stage.quiz.questions.length) return
    changeAll((next,nextKeys) => {
      const questions = next.stages[index].quiz.questions
      ;[questions[questionIndex], questions[destination]] = [questions[destination], questions[questionIndex]]
      for (const key of nextKeys) if (key.stageId === stageId) {
        if (key.questionIndex === questionIndex) key.questionIndex = destination
        else if (key.questionIndex === destination) key.questionIndex = questionIndex
      }
    })
  }
  function moveOption(questionIndex, optionIndex, direction) {
    const destination = optionIndex + direction
    const question = stage.quiz.questions[questionIndex]
    const key = keys.find(item => item.stageId === stageId && item.questionIndex === questionIndex)
    if (!key || destination < 0 || destination >= question.options.length) return
    changeAll((next,nextKeys) => {
      const options = next.stages[index].quiz.questions[questionIndex].options
      ;[options[optionIndex],options[destination]] = [options[destination],options[optionIndex]]
      const answer = nextKeys.find(item => item.stageId === stageId && item.questionIndex === questionIndex)
      if (answer.answerIndex === optionIndex) answer.answerIndex = destination
      else if (answer.answerIndex === destination) answer.answerIndex = optionIndex
    })
  }
  return <section>
    <h3>{t('structuredTitle')}</h3>
    <label>{t('curriculumName')} <input name="draft-roadmap-title" value={payload.title ?? ''} onChange={event => changePayload(next => { next.title = event.target.value })} /></label>
    <label>{t('curriculumDescription')} <textarea name="draft-roadmap-description" value={payload.description ?? ''} onChange={event => changePayload(next => { next.description = event.target.value })} /></label>
    <Button variant="secondary" onClick={addStage}>{t('structuredAddStage')}</Button>
    <label>{t('structuredStage')} <select value={stageId} onChange={event => setStageId(event.target.value)}><option value="">{t('curriculumChoose')}</option>{orderedStages.map(item => <option key={item.id} value={item.id}>{item.order} · {item.title}</option>)}</select></label>
    {stage ? <>
      <p>{t('structuredIdentity')}: <code>{stage.id}</code></p>
      <Button variant="secondary" disabled={payload.stages.length<=1} onClick={removeStage}>{t('structuredRemoveStage')}</Button>
      <Button variant="secondary" disabled={orderIndex<=0} onClick={() => moveStage(-1)}>{t('structuredMoveEarlier')}</Button>
      <Button variant="secondary" disabled={orderIndex<0 || orderIndex>=orderedStages.length-1} onClick={() => moveStage(1)}>{t('structuredMoveLater')}</Button>
      <label>{t('structuredStageTitle')} <input value={stage.title ?? ''} onChange={event => changePayload(next => { next.stages[index].title = event.target.value })} /></label>
      <label>{t('structuredOrder')} <input type="number" min="1" max="9999" value={stage.order ?? ''} onChange={event => changePayload(next => { next.stages[index].order = Number(event.target.value); syncSequentialPrerequisites(next) })} /></label>
      <label>{t('structuredGoal')} <textarea value={stage.goal ?? ''} onChange={event => changePayload(next => { next.stages[index].goal = event.target.value })} /></label>
      <label>{t('structuredHours')} <input type="number" min="0" value={stage.estimatedHours ?? ''} onChange={event => changePayload(next => { next.stages[index].estimatedHours = Number(event.target.value) })} /></label>
      {['videos','optionalVideos'].map(group => <div key={group}><h4>{t(group === 'videos' ? 'structuredRequired' : 'structuredElectives')}</h4>
        <Button variant="secondary" onClick={() => changePayload(next => { next.stages[index][group] ??= []; next.stages[index][group].push({id:`lesson-${crypto.randomUUID()}`,title:t('structuredNewLesson'),youtubeUrl:'',youtubeId:'',channel:'',language:'en',durationMin:0}) })}>{t('structuredAddLesson')}</Button>
        {(stage[group] ?? []).map((video, videoIndex) => <fieldset key={video.id}><legend>{video.id}</legend>
        <label>{t('structuredLessonTitle')} <input value={video.title ?? ''} onChange={event => changePayload(next => { next.stages[index][group][videoIndex].title = event.target.value })} /></label>
        <label>{t('structuredVideoUrl')} <input type="url" value={video.youtubeUrl ?? ''} onChange={event => changePayload(next => { setLessonYoutubeUrl(next.stages[index][group][videoIndex],event.target.value) })} /></label>
        <label>{t('structuredVideoId')} <input value={video.youtubeId ?? ''} onChange={event => changePayload(next => { setLessonYoutubeId(next.stages[index][group][videoIndex],event.target.value) })} /></label>
        <label>{t('structuredChannel')} <input value={video.channel ?? ''} onChange={event => changePayload(next => { next.stages[index][group][videoIndex].channel = event.target.value })} /></label>
        <label>{t('structuredLanguage')} <select value={video.language ?? 'en'} onChange={event => changePayload(next => { next.stages[index][group][videoIndex].language = event.target.value })}><option value="en">{t('structuredEnglish')}</option><option value="ar">{t('structuredArabic')}</option></select></label>
        <label>{t('structuredMinutes')} <input type="number" min="0" value={video.durationMin ?? ''} onChange={event => changePayload(next => { const lesson=next.stages[index][group][videoIndex]; lesson.durationMin = Number(event.target.value); lesson.durationSeconds = lesson.durationMin * 60 })} /></label>
        <label>{t('sharedMapping')} <select value={placements.find(item=>item.stageId===stageId && item.videoId===video.id)?.sharedId ?? ''} onChange={event => { const next=placements.filter(item=>item.stageId!==stageId || item.videoId!==video.id); if(event.target.value) next.push({stageId,videoId:video.id,sharedId:event.target.value}); onPlacements(JSON.stringify(next,null,2)) }}><option value="">{t('sharedNone')}</option>{sharedLessons.map(item=><option key={item.id} value={item.id}>{item.id} · {item.youtube_id}</option>)}</select></label>
        <Button variant="secondary" disabled={videoIndex===0} onClick={() => changePayload(next => { const list=next.stages[index][group]; [list[videoIndex-1],list[videoIndex]]=[list[videoIndex],list[videoIndex-1]] })}>{t('structuredLessonEarlier')}</Button>
        <Button variant="secondary" disabled={videoIndex===(stage[group]?.length ?? 0)-1} onClick={() => changePayload(next => { const list=next.stages[index][group]; [list[videoIndex],list[videoIndex+1]]=[list[videoIndex+1],list[videoIndex]] })}>{t('structuredLessonLater')}</Button>
        <Button variant="secondary" disabled={group==='videos' && stage.videos.length<=1} onClick={() => changePayload(next => { moveLessonGroup(next.stages[index],group,videoIndex) })}>{t(group==='videos'?'structuredMakeOptional':'structuredMakeRequired')}</Button>
        <Button variant="secondary" disabled={group==='videos' && stage.videos.length<=1} onClick={() => changeAll((next,_keys,nextPlacements) => { next.stages[index][group].splice(videoIndex,1); for(let i=nextPlacements.length-1;i>=0;i--) if(nextPlacements[i].stageId===stageId && nextPlacements[i].videoId===video.id) nextPlacements.splice(i,1) })}>{t('structuredRemoveLesson')}</Button>
      </fieldset>)}</div>)}
      {stage.project ? <fieldset><legend>{t('structuredProject')}</legend>
        <label>{t('curriculumName')} <input value={stage.project.title ?? ''} onChange={event => changePayload(next => { next.stages[index].project.title = event.target.value })} /></label>
        <label>{t('curriculumDescription')} <textarea value={stage.project.description ?? ''} onChange={event => changePayload(next => { next.stages[index].project.description = event.target.value })} /></label>
      </fieldset> : null}
      <h4>{t('structuredQuiz')}</h4>
      <Button variant="secondary" onClick={() => changeAll((next,nextKeys) => { const questions=next.stages[index].quiz.questions; const n=questions.length; questions.push({text:t('structuredNewQuestion'),options:[t('structuredNewOption'),t('structuredNewOption')]}); nextKeys.push({stageId,questionIndex:n,answerIndex:0,hasExplanation:false,explanation:null}) })}>{t('structuredAddQuestion')}</Button>
      <label>{t('structuredPassing')} <input type="number" min="0" max="100" value={stage.quiz?.passingScore ?? ''} onChange={event => changePayload(next => { next.stages[index].quiz.passingScore = Number(event.target.value) })} /></label>
      {(stage.quiz?.questions ?? []).map((question, questionIndex) => {
        const key = keys.find(item => item.stageId === stageId && item.questionIndex === questionIndex)
        return <fieldset key={question.id ?? questionIndex}><legend>{t('structuredQuestion')} {questionIndex + 1}</legend>
          <label>{t('structuredQuestionText')} <textarea value={question.text ?? ''} onChange={event => changePayload(next => { next.stages[index].quiz.questions[questionIndex].text = event.target.value })} /></label>
          <Button variant="secondary" disabled={questionIndex===0} onClick={() => moveQuestion(questionIndex,-1)}>{t('structuredQuestionEarlier')}</Button>
          <Button variant="secondary" disabled={questionIndex===stage.quiz.questions.length-1} onClick={() => moveQuestion(questionIndex,1)}>{t('structuredQuestionLater')}</Button>
          <Button variant="secondary" disabled={stage.quiz.questions.length<=1} onClick={() => changeAll((next,nextKeys) => { next.stages[index].quiz.questions.splice(questionIndex,1); for(let i=nextKeys.length-1;i>=0;i--) { const item=nextKeys[i]; if(item.stageId===stageId && item.questionIndex===questionIndex) nextKeys.splice(i,1); else if(item.stageId===stageId && item.questionIndex>questionIndex) item.questionIndex-- } })}>{t('structuredRemoveQuestion')}</Button>
          {(question.options ?? []).map((option, optionIndex) => <div key={optionIndex}><label>{t('structuredOption')} {optionIndex + 1} <input value={option} onChange={event => changePayload(next => { next.stages[index].quiz.questions[questionIndex].options[optionIndex] = event.target.value })} /></label>
            <Button variant="secondary" disabled={!key || optionIndex===0} onClick={() => moveOption(questionIndex,optionIndex,-1)}>{t('structuredOptionEarlier')}</Button>
            <Button variant="secondary" disabled={!key || optionIndex===question.options.length-1} onClick={() => moveOption(questionIndex,optionIndex,1)}>{t('structuredOptionLater')}</Button>
            <Button variant="secondary" disabled={!key || question.options.length<=2 || key.answerIndex===optionIndex} onClick={() => changeAll((next,nextKeys) => { removeQuizOption(next.stages[index].quiz.questions[questionIndex],nextKeys.find(item=>item.stageId===stageId && item.questionIndex===questionIndex),optionIndex) })}>{t('structuredRemoveOption')}</Button></div>)}
          <Button variant="secondary" onClick={() => changePayload(next => { next.stages[index].quiz.questions[questionIndex].options.push(t('structuredNewOption')) })}>{t('structuredAddOption')}</Button>
          <Button variant="secondary" disabled={!key || (question.options?.length ?? 0)<=2 || key.answerIndex===question.options.length-1} onClick={() => changePayload(next => { next.stages[index].quiz.questions[questionIndex].options.pop() })}>{t('structuredRemoveLastOption')}</Button>
          {key && question.options?.length>2 && key.answerIndex===question.options.length-1 ? <p>{t('structuredChooseAnotherAnswer')}</p> : null}
          {key ? <><label>{t('structuredCorrect')} <select value={key.answerIndex} onChange={event => changeKey(questionIndex, item => { item.answerIndex = Number(event.target.value) })}>{(question.options ?? []).map((option, optionIndex) => <option key={optionIndex} value={optionIndex}>{optionIndex + 1} · {option}</option>)}</select></label>
            <label><input type="checkbox" checked={key.hasExplanation} onChange={event => changeKey(questionIndex, item => { item.hasExplanation = event.target.checked; item.explanation = event.target.checked ? (item.explanation ?? '') : null })} /> {t('structuredHasExplanation')}</label>
            {key.hasExplanation ? <label>{t('structuredExplanation')} <textarea value={key.explanation ?? ''} onChange={event => changeKey(questionIndex, item => { item.explanation = event.target.value })} /></label> : null}</> : <p role="alert">{t('structuredMissingKey')}</p>}
        </fieldset>
      })}
    </> : null}
    <Button variant="secondary" onClick={() => setStageId('')}>{t('structuredClose')}</Button>
  </section>
}
