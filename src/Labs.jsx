import { useState } from 'react'

function Permissions() {
  const [values, set] = useState([6, 4, 4])
  return <>
    <p>Оставь владельцу чтение и запись, группе только чтение, остальным закрой доступ. Выполнение не требуется.</p>
    <div className="labgrid">
      {values.map((v, i) => <fieldset key={i}>
        <legend>{['Владелец', 'Группа', 'Остальные'][i]}</legend>
        {[4, 2, 1].map((weight, j) => <label key={weight}>
          <input type="checkbox" checked={!!(v & weight)} onChange={() => set(values.map((n,k) => i === k ? n ^ weight : n))}/>
          {['Чтение', 'Запись', 'Запуск'][j]} · {weight}
        </label>)}
      </fieldset>)}
    </div>
    <output>chmod {values.join('')} · {values.map(n => [4,2,1].map((m,i) => n & m ? 'rwx'[i] : '-').join('')).join(' ')} · {values.join('') === '640' ? 'Права совпали' : 'Проверь три группы'}</output>
  </>
}

function TitleLab() {
  const [value,set] = useState('  Май  ')
  const count = Array.from(value.trim()).length
  const valid = count >= 1 && count <= 80
  return <>
    <p>Локальная модель формы. Меняй заголовок и наблюдай, какой ответ предусмотрен контрактом.</p>
    <label>Заголовок <input type="text" maxLength={150} value={value} onChange={e=>set(e.target.value)}/></label>
    <div className="flex flex-wrap gap-2">
      {['   ', 'А', 'я'.repeat(80), 'я'.repeat(81)].map((s,i) =>
        <button key={i} onClick={()=>set(s)}>{['Пробелы','1 буква','80 букв','81 буква'][i]}</button>)}
    </div>
    <output>Длина после strip() · {count} → {valid ? '201 · Можно создать запись' : '422 · Требуется от 1 до 80 символов'}</output>
  </>
}

function AccessLab({ docs }) {
  const [selected,set] = useState([])
  const grid = docs ? [['Лена','Олег'],['D1','D2','D3'],[0,2,4,5]] : [['Владелец','Участник','Гость'],['Читать','Менять','Удалять'],[0,1,2]]
  const [roles,cols,allowed] = grid
  const diff = roles.length * 3 - roles.flatMap((_,i)=>cols.map((_,j)=>3*i+j)).filter(k=>allowed.includes(k)===selected.includes(k)).length
  return <>
    <p>{docs ? 'D1 доступен Лене, D2 — Олегу, D3 — обоим. Выбери разрешённые пары до отзыва доступа.' : 'Личная заметка. Только владелец может читать, менять и удалять. Отметь разрешённые действия.'}</p>
    <table><thead><tr><th>Кто</th>{cols.map(c=><th key={c}>{c}</th>)}</tr></thead>
      <tbody>{roles.map((r,i)=><tr key={r}><th>{r}</th>{cols.map((c,j)=>{
        const id=i*3+j
        return <td key={c}><input type="checkbox" aria-label={r+' · '+c} checked={selected.includes(id)}
          onChange={e=>set(e.target.checked ? [...selected,id] : selected.filter(k=>k!==id))}/></td>
      })}</tr>)}</tbody></table>
    <output>{diff ? 'Расхождений с правилом · '+diff : 'Матрица совпала с правилом'}</output>
  </>
}

function Pipeline() {
  const [checks,set] = useState([true,false,false])
  const passed=checks.every(Boolean)
  return <>
    <p>Сборка зависит от тестов. Для выпуска нужен ещё и отчёт именно для этой версии. Посмотри, как изменится решение команды.</p>
    {['Код подготовлен','Тесты прошли','Версия в отчёте совпала'].map((l,i)=>
      <label key={l}><input type="checkbox" checked={checks[i]} onChange={()=>set(checks.map((v,j)=>i===j?!v:v))}/>{l}</label>)}
    <output>{!checks[0] ? 'Ожидание кода' : !checks[1] ? 'Сборка остановлена до успешных тестов' : passed ? 'Все три учебных условия выполнены' : 'Сборка пройдена. Нужен отчёт по текущей версии'}</output>
  </>
}

function Comparison() {
  const [a,setA]=useState(3)
  const [b,setB]=useState(4)
  return <>
    <p>Укажи число подтверждённых сводок из пяти для каждого варианта.</p>
    {[[a,setA],[b,setB]].map(([v,set],i)=><label key={i}>{i?'B':'A'} · {v} из 5
      <input type="range" min="0" max="5" value={v} onChange={e=>set(+e.target.value)}/>{v*20}%
    </label>)}
    <output>Разница B − A · {b-a} из 5, или {(b-a)*20} п. п. Вывод ограничен этой выборкой.</output>
  </>
}

const labs = {1:Permissions,6:TitleLab,7:TitleLab,8:TitleLab,12:AccessLab,19:Pipeline,22:Pipeline,24:AccessLab,26:Comparison}
export function Lab({ week }) {
  const Demo = labs[week.id]
  if (!Demo) return null
  return <section className="lab"><h3>Тренажёр</h3><Demo docs={week.id===24}/></section>
}
