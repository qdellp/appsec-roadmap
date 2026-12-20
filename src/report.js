// Показываем только счётчики. Исходный текст, пути и содержимое файлов не сохраняются.
export function reportSummary(kind, data) {
  if (kind === 'Bandit') {
    if (!Array.isArray(data.results) || !Array.isArray(data.errors) ||
        !data.metrics || !Object.keys(data.metrics).some(k => /(^|[/\\])review\.py$/.test(k))) throw Error()
    if (data.errors.length) return 'Есть ошибки анализа. Проверь раздел errors до оценки результата.'
    const matches = data.results.filter(r => r.test_id === 'B101' && /(^|[/\\])review\.py$/.test(r.filename))
    return matches.length ? 'B101 в review.py · ' + matches.length + '. Сверь строку с исходным кодом и повтори запуск после правки.'
      : 'В review.py нет B101. Сверь ревизию, настройки и результат тестов перед закрытием.'
  }
  if (kind !== 'Trivy' || !Array.isArray(data.Results)) throw Error()
  const records = data.Results.filter(r => r.Type === 'pip' && /(^|[/\\])requirements\.txt$/.test(r.Target))
  if (!records.length) return 'Нет результата для requirements.txt. Проверь область анализа и формат отчёта.'
  const total = records.reduce((sum,r) => sum + (r.Vulnerabilities?.length || 0), 0)
  return 'Записей в разделе Vulnerabilities для requirements.txt · ' + total + '. Сверь базу, версию и фильтры запуска.'
}
