import { prepFor, milestones, pointers } from './preparation.js'
import { workshop, setupLab } from './workshops.js'
import { ROADMAP_WEEKS, taskResources } from './course.js'

export const sections = ['Уроки', 'Практика', 'Тест', 'Интервью', 'Материалы', 'Заметки']

export function quizResult(week, record = {}) {
  const answers = record.answers || {}
  let score = 0, answered = 0
  week.quiz.forEach((question, i) => {
    if (answers[i] === question.correct) score++
    if (Number.isInteger(answers[i])) answered++
  })
  return { score, answered, total: week.quiz.length, passed: score === week.quiz.length, retry: score < answered }
}

// The setup screen is independent of task credit and the four saved lesson indices.
export function showSetup(week, record = {}, completed = {}) {
  if (week.id !== 1) return false
  return record.setup ?? (record.part == null && !week.tasks.some(task => completed[task.id]))
}

// Reject unknown indices and malformed free text when restoring a local or synced copy.
export function readLearning(value) {
  const result = {}
  if (!value || typeof value !== 'object') return result
  const picks = (input, valid) => Object.fromEntries(Object.entries(input || {}).filter(([i,v])=>valid(i,v)))
  if ([6,8,10,12,14,16,20].includes(value.pace)) result.pace = value.pace
  if (value.diagnostic) result.diagnostic = picks(value.diagnostic, (key,v)=>[1,3,4,5,6,8].includes(+key) && typeof v === 'boolean')
  for (const w of ROADMAP_WEEKS) {
    const row = value[w.id]
    if (!row || typeof row !== 'object') continue
    result[w.id] = {
      ...(w.id===1 && typeof row.setup==='boolean' ? {setup:row.setup} : {}),
      ...(w.id===1 && ['windows','mac','linux'].includes(row.system) ? {system:row.system} : {}),
      ...(row.basics && typeof row.basics === 'object' ? {
        basics: picks(row.basics, (i,v) => /^[0-3]$/.test(i) && Number.isInteger(v) && !!prepFor(w,+i)?.[5][v])
      } : {}),
      part: Number.isInteger(row.part) && w.parts[row.part] ? row.part : 0,
      section: Number.isInteger(row.section) && sections[row.section] ? row.section : 0,
      answers: picks(row.answers, (i,v) => Number.isInteger(v) && !!w.quiz[i]?.choices[v]),
      speech: typeof row.speech === 'string' ? row.speech : '',
      rating: [0,1,2].includes(row.rating) ? row.rating : null,
    }
  }
  return result
}

export function asMarkdown(week, notes, record, completed) {
  const score = quizResult(week,record)
  return [
    '# Неделя ' + week.id + ' · ' + week.title, week.goal,
    '## К началу недели', milestones[week.id][0],
    ...(week.tasks.some((_,i)=>workshop(week,i)?.kit) ?
      ['## Notes Lab', 'Скачай ZIP в уроке и открой каталог notes-lab.', '```bash\n' + setupLab + '\n```'] : []),
    ...week.tasks.map((t, i) => {
      const lab = workshop(week,i)
      const intro = prepFor(week,i)
      const tip = pointers[week.id+'.'+(i+1)]
      const [source] = taskResources(week,i)
      return [
        '## ' + week.parts[i].label, week.parts[i].brief,
        '[' + source.title + '](' + source.url + ') · ' + source.lang,
        source.focus[i+1],
        ...(intro ? ['### Подготовка · ' + intro[0] + ' · ' + intro[1] + ' мин',intro[2],
          '```\n' + intro[3] + '\n```', intro[4], intro[5].map(x=>'- '+x).join('\n'),
          'Ответ — ' + intro[5][intro[6]] + '. ' + intro[7]] : []),
        ...(tip ? [tip] : []),
        week.parts[i].body, week.parts[i].worked,
        ...(lab ? ['### Практикум · ' + lab.title, lab.instructions,
          ...(lab.command ? ['```bash\n' + lab.command + '\n```'] : []), lab.expected] : []),
        '- [' + (completed[t.id] ? 'x' : ' ') + '] ' + t.text,
      ].join('\n\n')
    }),
    '## Критерий готовности', week.result, milestones[week.id][1],
    '## Мои заметки', notes || '—',
    '## Самопроверка', 'Верных ответов ' + score.score + ' из ' + score.total,
    week.question, record.speech || '—',
    '## Материалы', ...week.resources.map(r => '- [' + r.title + '](' + r.url + ')')
  ].join('\n\n')
}
