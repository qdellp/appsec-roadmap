import { useEffect, useRef } from 'react'
import { MODULES, ROADMAP_WEEKS } from './course.js'

const paths = {
  layers: 'M2 7 12 2l10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
  data: 'M4 6a8 3.5 0 1 1 16 0 8 3.5 0 1 1-16 0v12a8 3.5 0 0 0 16 0V6M4 12a8 3.5 0 0 0 16 0',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
  check: 'M4 12l5 5L20 6',
  down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6 6 18',
  book: 'M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5Z',
  folder: 'M2 6q0-2 2-2h5l2 3h9q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z'
}

export function Icon({name, size = 19}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7"><path d={paths[name]}/></svg>
}

export function Modal({title, onClose, children, className = ''}) {
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog className={className} ref={ref} aria-label={title} onCancel={onClose}
    onClick={e=>{ if (e.target === e.currentTarget) onClose() }}>
    <div>
      <div className="dialogTitle">
        <h2>{title}</h2><button aria-label="Закрыть" onClick={onClose}><Icon name="close"/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function WeekList({weeks, stats, active, onOpen}) {
  return <div className="weekIndex">
    {weeks.map(w=>{
      const ws = stats.weekStats[w.id]
      return <button key={w.id} aria-current={w.id===active.id ? 'step' : undefined}
        onClick={()=>onOpen(w.id,true)} title={w.title}>
        <span className="weekNumber">{ws.percent===100 ? <Icon name="check"/> : String(w.id).padStart(2,'0')}</span>
        <span>{w.title.replace(' • ', ' · ')}</span>
        <small aria-label={ws.done+' из '+ws.total+' заданий'}>{ws.done}/{ws.total}</small>
      </button>
    })}
  </div>
}

export function Outline({weeks, stats, active, onOpen, search, setSearch, status, setStatus, mod, setMod}) {
  const filtered = Boolean(search.trim() || mod || status!=='all')
  return <>
    <div className="tools">
      <label className="search"><Icon name="search"/><input type="search" value={search}
        onChange={e=>setSearch(e.target.value)} aria-label="Искать недели" placeholder="Поиск по программе"/></label>
      <select value={mod} onChange={e=>setMod(Number(e.target.value))} aria-label="Модуль">
        <option value="0">Все модули</option>
        {MODULES.map(m=><option key={m.id} value={m.id}>{m.shortName}</option>)}
      </select>
      <select value={status} onChange={e=>setStatus(e.target.value)} aria-label="Статус">
        <option value="all">Все статусы</option><option value="todo">Не начато</option>
        <option value="in_progress">В процессе</option><option value="done">Завершено</option>
      </select>
    </div>
    {filtered && <div className="matches" role="status">
      Найдено недель — {weeks.length}
      <button onClick={()=>{setSearch(''); setStatus('all'); setMod(0)}}>Сбросить фильтры</button>
    </div>}
    {MODULES.map(m=>{
      const section = weeks.filter(w=>w.moduleId===m.id)
      if (!section.length) return null
      const summary = stats.moduleStats[m.id]
      return <details key={m.id} className="module" open={filtered || active.moduleId===m.id}>
        <summary>
          <span className="moduleCode">{m.code}</span>
          <span>{m.name}<small>{ROADMAP_WEEKS.filter(w=>w.moduleId===m.id).length} нед. &nbsp;·&nbsp; {summary.totalHours} ч &nbsp;·&nbsp; Выполнено {summary.percent}%</small></span>
          <Icon name="down"/>
        </summary>
        <WeekList {...{stats, active, onOpen}} weeks={section}/>
      </details>
    })}
  </>
}
