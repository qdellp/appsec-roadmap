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
