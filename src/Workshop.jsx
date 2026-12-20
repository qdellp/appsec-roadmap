import { files as examples } from './samples.js'
import { useState } from 'react'
import { strToU8, zipSync } from 'fflate'
import { workshop, setupLab } from './workshops.js'
import { reportSummary } from './report.js'

const files = import.meta.glob(['./practice/*.{py,txt,yml,yaml,sh,md,html}', './practice/Dockerfile', './practice/iac/*.yaml'], { eager: true, query: '?raw', import: 'default' })
const names = { 'ignore.txt': '.gitignore', 'dockerignore.txt': '.dockerignore', 'workflow.yml': '.github/workflows/checks.yml' }

function downloadKit() {
  const shared = {
    'titles.py': examples[6]['titles.py'],
    'test_titles.py': examples[6]['test_titles.py'],
    ...examples[12], ...examples[14]
  }
  const sources = Object.entries(files).map(([path, text]) => {
    const name = path.slice('./practice/'.length)
    return ['notes-lab/' + (names[name] || name), strToU8(text)]
  })
  for (const [name,text] of Object.entries(shared)) {
    sources.push(['notes-lab/' + name, strToU8(text)])
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([zipSync(Object.fromEntries(sources))], {type:'application/zip'}))
  link.download = 'notes-lab.zip'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

function Report({kind}) {
  const [message,setMessage] = useState('')
  async function check(event) {
    const file = event.target.files[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) return setMessage('Выбери JSON до 5 МБ.')
    try {
      setMessage(reportSummary(kind, JSON.parse(await file.text())))
    } catch {
      setMessage('Не получилось прочитать этот отчёт. Проверь инструмент и формат JSON.')
    }
  }
  return <div className="labReport">
    <label>Разбор JSON из {kind}
      <input type="file" accept=".json,application/json" onChange={check}/>
    </label>
    <small>Только отчёт из учебного комплекта. Файл остаётся в браузере и не попадает в заметки.</small>
    <output>{message}</output>
  </div>
}

export function Workshop({week,index}) {
  const lab = workshop(week,index)
  if (!lab) return null
  return <section className="workshop">
    <div className="eyebrow">Практикум · {week.id}.{index+1}</div>
    <h3>{lab.title}</h3>
    {lab.kit && <>
      <button className="labZip" onClick={downloadKit}>Скачать Notes Lab · ZIP ↓</button>
      <details open={week.id===8}>
        <summary>Первый запуск комплекта</summary>
        <p>Распакуй один раз в отдельный каталог. В Ubuntu или WSL открой папку notes-lab с файлом main.py. Используй Python 3.12. Не публикуй сервис и не загружай личные данные.</p>
        <pre>{setupLab}</pre>
        <p>В новом терминале снова активируй окружение. Для недель 18–22 установи инструменты через bash tools.sh на Linux x86_64. Подробности в README.md.</p>
      </details>
    </>}
    <p>{lab.instructions}</p>
    {lab.command && <pre>{lab.command}</pre>}
    <div className="labExpected"><strong>Как проверить результат</strong><p>{lab.expected}</p></div>
    {week.id===20 && index<3 && <Report kind={index===1?'Trivy':'Bandit'}/>}
  </section>
}
