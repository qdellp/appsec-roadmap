import { useState } from 'react'
import { CORE, OPTIONAL, ROADMAP_WEEKS } from './course.js'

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

export function Start({ week, stats, completed, onOpen }) {
  const [answers, setAnswers] = useState({})
  const [pace, setPace] = useState(12)
  const missing = diagnostic.find(([id]) => answers[id] === false)
  const ready = diagnostic.every(([id]) => id in answers)
  const legacy = Object.keys(completed).filter(id => completed[id] && !activeIds.has(id))
  const extra = stats.moduleStats[4]
  return (
    <section className="border-b py-5 text-[15px] leading-relaxed">
      <div className="flex flex-wrap gap-4 justify-between items-center">
        <div>
          <h2 className="text-xl tracking-tight font-medium">Junior AppSec · {CORE.length} недели · {stats.totalHours} ч</h2>
          <p>Недели 1–22 и 27–28. Блок ИИ на неделях 23–26 можно пройти отдельно ({extra.totalHours} ч).</p>
        </div>
        <button className="bg-[#120902] text-[#f7f4ef] px-5 py-3 cursor-pointer" onClick={() => onOpen(week.id)}>
          К занятию · Неделя {week.id} →
        </button>
      </div>
      {legacy.length > 0 && <p className="mt-4 border-l-2 pl-3">В резервной копии сохраняются отметки прошлой программы ({legacy.length}). Они не закрывают новые задания. Проверь обновлённые критерии. Заметки остались у прежних номеров недель.</p>}
      <details className="mt-4 group">
        <summary className="cursor-pointer font-medium underline underline-offset-4">С чего начать · Диагностика на 10 минут и выбор темпа</summary>
        <p className="mt-4 max-w-3xl">Сначала ответь вслух, затем раскрой разбор. Выбирай «Могу объяснить», если приведёшь собственный пример. Это подсказка для повторения. Она не меняет отметки курса.</p>
        <div className="grid md:grid-cols-2 gap-x-8 mt-4">
          {diagnostic.map(([id, label, question, answer]) => (
            <details key={id} className="py-3 border-t">
              <summary className="cursor-pointer"><strong>{label}</strong> · {question} {id in answers && (answers[id] ? '✓' : '↺')}</summary>
              <p className="my-3">{answer}</p>
              <div className="flex flex-wrap gap-2">
                {[true, false].map(ok => <button key={String(ok)} aria-pressed={answers[id] === ok}
                  className={action + (answers[id] === ok ? ' bg-[#120902] text-white' : '')}
                  onClick={() => setAnswers(prev => ({ ...prev, [id]: ok }))}>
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
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label>Часов в неделю <select className="border px-2 py-1" value={pace} onChange={event => setPace(Number(event.target.value))}>
            {[6, 8, 10, 12, 14, 16, 20].map(n => <option key={n}>{n}</option>)}
          </select></label>
          <span aria-live="polite">Осталось по плану ≈ {Math.ceil((stats.totalHours - stats.doneHours) / pace)} нед. без перерывов и факультатива.</span>
        </div>
        <p className="mt-3 max-w-3xl">Номер недели обозначает учебный блок. Раздели его на несколько занятий. Сначала прочитай конспект, затем выполни задание по ссылке и сохрани результат. Через неделю ответь на вопрос ещё раз без подсказки.</p>
      </details>
      <details className="mt-3">
        <summary className="cursor-pointer">Сквозной проект · От макета до интервью</summary>
        <p className="my-3 max-w-3xl">Делай один сервис заметок на локальной машине с вымышленными данными. Веди README с первой версии. Для каждой работы записывай решение, ссылку на результат и ограничение. Отделяй проектные решения от того, что проверено на практике.</p>
        <div className="flex flex-wrap gap-2">
          {[[7,'Макет'],[8,'API'],[12,'Права'],[15,'Схема'],[16,'Ревью'],[19,'CI'],[22,'Релиз'],[27,'Кейс'],[28,'Интервью'],[OPTIONAL[0].id,'ИИ по желанию']].map(([id,label]) =>
            <button key={id} className={action} onClick={() => onOpen(id)}>{id} · {label}</button>)}
        </div>
      </details>
    </section>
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
    return note

# python -m pip install "fastapi[standard]" pytest
# fastapi dev main.py
# Следующий шаг — сохранить запись и вернуть id.`,
  10: 'Предложение для PR\nДобавь пример с апострофом в названии. Тогда тест покажет, что поиск корректно обрабатывает обычные имена вроде О’Коннор и O\'Connor.',
  12: 'Роль             Читать   Менять   Удалять\nВладелец         Да       Да       Да\nДругой участник  Нет      Нет      Нет\nГость            Нет      Нет      Нет\n\nЭто пример политики личных заметок. Общий доступ потребует новых правил.',
  15: 'Событие — потеря изменений при сохранении\nПоследствие — автор теряет работу\nМера — сохранять черновик до подтверждения сервера\nПроверка — при ошибке текст остаётся в форме\nВладелец — команда интерфейса',
  16: '2026-03-10T08:30:00Z → 11:30 для пользователя в UTC+3\nДата отсутствует → «Ещё не менялась»\nСбой сохранения → текст остаётся в форме',
  20: 'A · сборка 17 · пакет demo-lib 1.0 · отчёт сборки\nB · сборка 17 · пакет demo-lib 1.0 · повтор от команды\nC · сборка неизвестна · пакет demo-ui · версия неизвестна',
  22: 'Решение — приостановить выпуск\nПричина — нет отчёта о тестах для этой версии\nВладелец — ответственный за релиз\nПересмотр — после получения отчёта для того же коммита',
  27: '# Сервис заметок\n## Задача пользователя и мой вклад\n## Установка и запуск тестов\n## Два решения и их ограничения\n## Схема, требования и результаты CI\n## Что осталось за пределами прототипа',
  28: 'Требование — работа с разработчиками\nПример — комментарий в PR о формате даты и тест отсутствующего значения\nПодтверждение — ссылка на учебный PR\nСледующий шаг — получить внешнее ревью'
}

export function Lesson({ week }) {
  return (
    <div className="py-5 border-b leading-relaxed text-[15px]">
      <h2 className="font-bold uppercase text-sm mb-2">Коротко о теме</h2>
      <p className="max-w-3xl">{week.lesson}</p>
      {examples[week.id] && <details className="mt-3">
        <summary className="cursor-pointer underline underline-offset-4">Открыть пример</summary>
        <pre className="p-4 mt-3 bg-[#e3ddd5]/50 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm">{examples[week.id]}</pre>
      </details>}
    </div>
  )
}

const practice = {
  4: {
    prompt: 'Сервису нужно проверить автора пакета обновлений. Проверять должны многие команды, выпускать обновления может только поставщик. Что выбрать?',
    choices: ['Хеш в том же архиве', 'Подпись и доверенный открытый ключ', 'Base64'],
    correct: 1,
    why: 'Поставщик подписывает пакет закрытым ключом. Команды могут проверить подпись открытым ключом, полученным по доверенному каналу.'
  },
  8: {
    prompt: 'После отправки пустого заголовка приложение вернуло ожидаемый статус 422. Что ещё проверить для контракта заметок?',
    choices: ['Число записей не изменилось', 'Вырос номер версии API', 'Изменился порядок сортировки'],
    correct: 0,
    why: 'Код статуса описывает ответ. Отдельная проверка состояния подтверждает, что запись не создалась.'
  },
  9: {
    prompt: 'Команде нужен проверяемый критерий для приёмки API. Где искать формулировку требования к приложению?',
    choices: ['В списке зависимостей', 'В обзоре рисков Top 10', 'В ASVS с указанием версии и номера'],
    correct: 2,
    why: 'ASVS даёт детальные требования. Для проекта дополнительно укажи способ проверки и ожидаемый результат.'
  },
  12: {
    prompt: 'Пользователь вошёл в сервис. Редактирование разрешено только владельцу. Где принимается окончательное решение?',
    choices: ['В макете кнопки', 'В серверной политике для пользователя, действия и записи', 'В тексте сообщения об ошибке'],
    correct: 1,
    why: 'Сервер применяет правило к текущей операции. Интерфейс показывает доступные действия и помогает понять отказ.'
  },
  15: {
    prompt: 'Какое требование можно сразу превратить в однозначный критерий приёмки?',
    choices: ['Беречь данные', 'Сделать сохранение надёжным', 'При ошибке сохранения введённый текст остаётся в форме'],
    correct: 2,
    why: 'Заданы условие и наблюдаемый результат. Команда может договориться об автоматическом тесте и о поведении интерфейса.'
  },
  19: {
    prompt: 'Сборка должна начинаться после успешных тестов в другом задании GitHub Actions. Как выразить это правило?',
    choices: ['Явная зависимость через needs', 'Название задания начинается с 02', 'Строка сборки стоит ниже в файле'],
    correct: 0,
    why: 'По умолчанию независимые задания могут выполняться параллельно. Поле needs задаёт зависимость между заданиями.'
  },
  20: {
    prompt: 'По карточке C неизвестны сборка и версия. Что зафиксировать сейчас?',
    choices: ['Исправлено', 'Нужны данные о версии и сборке', 'Закрыто как дубликат A'],
    correct: 1,
    why: 'Есть сообщение, но пока не хватает сведений для вывода. Назначь ответственного за уточнение и срок повторного разбора.'
  },
  21: {
    prompt: 'В отчёте SBOM указан только репозиторий. Как корректно описать его охват?',
    choices: ['Проверены все запущенные контейнеры', 'Доказана безопасность релиза', 'Перечислены учтённые компоненты репозитория'],
    correct: 2,
    why: 'Укажи источник списка и ревизию. Состав готового образа нужно подтверждать отдельно.'
  }
}

function Practice({ item }) {
  const [picked, setPicked] = useState(null)
  return (
    <fieldset className="mt-5 border-t pt-4">
      <legend className="pr-3 text-xs uppercase tracking-wide">Ситуация из проекта</legend>
      <p className="mb-3">{item.prompt}</p>
      <div className="grid gap-2">
        {item.choices.map((choice, index) => (
          <button key={choice} aria-pressed={picked === index} onClick={() => setPicked(index)}
            className={action + ' text-left' + (picked === index ? ' bg-[#120902] text-white' : '')}>
            {choice}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {picked !== null && <p className="mt-3">
          <strong>{picked === item.correct ? 'Верно. ' : 'Попробуй ещё раз. '}</strong>{item.why}
        </p>}
      </div>
    </fieldset>
  )
}

export function Checkpoint({ week, onOpen }) {
  return (
    <section className="mt-6 p-5 bg-[#e3ddd5]/50 text-[15px] leading-relaxed">
      <h2 className="uppercase font-bold text-sm">Что показать в конце недели</h2>
      <p className="mt-2 max-w-3xl">{week.result}</p>
      <p className="mt-4 font-medium">Самопроверка · {week.question}</p>
      <details className="mt-2">
        <summary className="cursor-pointer underline underline-offset-4">Сверить ответ</summary>
        <p className="mt-2 max-w-3xl">{week.answer}</p>
      </details>
      {practice[week.id] && <Practice item={practice[week.id]} />}
      {week.id === 28 && <div className="mt-4 grid sm:grid-cols-2 gap-3">
        {[4,9,12,15,20,22].map(id => {
          const item = CORE.find(w => w.id === id)
          return <details className="border-t py-2" key={id}>
            <summary className="cursor-pointer">{id} · {item.question}</summary>
            <p className="mt-2">{item.answer}</p>
            <button className="underline mt-2 cursor-pointer" onClick={() => onOpen(id)}>Повторить тему →</button>
          </details>
        })}
      </div>}
    </section>
  )
}
