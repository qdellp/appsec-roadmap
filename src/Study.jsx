import { milestones, pointers, preparation, prepFor, prepMinutes, prepStats, prepTime } from './preparation.js'
import { Workshop } from './Workshop.jsx'
import { Icon } from './Navigation.jsx'
import { Diagram } from './Diagram.jsx'
import { useRef, useState } from 'react'
import { files, fileHints } from './samples.js'
import { Lab } from './Labs.jsx'
import { sections, quizResult, asMarkdown, showSetup } from './learning.js'
import { taskResources, CORE, OPTIONAL, ROADMAP_WEEKS } from './course.js'

const diagnostic = [
  [1, 'Linux', 'Что означают права 640 у файла?', 'Владелец читает и пишет, группа читает, у остальных нет доступа.'],
  [3, 'Сети', 'Чем ошибка DNS отличается от HTTP 503?', 'В первом случае имя не удалось разрешить. Во втором HTTP-сервер ответил, что сервис недоступен.'],
  [4, 'Веб', 'Что делает TLS и кто решает, чью заметку можно открыть?', 'TLS защищает канал. Право на конкретную заметку проверяет сервер приложения.'],
  [5, 'Git', 'Чем отличается коммит от pull request?', 'Коммит фиксирует состояние проекта. В PR команда обсуждает изменения между ветками перед объединением.'],
  [6, 'Python', 'Какие длины заголовка проверить при лимите от 1 до 80 символов?', 'Как минимум 0, 1, 80 и 81. Отдельно договорись, как учитывать пробелы.'],
  [8, 'API', 'Как проверить сохранение заметки без браузера?', 'Создать её через TestClient, запросить список и сверить статус, поля и количество записей в отдельной тестовой базе.']
]

const activeIds = new Set(ROADMAP_WEEKS.flatMap(week => week.tasks.map(task => task.id)))
const action = 'px-4 py-2 text-sm border border-current cursor-pointer vdl-invert-hover-light'

export function Start({ week, stats, completed, onOpen, learning, patch, graphic, outline, onSetup }) {
  const answers = learning.diagnostic || {}
  const pace = learning.pace || 12
  const tested = CORE.filter(w => quizResult(w, learning[w.id]).passed)
  const repeat = ROADMAP_WEEKS.filter(w => quizResult(w, learning[w.id]).retry || learning[w.id]?.rating < 2 && learning[w.id]?.rating != null)
  const part = learning[week.id]?.part || 0
  const missing = diagnostic.find(([id]) => answers[id] === false)
  const ready = diagnostic.every(([id]) => id in answers)
  const legacy = Object.keys(completed).filter(id => completed[id] && !activeIds.has(id))
  const extra = stats.moduleStats[4]
  const prep = prepStats(learning)
  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow kicker">Безопасность приложений</div>
          <h1>Junior <em>AppSec</em></h1>
          <p>Практический курс от установки Linux до выпуска сервиса заметок и подготовки к собеседованию.</p>
          <div className="duration">
            <span><Icon name="book"/>{CORE.length} недели</span><span><Icon name="clock"/>{stats.totalHours} ч</span>
            <span>+ {extra.totalHours} ч по ИИ на выбор</span>
          </div>
          <div className="heroActions">
            <button className="ink jump" onClick={()=>onOpen(week.id)}>
              {learning[week.id] || stats.doneTasks || week.id!==1 ? 'Продолжить' : 'Начать с Linux'} <Icon name="arrow"/>
            </button>
            <button onClick={()=>document.getElementById('program').scrollIntoView()}>Программа ↓</button>
          </div>
          {(learning[week.id] || stats.doneTasks>0 || week.id!==1) && <div className="resume">Неделя {week.id} · {learning[week.id]?.section ? sections[learning[week.id].section] : showSetup(week,learning[week.id],completed) ? 'Установка Linux' : week.parts[part].label}</div>}
        </div>
        <div className="blueprint">{graphic}</div>
      </section>
      <section className="progressBox" aria-label="Прогресс основного курса">
        <div>
          <h2>Прогресс курса <b>{stats.overallPercent}%</b></h2>
          <div className="progressline">
            {CORE.map(w => <button key={w.id} title={w.id+' · '+w.title} aria-label={'К неделе '+w.id}
              aria-current={week.id===w.id ? 'step':undefined} onClick={()=>onOpen(w.id)}>
              <span style={{width:stats.weekStats[w.id].percent+'%'}}/>
            </button>)}
          </div>
        </div>
        <div className="startstats">
          <span><b>{stats.doneTasks}<i>/{stats.totalTasks}</i></b>Задания</span>
          <span><b>{tested.length}<i>/{CORE.length}</i></b>Тесты</span>
          <span><b>{stats.doneHours}<i>/{stats.totalHours}</i></b>Часы по плану</span>
        </div>
      </section>
      {repeat.length>0 && <div className="flex items-center flex-wrap gap-2 mt-3 text-sm">Повторить темы
        {repeat.map(w=><button className="underline cursor-pointer" key={w.id} onClick={()=>onOpen(w.id,false,quizResult(w,learning[w.id]).retry ? 2 : 3)}>Нед. {w.id}</button>)}
      </div>}
      {legacy.length > 0 && <p className="mt-4 border-l-2 pl-3">В резервной копии сохраняются отметки прошлой программы ({legacy.length}). Они не закрывают новые задания. Проверь обновлённые критерии. Заметки остались у прежних номеров недель.</p>}
      <div className="overview">
        <section className="catalog" id="program">
          <h2>Программа курса</h2>
          {outline}
        </section>
        <aside className="guides">
          <h2>Перед стартом</h2>
          <button className="setupEntry" onClick={onSetup}><Icon name="layers" size={24}/><span>Установка Linux<small>Windows, macOS и Linux</small></span><Icon name="arrow"/></button>
          <details className="prepIndex">
            <summary><Icon name="book" size={24}/><span>Вводные занятия<small>Пройдено {prep.done} из {prep.total} · {prepTime(prepMinutes)} на все темы</small></span><Icon name="down"/></summary>
            <p>Открывай по мере необходимости. Время подготовки добавляется к основному плану. Ответы сохраняются отдельно от заданий и тестов недели.</p>
            {Object.entries(preparation).map(([key,[title,minutes,,,,,answer]])=>{
              const [id,n] = key.split('.').map(Number)
              const done = learning[id]?.basics?.[n-1] === answer
              return <button key={key} onClick={()=>onOpen(id,false,0,n-1)}>
                <span>{key} · {title}</span><small>{done?'✓':minutes+' мин'}</small>
              </button>
            })}
          </details>
          <details>
            <summary><Icon name="compass" size={24}/><span>Диагностика<small>6 вопросов · 10 минут</small></span><Icon name="down"/></summary>
            <p className="mt-4 max-w-3xl">Сначала ответь вслух, затем раскрой разбор. Выбирай «Могу объяснить», если приведёшь собственный пример. Это подсказка для повторения. Она не меняет отметки курса.</p>
            <div className="mt-4">
              {diagnostic.map(([id, label, question, answer]) => (
                <details key={id} className="py-3 border-t">
                  <summary className="cursor-pointer"><strong>{label}</strong> · {question} {id in answers && (answers[id] ? '✓' : '↺')}</summary>
                  <p className="my-3">{answer}</p>
                  <div className="flex flex-wrap gap-2">
                    {[true, false].map(ok => <button key={String(ok)} aria-pressed={answers[id] === ok}
                      className={action + (answers[id] === ok ? ' bg-[#120902] text-white' : '')}
                      onClick={() => patch({ diagnostic: { ...answers, [id]: ok } })}>
                      {ok ? 'Могу объяснить' : 'Нужно повторить'}
                    </button>)}
                  </div>
                </details>
              ))}
            </div>
            <div className="border-y py-4" aria-live="polite">
              {ready ? <>
                <p className="mb-3">Начни с {missing ? 'первой темы для повторения' : 'контракта API'}. По предыдущим неделям сначала покажи результат без подсказки. Вернись к заданиям, которые пока не получаются.</p>
                <button className={action} onClick={() => onOpen(missing?.[0] ?? 7)}>Открыть неделю {missing?.[0] ?? 7} →</button>
              </> : <>Разобрано вопросов · {Object.keys(answers).length} из {diagnostic.length}</>}
            </div>
          </details>
          <details>
            <summary><Icon name="clock" size={24}/><span>Темп обучения<small>{pace} ч в неделю</small></span><Icon name="down"/></summary>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label>Часов в неделю <select className="border px-2 py-1" value={pace} onChange={event => patch({ pace: Number(event.target.value) })}>
                {[6, 8, 10, 12, 14, 16, 20].map(n => <option key={n}>{n}</option>)}
              </select></label>
              <span aria-live="polite">Осталось по плану ≈ {Math.ceil((stats.totalHours - stats.doneHours) / pace)} нед. без перерывов и факультатива. {prep.remaining>0 && <>Для всех оставшихся вводных занятий добавь {prepTime(prep.remaining)}.</>}</span>
            </div>
            <p className="mt-3 max-w-3xl">Номер недели обозначает учебный блок. Раздели его на несколько занятий. Если нужно, пройди вводные занятия. Открой четыре урока, разбери примеры и выполни задания в разделе практики. Ответь на тест и запиши собственный ответ для интервью. Через неделю ответь на вопрос ещё раз без подсказки.</p>
          </details>
          <details>
            <summary><Icon name="folder" size={24}/><span>Сквозной проект<small>От макета до интервью</small></span><Icon name="down"/></summary>
            <p className="my-3 max-w-3xl">Делай один сервис заметок на локальной машине с вымышленными данными. Веди README с первой версии. Для каждой работы записывай решение, ссылку на результат и ограничение. В уроке 8.4 скачай комплект Notes Lab. В нём собраны сервис, тесты, конфигурация CI и скрипт для локальной модели.</p>
            <div className="flex flex-wrap gap-2">
              {[[7,'Макет'],[8,'API'],[12,'Права'],[13,'Файлы'],[15,'Схема'],[16,'Ревью'],[18,'Trivy'],[19,'CI'],[20,'Отчёты'],[22,'Релиз'],[27,'Кейс'],[28,'Интервью'],[OPTIONAL[0].id,'ИИ по желанию']].map(([id,label]) =>
                <button key={id} className={action} onClick={() => onOpen(id)}>{id} · {label}</button>)}
            </div>
          </details>
        </aside>
      </div>
    </>
  )
}

const examples = {
  1: `mkdir notes-lab
cd notes-lab
printf 'INFO ready\\nERROR empty title\\n' > demo.log
grep 'ERROR' demo.log | wc -l
# Ожидается 1. Добавь вторую строку ERROR и повтори подсчёт.`,
  2: '{"time":"12:30Z","action":"note.read","result":"deny","request_id":"demo-17"}',
  4: 'GET /notes → 200 OK → []\nPOST /notes → 201 Created → {"id":1,"title":"Май"}',
  6: `# test_title.py
def valid_title(text):
    return 1 <= len(text.strip()) <= 80

def test_spaces():
    assert not valid_title("   ")

# В активном venv
# python -m pip install pytest
# python -m pytest -q`,
  7: 'Ввод     title\nХранение id, title, owner_id\nОтвет    id, title\nОшибка   422 → сообщение под полем заголовка',
  8: `# main.py · первый шаг без БД
from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI()

class NoteIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=80)

@app.post("/notes", status_code=201)
def create_note(note: NoteIn):
    saved = {"id": len(notes) + 1, "title": note.title}
    notes.append(saved)
    return saved

notes = []

@app.get("/notes")
def list_notes():
    return notes

# python -m pip install "fastapi[standard]" pytest
# fastapi dev main.py
# Данные в памяти пропадут при перезапуске. Дальше подключим SQLite.`,
  10: 'Предложение для PR\nДобавь пример с апострофом в названии. Тогда тест покажет, что поиск корректно обрабатывает обычные имена вроде О’Коннор и O\'Connor.',
  12: 'Роль             Читать   Менять   Удалять\nВладелец         Да       Да       Да\nДругой участник  Нет      Нет      Нет\nГость            Нет      Нет      Нет\n\nЭто пример политики личных заметок. Общий доступ потребует новых правил.',
  15: 'Событие — потеря изменений при сохранении\nПоследствие — автор теряет работу\nМера — сохранять черновик до подтверждения сервера\nПроверка — при ошибке текст остаётся в форме\nВладелец — команда интерфейса',
  16: '2026-03-10T08:30:00Z → 11:30 для пользователя в UTC+3\nДата отсутствует → «Ещё не менялась»\nСбой сохранения → текст остаётся в форме',
  22: 'Решение — приостановить выпуск\nПричина — нет отчёта о тестах для этой версии\nВладелец — ответственный за релиз\nПересмотр — после получения отчёта для того же коммита',
  27: '# Сервис заметок\n## Задача пользователя и мой вклад\n## Установка и запуск тестов\n## Два решения и их ограничения\n## Схема, требования и результаты CI\n## Что осталось за пределами прототипа',
  28: 'Требование — работа с разработчиками\nПример — комментарий в PR о формате даты и тест отсутствующего значения\nПодтверждение — ссылка на учебный PR\nСледующий шаг — получить внешнее ревью'
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text + '\n'], {type: 'text/plain;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url), 1000)
}

function Samples({ week }) {
  const [copied, setCopied] = useState('')
  const sources = files[week.id]
  if (!examples[week.id] && !sources) return null
  return <section className="samples">
    {examples[week.id] && <details>
      <summary>{week.id === 8 ? 'Первый шаг · Пример без базы' : 'Пример для работы'}</summary>
      <pre>{examples[week.id]}</pre>
    </details>}
    {sources && <>
      <h3>Файлы для практики</h3>
      {fileHints[week.id] && <p>{fileHints[week.id]}</p>}
      {Object.entries(sources).map(([name, text])=><details key={name}>
        <summary>{name}</summary>
        <div className="flex flex-wrap gap-2 py-2">
          <button onClick={()=>download(name,text)}>Скачать файл ↓</button>
          <button onClick={async ()=>{
            try { await navigator.clipboard.writeText(text); setCopied(name) }
            catch {setCopied('manual')}
          }}>{copied===name?'Скопировано':'Копировать'}</button>
        </div>
        {copied==='manual' && <p>Выдели текст примера и скопируй вручную.</p>}
        <pre>{text}</pre>
      </details>)}
    </>}
  </section>
}

function Quiz({week, record, update, go}) {
  const result = quizResult(week, record)
  const answers = record.answers || {}
  return <>
    <div className="sectionTitle"><h2>Проверка знаний</h2><span aria-live="polite">Верно · {result.score} / {result.total}</span></div>
    {week.quiz.map(({prompt, choices, correct, why}, i) => {
      const picked = answers[i]
      return <fieldset className="question" key={i}>
        <legend>{i+1}. {prompt}</legend>
        {choices.map((choice,j)=><button key={j} aria-pressed={picked===j}
          className={picked===j ? j===correct?'right':'wrong' : ''}
          onClick={()=>update({answers:{...answers,[i]:j}})}>
          <span>{'АБВ'[j]}</span>{choice}
        </button>)}
        <div aria-live="polite">
          {picked!=null && <p><b>{picked===correct?'Верно. ':'Попробуй ещё раз. '}</b>{why}</p>}
        </div>
      </fieldset>
    })}
    {result.passed && <p className="hint">Тест пройден. Теперь попробуй объяснить решение своими словами.</p>}
    <div className="row">
      <button onClick={()=>update({answers:{}})} disabled={!result.answered}>Начать тест заново</button>
      <button className="ink" onClick={()=>go(3)}>К интервью →</button>
    </div>
  </>
}

function Interview({week,record,update,onOpen}) {
  return <>
    <div className="sectionTitle"><h2>Вопрос на собеседовании</h2><span>1–2 мин</span></div>
    <p className="lead">{week.question}</p>
    <p>Сначала ответь вслух. Запиши кратко определение, пример из своего проекта и одно ограничение.</p>
    <textarea aria-label="Мой ответ" placeholder="Мой ответ…" rows={5} value={record.speech || ''} onChange={e=>update({speech:e.target.value})}/>
    <details><summary>Сравнить с примером ответа</summary>
      <p>{week.answer}</p>
      <p><strong>Как показать на проекте</strong> · {week.result}</p>
    </details>
    <h3>Оцени свой ответ</h3>
    <div className="row">{['Пока сложно','Объясняю идею','Могу показать'].map((l,i)=>
      <button key={l} aria-pressed={record.rating===i} onClick={()=>update({rating:i})}>{i} · {l}</button>)}</div>
    {record.rating!=null && <p role="status">{record.rating<2 ? 'Тема добавлена в повторение на главной. После тренировки обнови оценку.' : 'Тема освоена по самооценке. Вернись к вопросу через неделю.'}</p>}
    {week.id===28 && <>
      <h3>Пробное интервью · Шесть тем</h3>
      {[4,9,12,15,20,22].map(id=>{
        const item=CORE.find(w=>w.id===id)
        return <details key={id}><summary>{id} · {item.question}</summary><p>{item.answer}</p>
          <button onClick={()=>onOpen(id,false,3)}>Открыть свой ответ →</button></details>
      })}
    </>}
  </>
}

function Reading({items}) {
  return <div className="reading">{items.map(r=>
    <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer">
      <span>{r.title}</span><small>{r.lang} ↗</small>
    </a>)}</div>
}

function MainSource({item, focus}) {
  return <a className="mainSource" href={item.url} target="_blank" rel="noopener noreferrer">
    <span className="sourceMeta"><Icon name="book" size={17}/>{new URL(item.url).hostname.replace(/^www\./,'')} · {item.lang}</span>
    <strong>{item.title.replace(' • ', ' · ')}</strong>
    <span>{focus}</span>
    <span className="sourceAction">Открыть материал ↗</span>
  </a>
}

const systems = {
  windows: {
    name: 'Windows',
    focus: 'Прочитай требования и раздел об установке WSL. Ubuntu запустится внутри Windows, без переразметки диска.',
    instructions: <>
      <p>Если WSL ещё нет, открой PowerShell от имени администратора, выполни команду и перезагрузи компьютер.</p>
      <pre>wsl --install</pre>
      <p>Открой Ubuntu из меню «Пуск». При первом запуске создай имя пользователя и пароль Linux. При вводе пароля символы не отображаются.</p>
      <p>Если WSL уже установлен, начни с проверки. В PowerShell выполни <code>wsl -l -v</code>. Для новой установки ожидай Ubuntu и версию 2. Если Ubuntu отсутствует, следуй разделу о выборе дистрибутива в инструкции Microsoft.</p>
    </>
  },
  mac: {
    name: 'macOS',
    focus: 'В разделе macOS выбери установщик Multipass. Он позволит запустить Ubuntu в отдельной виртуальной машине.',
    instructions: <>
      <p>После установки открой Терминал macOS. Запусти команду и дождись загрузки образа Ubuntu.</p>
      <pre>multipass shell</pre>
      <p>Теперь команды выполняются в Ubuntu. Чтобы выйти, введи <code>exit</code>. Вернуться в ту же среду можно командой выше.</p>
    </>
  },
  linux: {
    name: 'Уже есть Linux',
    focus: 'В Ubuntu посмотри, как APT обновляет список пакетов. Если у тебя другой дистрибутив, используй его менеджер пакетов.',
    instructions: <p>Открой терминал под своей обычной учётной записью. Для упражнений используй домашний каталог. Повторно устанавливать систему не нужно.</p>
  }
}

function Setup({week, record, update, onStart}) {
  const os = record.system || 'windows'
  const system = systems[os]
  const [main,...more] = week.resources.filter(r=>r.setup===os)
  return <section className="setup">
    <p>Для курса нужен терминал Linux. Выбери свою систему и пройди один вариант подготовки.</p>
    <div className="systems" role="group" aria-label="Операционная система">
      {Object.entries(systems).map(([id,s])=><button key={id} aria-pressed={id===os}
        onClick={()=>update({system:id, setup:true})}>{s.name}</button>)}
    </div>
    <MainSource item={main} focus={system.focus}/>
    <button className="skipSetup" onClick={onStart}>Linux уже настроен · К урокам →</button>
    <h3>{os==='linux' ? 'Рабочая среда' : 'Первый запуск'}</h3>
    {system.instructions}
    {more.length>0 && <Reading items={more}/>}
    <div className="try">
      <h3>Проверь терминал Linux</h3>
      <p>Введи команды по очереди внутри Linux. На Windows для этого открой окно Ubuntu.</p>
      <pre>{'uname -s\nwhoami\ncd ~\npwd\ncommand -v bash grep wc'}</pre>
      <p>В выводе должны быть <code>Linux</code>, имя обычного пользователя, путь к домашней папке и три пути к программам. Если чего-то не хватает, вернись к инструкции выше и проверь, в каком терминале работаешь.</p>
      <button className="ink" onClick={onStart}>Перейти к уроку 1 · Каталог →</button>
    </div>
  </section>
}

function LessonSources({week, index}) {
  const [main,...more] = taskResources(week,index)
  const russian = main.lang === 'EN' && more.find(r=>r.lang==='RU')
  const rest = more.filter(r=>r!==russian)
  return <section className="lessonSources" aria-label="Материалы урока">
    <MainSource item={main} focus={main.focus[index+1]}/>
    {week.id===6 && index===0 && <p className="pointer">{pointers['6.1']}</p>}
    {russian && <div className="ruSupport"><b>По теме на русском</b><Reading items={[russian]}/></div>}
    {!!rest.length && <>
      <h3>Дополнительно</h3>
      <Reading items={rest.slice(0,2)}/>
      {rest.length>2 && <details><summary>Ещё материалов · {rest.length-2}</summary><Reading items={rest.slice(2)}/></details>}
    </>}
  </section>
}

function Preparation({week, index, record, update}) {
  const row = prepFor(week,index)
  const picked = record.basics?.[index]
  const [expanded,setExpanded] = useState(()=>row && picked!==row[6])
  if (!row) return null
  const [title,minutes,body,example,prompt,answers,correct,why] = row
  return <section className="prepBox" aria-label="Вводное занятие">
    <button className="prepTitle" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      <span><small>Подготовка · {minutes} мин {picked===correct?'· Пройдено ✓':'· По желанию'}</small>
        <strong>{title}</strong></span><Icon name="down" size={20}/>
    </button>
    {expanded && <div className="prepBody">
      <p>{body}</p><pre>{example}</pre>
      <fieldset className="question">
        <legend>{prompt}</legend>
        {answers.map((answer,n)=><button key={answer} aria-pressed={picked===n}
          className={picked===n ? n===correct?'right':'wrong' : ''}
          onClick={()=>update({basics:{...record.basics,[index]:n}})}>{answer}</button>)}
      </fieldset>
      <div aria-live="polite">
        {picked!=null && <p><b>{picked===correct?'Верно. ':'Попробуй ещё раз. '}</b>{why}</p>}
      </div>
    </div>}
  </section>
}

export function Classroom({week, record, update, completed, toggle, toggleAll, onOpen, notes, onNote, saved, connected, warning}) {
  const section = record.section ?? 0
  const index = record.part ?? 0
  const part = week.parts[index]
  const task = week.tasks[index]
  const allDone = week.tasks.every(t=>completed[t.id])
  const top = useRef(null)
  const lessons = useRef(null)
  const change = (patch) => {
    update(patch)
    requestAnimationFrame(()=>{
      const target = patch.part != null ? lessons.current : top.current
      if (target && (patch.part != null || target.getBoundingClientRect().top < 0)) target.scrollIntoView({block:'start'})
      target?.focus({preventScroll:true})
    })
  }
  const go = section => change({section})
  const setup = showSetup(week,record,completed)
  const step = part => change({part,section:0,...(week.id===1 ? {setup:false} : {})})
  const docs = week.resources.filter(r=>!r.setup)
  return <div className="classroom" ref={top} tabIndex={-1}>
    {!(section===0 && setup) &&
    <nav aria-label="Разделы недели" className="studyNav">
      {sections.map((name,i)=><button key={name} onClick={()=>go(i)} aria-pressed={section===i}>
        {name}{i===2 && quizResult(week,record).passed?' ✓':''}
      </button>)}
    </nav>}
    {warning && <p role="alert">{warning}</p>}
    <div key={section} className="page">
      {section===0 && setup && <Setup {...{week,record,update}} onStart={()=>step(0)}/>}
      {section===0 && !setup && <>
        {week.id===1 && <button className="backSetup" onClick={()=>change({setup:true})}>← Установка и настройка Linux</button>}
        <div className="milestone"><strong>К началу недели</strong><p>{milestones[week.id][0]}</p></div>
        <div className="lessonMap" ref={lessons} tabIndex={-1}>
          <div className="eyebrow">Уроки недели</div>
          <nav className="steps" aria-label="Карта четырёх уроков">
          {week.parts.map((p,i)=><button key={i} onClick={()=>step(i)} aria-pressed={i===index}>
            <span>0{i+1}{completed[week.tasks[i].id]?' ✓':''}</span>{p.label}
            {prepFor(week,i) && <small>{record.basics?.[i]===prepFor(week,i)[6]?'Вводная ✓':'Вводная · '+prepFor(week,i)[1]+' мин'}</small>}
          </button>)}
          </nav>
        </div>
        <div key={index} className="proseBlock" aria-live="polite">
          <div className="eyebrow">Урок {index+1} из 4 · {task.hours} ч с практикой</div>
          <h2>{part.label}</h2>
          <p>{part.brief}</p>
          <LessonSources week={week} index={index}/>
          <Preparation {...{week,index,record,update}}/>
          {!(week.id===6 && index===0) && pointers[week.id+'.'+(index+1)] && <p className="pointer">{pointers[week.id+'.'+(index+1)]}</p>}
          <details className="extraExplanation"><summary>Подробнее об уроке</summary><p>{part.body}</p></details>
          <Diagram id={week.id}/>
          <div className="hint"><b><Icon name="book"/>Разбор на примере</b><p>{part.worked}</p></div>
          <Workshop week={week} index={index}/>
          <div className="try"><h3>Попробуй сам</h3><p>{task.text}</p>
          <label className="tick"><input type="checkbox" checked={!!completed[task.id]} onChange={()=>toggle(task.id)}/>Задание выполнено</label></div>
          <details><summary>Контекст недели</summary><h3>{week.lead}</h3><p>{week.lesson}</p></details>
        </div>
        <Samples week={week}/>
        {index===3 && <div className="milestone"><strong>Перед переходом дальше</strong><p>{milestones[week.id][1]}</p></div>}
        <div className="row between">
          <button disabled={index===0} onClick={()=>step(index-1)}>← Назад</button>
          <button className="ink" onClick={()=>index===3 ? go(1) : step(index+1)}>
            {index===3?'К практике':week.parts[index+1].label} →</button>
        </div>
      </>}
      {section===1 && <>
        <div className="sectionTitle"><h2>Практика недели</h2>
          <button onClick={()=>toggleAll(week)}>{allDone?'Снять все отметки':'Отметить все'}</button></div>
        <Lab week={week}/>
        {week.tasks.map((t,i)=><section className="task" key={t.id}>
          <div className="row between"><button onClick={()=>step(i)}>0{i+1} / {week.parts[i].label} ↗</button><small>{t.hours} ч</small></div>
          <label className="tick"><input type="checkbox" checked={!!completed[t.id]} onChange={()=>toggle(t.id)}/>{t.text}</label>
          <Reading items={taskResources(week,i).slice(0,1)}/>
          <Workshop week={week} index={i}/>
          <details><summary>Подсказка</summary><p>{week.parts[i].worked}</p></details>
        </section>)}
        <Samples week={week}/>
        <div className="hint"><b>Что показать в конце недели</b><p>{week.result}</p></div>
        <div className="milestone"><strong>Перед переходом дальше</strong><p>{milestones[week.id][1]}</p></div>
        <div className="row"><button onClick={()=>go(5)}>Записать результат</button><button className="ink" onClick={()=>go(2)}>Пройти тест →</button></div>
      </>}
      {section===2 && <Quiz {...{week,record,update,go}}/>}
      {section===3 && <Interview {...{week,record,update,onOpen}}/>}
      {section===4 && <>
        <h2>Как изучать тему</h2><p>{week.reading}</p>
        {week.id===1 && <><h3>Подготовка Linux</h3><Reading items={week.resources.filter(r=>r.setup)}/></>}
        <h3>Уроки на русском</h3>
        <div className="reading">{week.parts.map((p,i)=><button key={i} onClick={()=>step(i)}>0{i+1} · {p.label} →</button>)}</div>
        <h3>Внешние материалы</h3><p className="auditDate">Материалы обновлены 15 декабря 2026 года. Для чтения нужен интернет.</p><Reading items={docs}/>
        <Samples week={week}/>
      </>}
      {section===5 && <>
        <div className="sectionTitle"><h2>Заметки по неделе</h2><span>{warning?'Проверь сохранение':saved?'Сохранено локально':connected?'Автосохранение и Gist':'На этом устройстве'}</span></div>
        <p>{week.result}</p>
        <textarea rows={9} aria-label="Заметки по неделе" placeholder="Что получилось? Где результат? Что надо повторить?" value={notes} onChange={e=>onNote(week.id,e.target.value)}/>
        <p className="text-sm">Не записывай секреты, личные данные и рабочие материалы. При включённой синхронизации ответы и заметки попадут в Gist.</p>
        <button className="ink" onClick={()=>download('week-'+week.id+'.md',asMarkdown(week,notes,record,completed))}>Скачать конспект с заметками ↓</button>
      </>}
    </div>
  </div>
}
