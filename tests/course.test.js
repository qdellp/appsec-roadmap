import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CORE, OPTIONAL, ROADMAP_WEEKS, calculateProgress, routeFor, taskResources } from '../src/course.js'

const complete = weeks => Object.fromEntries(weeks.flatMap(week => week.tasks.map(task => [task.id, true])))

test('Маршруты сохраняют нумерацию недель и не дублируют блоки', () => {
  assert.deepEqual(CORE.map(week => week.id), [...Array.from({ length: 22 }, (_, i) => i + 1), 27, 28])
  assert.deepEqual(OPTIONAL.map(week => week.id), [23, 24, 25, 26])
  for (const week of ROADMAP_WEEKS) assert.ok(routeFor(week).includes(week))
  assert.equal(ROADMAP_WEEKS.length, 28)
})

test('У каждого задания есть время и хотя бы один тематический источник', () => {
  const ids = new Set()
  for (const week of ROADMAP_WEEKS) {
    for (const text of [week.lesson, week.goal, week.result, week.question, week.answer]) assert.ok(text.trim())
    assert.ok(week.hoursTheory > 0 && week.hoursPractice > 0)
    assert.equal(week.tasks.length, 4)
    week.tasks.forEach((task, index) => {
      assert.ok(task.hours > 0 && task.text.trim())
      assert.ok(!ids.has(task.id))
      ids.add(task.id)
      assert.ok(taskResources(week, index).length, task.id)
    })
    for (const resource of week.resources) {
      assert.equal(new URL(resource.url).protocol, 'https:')
      assert.ok(['RU', 'EN'].includes(resource.lang))
      assert.ok(resource.tasks.every(n => week.tasks[n - 1]))
    }
  }
  assert.equal(ids.size, 112)
})

test('Факультатив не влияет на основной прогресс', () => {
  const onlyExtra = calculateProgress(complete(OPTIONAL))
  assert.equal(onlyExtra.doneTasks, 0)
  assert.equal(onlyExtra.doneHours, 0)
  assert.equal(onlyExtra.completedWeeksCount, 0)
  assert.equal(onlyExtra.moduleStats[4].doneHours, 51)
  assert.equal(onlyExtra.moduleStats[4].percent, 100)
  const core = calculateProgress(complete(CORE))
  assert.equal(core.doneTasks, 96)
  assert.equal(core.doneHours, 309)
  assert.equal(core.completedWeeksCount, 24)
  assert.equal(core.overallPercent, 100)
  assert.equal(core.fullPercent, 86)
  assert.equal(calculateProgress(complete(ROADMAP_WEEKS)).fullPercent, 100)
})

test('Старая отметка не закрывает новое задание с другим содержанием', () => {
  const input = { 'w1-t1': true, 'w9-t1': true, 'w1-t2': false }
  const stats = calculateProgress(input)
  assert.equal(stats.doneTasks, 1)
  assert.equal(stats.weekStats[1].status, 'in_progress')
  assert.equal(stats.weekStats[9].status, 'todo')
  assert.equal(input['w9-t1'], true)
})

import { readLearning, quizResult, asMarkdown } from '../src/learning.js'
import { files } from '../src/samples.js'

test('Каждое задание имеет отдельный урок, разбор и вопрос на неделю', () => {
  const prompts = new Set()
  for (const w of ROADMAP_WEEKS) {
    assert.equal(w.parts.length, w.tasks.length)
    assert.ok(w.lead && w.reading)
    assert.ok(!!w.resources.find(r=>!r.intro))
    for (const part of w.parts) {
      assert.ok(part.label && part.body.length > 100 && part.worked.length > 60)
    }
    assert.ok(w.quiz.length >= 2)
    for (const q of w.quiz) {
      assert.ok(!prompts.has(q.prompt))
      prompts.add(q.prompt)
      assert.equal(new Set(q.choices).size, 3)
      assert.ok(q.choices[q.correct] && q.why)
    }
  }
  assert.equal(prompts.size,64)
})

test('Оценка теста и повторение учитывают исправленные ответы', () => {
  for (const w of ROADMAP_WEEKS) {
    const answers = w.quiz.map(q => q.correct)
    assert.equal(quizResult(w).answered, 0)
    assert.equal(quizResult(w, {answers}).passed, true)
    answers[0] = (answers[0] + 1) % 3
    assert.equal(quizResult(w, {answers}).retry, true)
    assert.equal(quizResult(w, {answers}).passed, false)
  }
})

test('Старый JSON, некорректные индексы, ответы, заметки и файлы для проекта', () => {
  assert.deepEqual(readLearning(undefined), {})
  const restored = readLearning({1:{section:55,part:88,answers:{0:1,1:7},speech:'Пробный ответ',rating:0}})
  assert.deepEqual(restored[1], {section:0,part:0,answers:{0:1},speech:'Пробный ответ',rating:0})
  assert.deepEqual(readLearning(JSON.parse(JSON.stringify(restored))),restored)
  const md = asMarkdown(CORE[0],'Моя заметка',restored[1],complete(CORE))
  for (const s of ['Пробный ответ','Моя заметка','[x]','Каталог']) assert.ok(md.includes(s))
  for (const name of ['main.py','test_main.py','requirements.txt']) assert.ok(files[8][name])
})

import { showSetup } from '../src/learning.js'

test('У каждого урока есть один открытый основной материал и ориентир для чтения', () => {
  for (const w of ROADMAP_WEEKS) {
    const markdown = asMarkdown(w,'',{}, {})
    assert.equal(new Set(w.resources.map(r=>r.url)).size,w.resources.length)
    w.parts.forEach((part,i)=>{
      const items = taskResources(w,i)
      assert.ok(part.brief.length > 40 && part.brief.length <= 180)
      assert.equal(items.filter(r=>r.focus?.[i+1]).length,1,part.label)
      const [main] = items
      assert.ok(main.focus[i+1].length>35)
      assert.ok(markdown.includes(main.focus[i+1]))
      assert.ok(!items.some(r=>r.setup))
    })
    for (const r of w.resources) {
      assert.ok(r.tasks.length || r.setup)
      for (const id of Object.keys(r.focus || {})) assert.ok(r.tasks.includes(+id))
    }
  }
})

test('Установка Linux предшествует первому уроку и сохраняет старый прогресс', () => {
  const linux = CORE[0]
  assert.equal(showSetup(linux), true)
  assert.equal(showSetup(CORE[1]), false)
  assert.equal(showSetup(linux,{}, {'w1-t1':true}),false)
  assert.equal(showSetup(linux,readLearning({1:{part:2}})[1]),false)
  for (const system of ['windows','mac','linux']) {
    assert.ok(linux.resources.some(r=>r.setup===system))
    const record = readLearning({1:{system,setup:true}})[1]
    assert.equal(record.system,system)
    assert.equal(showSetup(linux,record),true)
    assert.equal(showSetup(linux,{...record,setup:false}),false)
  }
  assert.equal(readLearning({1:{system:'invalid'}})[1].system,undefined)
})

import { workshops, workshop } from '../src/workshops.js'
import { reportSummary } from '../src/report.js'

test('Практикумы привязаны к занятиям и доступны в конспекте', () => {
  for (const key of Object.keys(workshops)) {
    const [id, n] = key.split('.').map(Number)
    const w = ROADMAP_WEEKS.find(item => item.id === id)
    assert.ok(w.tasks[n-1])
    const lab = workshop(w,n-1)
    const md = asMarkdown(w,'',{}, {})
    for (const s of [lab.title,lab.instructions,lab.expected,lab.command]) assert.ok(md.includes(s),key)
  }
  for (const id of [3,13,18,19,20,21,22,23,24,25,26]) {
    const w = ROADMAP_WEEKS.find(item => item.id === id)
    assert.ok(w.tasks.some(t=>t.id.includes('-lab-')))
  }
  assert.equal(calculateProgress({'w20-v2-1':true,'w13-v2-2':true}).doneTasks,0)
})

test('Разбор отчётов различает ошибку, неверную область и результат', () => {
  const b = {errors:[],metrics:{'./review.py':{}},results:[{test_id:'B101',filename:'./review.py'}]}
  assert.match(reportSummary('Bandit',b),/· 1/)
  assert.match(reportSummary('Bandit',{...b,errors:[{}]}),/ошибки/)
  assert.throws(()=>reportSummary('Bandit',{...b,metrics:{}}))
  assert.match(reportSummary('Trivy',{Results:[]}),/Нет результата/)
  const pip = {Type:'pip',Target:'requirements.txt'}
  assert.match(reportSummary('Trivy',{Results:[pip]}),/· 0/)
  assert.match(reportSummary('Trivy',{Results:[{...pip,Vulnerabilities:[{},{}]}]}),/· 2/)
})

import { preparation, prepFor, prepMinutes, prepStats, milestones } from '../src/preparation.js'

test('У всех недель есть вход и критерий перехода, у основных уроков есть материал на русском', () => {
  for (const w of ROADMAP_WEEKS) {
    assert.equal(milestones[w.id].length,2)
    if (!w.optional) w.parts.forEach((_,i) => {
      assert.ok(taskResources(w,i).some(r => r.lang === 'RU'), w.id + '.' + (i+1))
    })
  }
  for (const [id,n,domain] of [[2,1,'swcarpentry.github.io'],[8,2,'docs.python.org'],[12,1,'fastapi.tiangolo.com']]) {
    assert.equal(new URL(taskResources(ROADMAP_WEEKS[id-1],n-1)[0].url).hostname,domain)
  }
})

test('У вводных занятий отдельные ответы и время, конспект содержит пример и объяснение', () => {
  const saved = {}
  let total = 0
  for (const week of ROADMAP_WEEKS) {
    const md = asMarkdown(week,'',{}, {})
    const basics = {}
    week.parts.forEach((_,i)=>{
      const row = prepFor(week,i)
      if (!row) return
      const [title,minutes,body,code,prompt,answers,correct,why] = row
      for (const item of [title,body,code,prompt,why]) assert.ok(item && md.includes(item))
      assert.equal(new Set(answers).size,3)
      assert.ok(answers[correct])
      assert.ok(minutes>0)
      total+=minutes
      basics[i]=correct
    })
    saved[week.id]={basics}
  }
  const restored = readLearning(JSON.parse(JSON.stringify(saved)))
  assert.equal(prepMinutes,total)
  assert.equal(prepStats(restored).done,Object.keys(preparation).length)
  assert.equal(prepStats(restored).remaining,0)
  assert.equal(prepStats({}).remaining,total)
  assert.deepEqual(readLearning({6:{basics:{0:7,1:0,3:1,'-1':2}}})[6].basics,{1:0})
  assert.equal(quizResult(CORE[5],restored[6]).answered,0)
})
