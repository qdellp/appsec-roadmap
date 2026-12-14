import { chapters } from './chapters.js'

// Номера недель стабильны для заметок и резервных копий.
// В поле tasks у источника указаны номера заданий внутри недели, начиная с 1.
export const MODULES = [
  { id: 1, code: '01', shortName: 'Фундамент', name: 'Инженерный фундамент' },
  { id: 2, code: '02', shortName: 'AppSec', name: 'Безопасная разработка приложений' },
  { id: 3, code: '03', shortName: 'DevSecOps', name: 'Проверки в CI и выпуск' },
  { id: 4, code: '04', shortName: 'ИИ · по желанию', name: 'Безопасность ИИ · факультатив' },
  { id: 5, code: '05', shortName: 'Портфолио', name: 'Портфолио и собеседования' }
]

const lessons = [
  {
    id: 1, moduleId: 1, code: "1.1", hoursTheory: 4,
    topicId: "linux_bash", illustration: "linux",
    title: "Linux • Файлы, права и процессы",
    tags: ["Linux", "CLI", "systemd"],
    goal: "Подготовь локальную среду и научись объяснять права на файлы учебного проекта.",
    lesson: "Путь от корня начинается с /. У файла есть владелец, группа и остальные пользователи. Для каталога право x разрешает проход, а r — чтение списка имён. Процесс работает от имени пользователя, поэтому права важны и для приложения.",
    result: "Сохрани linux.md с командами, одной строкой ERROR в результате и расшифровкой прав. Повтори без подсказки на новом файле.",
    question: "Кто может изменить обычный файл с правами 640?",
    answer: "В стандартной модели прав владелец читает и пишет, группа только читает, остальные не имеют доступа. Для удаления файла важны ещё права на каталог.",
    tasks: [
      { id: "w1-t1", hours: 3, text: "В WSL2 или Ubuntu создай папку notes-lab, файл demo.log и две строки INFO и ERROR. Покажи текущий путь, выбери строки ERROR через grep и посчитай их через wc." },
      { id: "w1-t2", hours: 3, text: "Разбери chmod, chown, umask, SUID и SGID. На копии файла выставь 640 и объясни каждую цифру." },
      { id: "w1-t3", hours: 3, text: "Сопоставь процесс и службу через ps и systemctl. Если systemd нет, опиши процесс своего терминала и его родителя." },
      { id: "w1-v2-4", hours: 3, text: "Напиши инструкцию для чистого каталога. Повтори по ней упражнение и запиши ожидаемый результат каждой команды." },
    ],
    resources: [
      { tasks: [1, 2, 3, 4], lang: "RU", title: "Хекслет • Основы командной строки", url: "https://ru.hexlet.io/programs/cli-basics", intro: true },
      { tasks: [1], lang: "RU", title: "Microsoft • Установка WSL", url: "https://learn.microsoft.com/ru-ru/windows/wsl/install" },
      { tasks: [1, 4], lang: "EN", title: "Ubuntu • Командная строка", url: "https://ubuntu.com/tutorials/command-line-for-beginners" },
      { tasks: [2], lang: "EN", title: "Linux • Права доступа", url: "https://man7.org/linux/man-pages/man1/chmod.1.html" },
      { tasks: [3], lang: "EN", title: "Linux • Процессы в ps", url: "https://man7.org/linux/man-pages/man1/ps.1.html" },
    ]
  },
  {
    id: 2, moduleId: 1, code: "1.2", hoursTheory: 4,
    topicId: "linux_bash", illustration: "linux",
    title: "Bash и безопасное журналирование",
    tags: ["Bash", "Logs", "SSH"],
    goal: "Получи сводку из учебного журнала и определи, какие данные нужны для разбора ошибки.",
    lesson: "Для события полезны время, операция, исход и идентификатор запроса. Для связи записей используй условный ID вместо имени. Пароли, ключи и полное тело запроса в журнал не попадают. Права на чтение и срок хранения выбирают по назначению журнала.",
    result: "Приложи скрипт, две входные выборки и сводки. Для первой ожидай 1 и 2, для пустой — два нуля. Добавь пример события без личных данных.",
    question: "Зачем нужен request_id, если уже есть время?",
    answer: "Одновременно идут разные запросы. Идентификатор связывает события одного запроса между сервисами без записи его содержимого.",
    tasks: [
      { id: "w2-v2-1", hours: 3, text: "Создай demo.log с тремя исходами OK, DENY, DENY. Напиши Bash-скрипт для подсчёта каждого исхода и обработки пустого файла." },
      { id: "w2-v2-2", hours: 3, text: "Опиши на схеме SSH роль ключа сервера и ключа пользователя. Конфигурацию рабочего компьютера менять не нужно." },
      { id: "w2-t3", hours: 3, text: "Сравни cron и systemd timer. Спланируй ежедневную обработку копии журнала от отдельного пользователя." },
      { id: "w2-v2-4", hours: 3, text: "Составь схему JSON-события для отказа в доступе и смены роли. Укажи разрешённые поля, срок хранения и способ безопасной записи многострочного текста." },
    ],
    resources: [
      { tasks: [1], lang: "RU", title: "Хекслет • Основы командной строки", url: "https://ru.hexlet.io/programs/cli-basics", intro: true },
      { tasks: [1], lang: "EN", title: "Bash • Справочник оболочки", url: "https://man7.org/linux/man-pages/man1/bash.1.html" },
      { tasks: [2], lang: "EN", title: "Ubuntu • OpenSSH", url: "https://documentation.ubuntu.com/server/how-to/security/openssh-server/" },
      { tasks: [3], lang: "EN", title: "systemd • Таймеры", url: "https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html" },
      { tasks: [4], lang: "EN", title: "OWASP • Журналы приложений", url: "https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html" },
    ]
  },
  {
    id: 3, moduleId: 1, code: "1.3", hoursTheory: 6,
    topicId: "net_http", illustration: "network",
    title: "Сети • От имени сайта до ответа",
    tags: ["DNS", "TCP", "IP", "TLS"],
    goal: "Восстанови сетевую базу на примере загрузки страницы заметок.",
    lesson: "DNS сопоставляет имя с записями. IP отвечает за адресацию, TCP даёт упорядоченный поток, TLS защищает канал. Для схемы возьми HTTPS поверх TCP. В HTTP/3 используется QUIC поверх UDP.",
    result: "Сохрани сетевую схему и три карточки ошибок. По каждой назови последний успешно пройденный этап и ответственного за дальнейший разбор.",
    question: "Может ли приложение вернуть 503, если браузер вообще не смог подключиться к нему?",
    answer: "Само приложение в этом случае ответа не вернуло. Код 503 мог выдать доступный промежуточный сервер.",
    tasks: [
      { id: "w3-t1", hours: 4, text: "Нарисуй путь браузер → маршрутизатор → сервер. Подпиши адреса, порт и назначение NAT. Повтори CIDR на примере /24." },
      { id: "w3-t2", hours: 3, text: "Сопоставь A, AAAA и CNAME с примерами из документации. Покажи, что можно взять из кеша." },
      { id: "w3-v2-3", hours: 4, text: "Разложи установление TCP-соединения и TLS по шагам и укажи, когда браузер получает HTTP-ответ." },
      { id: "w3-v2-4", hours: 3, text: "Опиши три ситуации для пользователя — имя не найдено, соединение не установлено, приложение вернуло 503. Предложи отдельное сообщение для каждого случая." },
    ],
    resources: [
      { tasks: [1, 3, 4], lang: "RU", title: "MDN • Как работает Веб", url: "https://developer.mozilla.org/ru/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works", intro: true },
      { tasks: [1, 3], lang: "RU", title: "MDN • Как работает Интернет", url: "https://developer.mozilla.org/ru/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work" },
      { tasks: [2], lang: "EN", title: "Cloudflare • Записи DNS", url: "https://www.cloudflare.com/learning/dns/dns-records/" },
      { tasks: [3, 4], lang: "RU", title: "MDN • Обзор HTTP", url: "https://developer.mozilla.org/ru/docs/Web/HTTP/Guides/Overview" },
    ]
  },
  {
    id: 4, moduleId: 1, code: "1.4", hoursTheory: 5,
    topicId: "net_http", illustration: "http",
    title: "HTTP, браузер и прикладная криптография",
    tags: ["HTTP", "CORS", "TLS", "PKI", "HMAC"],
    goal: "Свяжи пользовательское действие с запросом и подбери механизм защиты для каждой задачи.",
    lesson: "В запросе есть метод, адрес, заголовки и иногда тело. Origin задают схема, хост и порт. CORS управляет чтением ответа браузерным кодом. В TLS сертификат связывает имя с ключом через цепочку доверия. При mTLS сертификат предъявляет и клиент.",
    result: "Приложи две пары запрос–ответ и пять карточек. Объясни, почему для конфиденциальности нужен шифр, а для публичной проверки авторства подходит цифровая подпись.",
    question: "Хватит ли одного хеша рядом с файлом, чтобы подтвердить автора?",
    answer: "Нет. Нужен доверенный источник эталона или проверка подписи доверенным публичным ключом. HMAC подтверждает знание общего секрета, которым владеют обе стороны.",
    tasks: [
      { id: "w4-t1", hours: 3, text: "Опиши GET и POST для заметки. Покажи на макете состояния загрузки, успеха, ошибки ввода и недоступности сервера." },
      { id: "w4-t2", hours: 3, text: "Объясни Same-Origin Policy, CORS и назначение атрибутов Secure, HttpOnly и SameSite на схеме браузера." },
      { id: "w4-v2-3", hours: 3, text: "Нарисуй цепочку доверия PKI и сравни TLS с mTLS. Подпиши, кто подтверждает личность каждой стороны." },
      { id: "w4-v2-4", hours: 3, text: "Сделай карточки Base64, хеш, HMAC, цифровая подпись и AES-GCM. Укажи цель, обратимость, кому нужен ключ и когда нужна проверка подлинности." },
    ],
    resources: [
      { tasks: [2], lang: "RU", title: "MDN • HTTP-куки", url: "https://developer.mozilla.org/ru/docs/Web/HTTP/Guides/Cookies", intro: true },
      { tasks: [1], lang: "RU", title: "MDN • Сообщения HTTP", url: "https://developer.mozilla.org/ru/docs/Web/HTTP/Guides/Messages" },
      { tasks: [2], lang: "RU", title: "MDN • CORS", url: "https://developer.mozilla.org/ru/docs/Web/HTTP/Guides/CORS" },
      { tasks: [3], lang: "EN", title: "MDN • TLS", url: "https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security" },
      { tasks: [4], lang: "EN", title: "OWASP • Криптографическое хранение", url: "https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html" },
      { tasks: [4], lang: "EN", title: "MDN • Web Crypto API", url: "https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto" },
      { tasks: [2], lang: "EN", title: "MDN • Cookie", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies" },
      { tasks: [2], lang: "EN", title: "MDN • Same-origin policy", url: "https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy" },
      { tasks: [3], lang: "EN", title: "OWASP • TLS и клиентские сертификаты", url: "https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html" },
    ]
  },
  {
    id: 5, moduleId: 1, code: "1.5", hoursTheory: 3,
    topicId: "git_python", illustration: "git",
    title: "Git и обсуждение изменений",
    tags: ["Git", "PR", "Review"],
    goal: "Подготовь небольшой pull request с понятным описанием изменения и его проверки.",
    lesson: "Коммит сохраняет снимок, ветка указывает на коммит, а pull request собирает обсуждение разницы между ветками. Ревьюеру помогают небольшие изменения с одной целью и ожидаемым результатом.",
    result: "В PR есть цель, снимок двух состояний интерфейса с вымышленными данными, шаги проверки и ответ на один комментарий.",
    question: "Зачем запускать проверку в CI, если она есть локально?",
    answer: "У участников разные настройки. CI выполняет согласованную проверку конкретной версии кода и хранит результат вместе с изменением.",
    tasks: [
      { id: "w5-t1", hours: 3, text: "Пройди ветвление, merge и rebase в Learn Git Branching. Нарисуй историю до и после объединения." },
      { id: "w5-t2", hours: 2, text: "Создай учебный репозиторий и PR с макетом заметки. Опиши правила защиты ветки и обязательного ревью. Для одиночной работы достаточно черновика." },
      { id: "w5-t3", hours: 2, text: "По истории изменений README объясни, почему удаление строки в следующей версии оставляет её в прошлом. Опиши порядок отзыва случайно опубликованного ключа." },
      { id: "w5-t4", hours: 3, text: "Настрой pre-commit для проверки форматирования. Выполни ту же проверку отдельно и зафиксируй результат в PR." },
    ],
    resources: [
      { tasks: [1], lang: "RU", title: "Pro Git • Ветвление", url: "https://git-scm.com/book/ru/v2/Ветвление-в-Git-О-ветвлении-в-двух-словах", intro: true },
      { tasks: [1], lang: "RU", title: "Learn Git Branching", url: "https://learngitbranching.js.org/?locale=ru_RU" },
      { tasks: [2], lang: "RU", title: "GitHub • Первый репозиторий", url: "https://docs.github.com/ru/get-started/start-your-journey/hello-world" },
      { tasks: [2], lang: "RU", title: "GitHub • О pull request", url: "https://docs.github.com/ru/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests" },
      { tasks: [3], lang: "RU", title: "Pro Git • История коммитов", url: "https://git-scm.com/book/ru/v2/Основы-Git-Просмотр-истории-коммитов" },
      { tasks: [4], lang: "EN", title: "pre-commit • Установка и конфигурация", url: "https://pre-commit.com/#usage" },
    ]
  },
  {
    id: 6, moduleId: 1, code: "1.6", hoursTheory: 5,
    topicId: "git_python", illustration: "python",
    title: "Python с нуля • Данные и тесты",
    tags: ["Python", "JSON", "pytest"],
    goal: "Напиши первую функцию проекта и докажи её поведение на примерах.",
    lesson: "Словарь связывает ключ со значением, список хранит последовательность. Раздели чтение файла и проверку данных. Тогда чистую функцию можно вызвать в тесте без диска, сети и подготовки приложения.",
    result: "Из чистого окружения запускаются пять проверок. Добавь шестую для отсутствующего title и опиши ожидаемую реакцию.",
    question: "Зачем проверять ровно 80 и 81 символ?",
    answer: "Пара фиксирует включённую границу и первый недопустимый размер. Так видна разница между строгим и нестрогим сравнением.",
    tasks: [
      { id: "w6-t1", hours: 4, text: "Создай venv. Повтори типы, словари, списки, функции и исключения. Напиши функцию, возвращающую длину заголовка без крайних пробелов." },
      { id: "w6-v2-2", hours: 3, text: "Сохрани в notes.json список из двух объектов с полем title. Прочитай файл и выведи длины без вывода текста заметок." },
      { id: "w6-v2-3", hours: 4, text: "Задай правило от 1 до 80 символов после обрезки пробелов. Проверь пустую строку, пробелы, 1, 80 и 81 символ в pytest." },
      { id: "w6-v2-4", hours: 3, text: "Отдельно обработай отсутствие файла и ошибку JSON. Добавь в README способ установки и запуска тестов." },
    ],
    resources: [
      { tasks: [1, 3], lang: "RU", title: "Stepik • Поколение Python для начинающих", url: "https://stepik.org/course/58852/promo", intro: true },
      { tasks: [1], lang: "EN", title: "Python • Функции и условия", url: "https://docs.python.org/3/tutorial/controlflow.html" },
      { tasks: [1], lang: "EN", title: "Python • Структуры данных", url: "https://docs.python.org/3/tutorial/datastructures.html" },
      { tasks: [1], lang: "EN", title: "Python • Виртуальные окружения", url: "https://docs.python.org/3/tutorial/venv.html" },
      { tasks: [2], lang: "EN", title: "Python • Работа с JSON", url: "https://docs.python.org/3/library/json.html" },
      { tasks: [3], lang: "EN", title: "pytest • Первые тесты", url: "https://docs.pytest.org/en/stable/getting-started.html" },
      { tasks: [4], lang: "EN", title: "Python • Исключения", url: "https://docs.python.org/3/tutorial/errors.html" },
    ]
  },
  {
    id: 7, moduleId: 1, code: "1.7", hoursTheory: 3,
    topicId: "git_python", illustration: "python",
    title: "От макета к контракту REST API",
    tags: ["REST", "OpenAPI", "HTTP", "SQL"],
    goal: "Спроектируй список заметок до написания сервера. Это первая часть сквозного проекта.",
    lesson: "На макете есть поля ввода и поля только для чтения. В API им соответствуют разные модели. В таблице каждая запись получает первичный ключ. Владелец и время создания назначаются сервером.",
    result: "Сохрани contract.md. Из него другой человек может нарисовать экран и написать тест для каждого из трёх статусов.",
    question: "Откуда брать owner_id при сохранении?",
    answer: "Из доверенного контекста текущего пользователя на сервере. Для локального прототипа можно использовать фиксированную тестовую роль и явно описать ограничение.",
    tasks: [
      { id: "w7-v2-1", hours: 3, text: "Нарисуй состояния списка и формы создания. Включи пустой список, ошибку и повторное сохранение." },
      { id: "w7-v2-2", hours: 3, text: "Опиши GET /notes и POST /notes с примерами JSON и статусами 200, 201 и 422 для будущего FastAPI." },
      { id: "w7-v2-3", hours: 3, text: "Спроектируй таблицу notes с id, owner_id и title. На бумаге покажи связь одного владельца с несколькими заметками." },
      { id: "w7-v2-4", hours: 3, text: "Раздели поля ввода, хранения и ответа. Подготовь два JSON-примера и критерии приёмки заголовка из прошлой недели." },
    ],
    resources: [
      { tasks: [2, 4], lang: "RU", title: "Современный JavaScript • Формат JSON", url: "https://learn.javascript.ru/json", intro: true },
      { tasks: [1, 2], lang: "RU", title: "MDN • Методы HTTP", url: "https://developer.mozilla.org/ru/docs/Web/HTTP/Reference/Methods" },
      { tasks: [2, 4], lang: "RU", title: "FastAPI • Тело запроса", url: "https://fastapi.tiangolo.com/ru/tutorial/body/" },
      { tasks: [3], lang: "EN", title: "SQLite • Создание таблиц", url: "https://www.sqlite.org/lang_createtable.html" },
      { tasks: [4], lang: "RU", title: "FastAPI • Модель ответа", url: "https://fastapi.tiangolo.com/ru/tutorial/response-model/" },
    ]
  },
  {
    id: 8, moduleId: 1, code: "1.8", hoursTheory: 4,
    topicId: "git_python", illustration: "python",
    title: "Локальный сервис заметок на FastAPI",
    tags: ["FastAPI", "SQLite", "Pydantic", "OpenAPI"],
    goal: "Собери небольшой работающий API и начни портфолио с воспроизводимого примера.",
    lesson: "Pydantic описывает форму данных, SQLite хранит записи, TestClient вызывает приложение внутри теста. Используй локальную базу с вымышленными данными и одного условного владельца. Отдельно укажи, что полноценного входа пока нет.",
    result: "Сохрани версию v0.1. После создания заметка видна в списке, после ошибки число записей прежнее. Два запуска тестов подряд дают одинаковый результат.",
    question: "Почему в автотестах нужна отдельная база?",
    answer: "Тесты должны начинаться с известного состояния. Общая база создаёт зависимость от порядка запуска и может затронуть рабочие данные.",
    tasks: [
      { id: "w8-v2-1", hours: 4, text: "Реализуй два маршрута из contract.md на FastAPI. В модели входа укажи ограничения заголовка и обрезку пробелов." },
      { id: "w8-v2-2", hours: 4, text: "Подключи SQLite по примеру FastAPI. Раздели схему таблицы и схемы ввода и вывода." },
      { id: "w8-v2-3", hours: 4, text: "Напиши тесты на создание, чтение списка и отклонение пустого заголовка. Используй отдельную тестовую базу." },
      { id: "w8-t4", hours: 2, text: "Сверь OpenAPI с контрактом. Опиши установку, запуск на localhost и ограничения в README." },
    ],
    resources: [
      { tasks: [1], lang: "RU", title: "FastAPI • Тело запроса", url: "https://fastapi.tiangolo.com/ru/tutorial/body/" },
      { tasks: [2], lang: "RU", title: "FastAPI • SQL и SQLite", url: "https://fastapi.tiangolo.com/ru/tutorial/sql-databases/" },
      { tasks: [3], lang: "RU", title: "FastAPI • Тестирование", url: "https://fastapi.tiangolo.com/ru/tutorial/testing/" },
      { tasks: [4], lang: "RU", title: "FastAPI • Первые шаги", url: "https://fastapi.tiangolo.com/ru/tutorial/first-steps/" },
    ]
  },
  {
    id: 9, moduleId: 2, code: "2.1", hoursTheory: 4,
    topicId: "web", illustration: "websec",
    title: "Безопасная разработка • SSDLC и ASVS",
    tags: ["SSDLC", "SSDF", "ASVS", "ГОСТ", "OWASP"],
    goal: "Согласуй требования к заметкам до следующего изменения кода.",
    lesson: "OWASP Top 10 даёт обзор рисков. ASVS содержит проверяемые требования к приложениям. SSDF описывает практики разработки. Удобный формат для команды — требование, ответственный, способ проверки и свидетельство выполнения.",
    result: "Сохрани requirements.md. Пример строки — выдавать только свои заметки → разработчик API → тест двух ролей → результат CI. Укажи, какие пункты пока только запланированы.",
    question: "Можно ли по двум выполненным пунктам объявить соответствие стандарту?",
    answer: "Нет. Надо определить применимые требования, границы оценки и доказательства по всему согласованному объёму.",
    tasks: [
      { id: "w9-v2-1", hours: 3, text: "По OWASP Top 10:2025 выбери три темы для сервиса. Для каждой сформулируй вопрос владельцу продукта." },
      { id: "w9-v2-2", hours: 3, text: "Открой ASVS 5.0.0, выбери два применимых требования, запиши версию и точные номера. Отдели цитату от своей интерпретации." },
      { id: "w9-v2-3", hours: 3, text: "Сопоставь этапы от требований до сопровождения с практиками NIST SSDF. Назначь владельца и результат для каждого этапа." },
      { id: "w9-v2-4", hours: 3, text: "Прочти разделы ГОСТ Р 56939-2024 о разработке безопасного ПО. Сопоставь один процесс с работой команды и отметь, каких доказательств пока нет." },
    ],
    resources: [
      { tasks: [1], lang: "EN", title: "OWASP • Top 10:2025", url: "https://owasp.org/Top10/2025/" },
      { tasks: [2], lang: "EN", title: "OWASP • Требования ASVS", url: "https://owasp.org/www-project-application-security-verification-standard/" },
      { tasks: [3], lang: "EN", title: "NIST • SSDF 1.1", url: "https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf" },
      { tasks: [4], lang: "RU", title: "Росстандарт • ГОСТ Р 56939-2024", url: "https://protect.gost.ru/gost/details/f3818925-a96f-4f55-96e9-46b44720ee64" },
    ]
  },
  {
    id: 10, moduleId: 2, code: "2.2", hoursTheory: 4,
    topicId: "web", illustration: "websec",
    title: "Данные в SQL и безопасное ревью кода",
    tags: ["SQL", "SQLi", "Python", "Go", "Review"],
    goal: "Проведи ревью собственного изменения по заранее сформулированным требованиям.",
    lesson: "Параметры запроса отделяют значения от текста SQL. Для динамической сортировки сервер выбирает колонку по фиксированному словарю. При ревью раздельно проверяй соответствие контракту, ясность кода и наличие тестов.",
    result: "В PR есть контракт фильтра, тесты двух выборок и ответ разработчика. Покажи, как тот же принцип выражен в Go.",
    question: "Что делать, когда пользователь выбирает колонку сортировки?",
    answer: "Договориться о конечном наборе значений и выбирать соответствующее выражение на сервере. Параметры SQL обычно предназначены для значений.",
    tasks: [
      { id: "w10-v2-1", hours: 5, text: "Добавь в локальную копию сервиса фильтр по заголовку через параметры ORM. Зафиксируй ожидаемые результаты для пустой выборки и текста с апострофом." },
      { id: "w10-v2-2", hours: 3, text: "Опиши два допустимых порядка сортировки и стандартный вариант. Оформи их как перечисление и сопоставь с колонками в коде." },
      { id: "w10-v2-3", hours: 3, text: "Сравни параметризованные примеры SQLite и Go из документации. Покажи, где задаётся текст запроса, а где передаются значения." },
      { id: "w10-v2-4", hours: 3, text: "Оформи PR и два комментария с предложением и критерием приёмки. Один свяжи с тестом, второй с читаемостью кода." },
    ],
    resources: [
      { tasks: [1], lang: "EN", title: "Python • Параметры SQLite", url: "https://docs.python.org/3/library/sqlite3.html#how-to-use-placeholders-to-bind-values-in-sql-queries" },
      { tasks: [2], lang: "EN", title: "OWASP • Параметризация SQL", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html" },
      { tasks: [3], lang: "EN", title: "Go • Передача параметров в SQL", url: "https://go.dev/doc/database/sql-injection" },
      { tasks: [4], lang: "EN", title: "OWASP • Ревью кода", url: "https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html" },
    ]
  },
  {
    id: 11, moduleId: 2, code: "2.3", hoursTheory: 4,
    topicId: "web", illustration: "websec",
    title: "Интерфейс • Безопасный вывод и действия",
    tags: ["JavaScript", "DOM", "XSS", "CSRF", "CSP"],
    goal: "Собери небольшой экран просмотра заметки и согласуй защиту действий с сервером.",
    lesson: "Вывод текста и разметки требует разных решений. Для обычного заголовка подходит textContent. Политика CSP ограничивает источники ресурсов страницы. Для запросов с автоматически отправляемыми cookie нужна отдельная защита изменений состояния.",
    result: "Сохрани два экрана, фрагмент JS и таблицу «мера → что защищает → ограничение». Назови отдельную меру для вывода, отправки формы и встраивания в iframe.",
    question: "Заменяет ли CSP корректный вывод текста?",
    answer: "Нет. Ограничения на ресурсы дополняют безопасный выбор способа вывода данных в конкретном контексте.",
    tasks: [
      { id: "w11-v2-1", hours: 4, text: "Собери статический макет с JavaScript и выведи через textContent заголовок «План <май>». Проверь отображение скобок как текста." },
      { id: "w11-v2-2", hours: 3, text: "Нарисуй поток сохранения формы для варианта с cookie. Обозначь серверную проверку CSRF-токена и роль SameSite." },
      { id: "w11-v2-3", hours: 3, text: "Составь перечень источников стилей, скриптов и изображений. Выбери правила CSP для своей статической страницы и опиши frame-ancestors." },
      { id: "w11-v2-4", hours: 3, text: "Оформи UX-сценарий ошибки сохранения с понятным повторным действием и без технических подробностей ответа." },
    ],
    resources: [
      { tasks: [1], lang: "RU", title: "Современный JavaScript • DOM-дерево", url: "https://learn.javascript.ru/dom-nodes", intro: true },
      { tasks: [1], lang: "RU", title: "Современный JavaScript • Свойства узлов", url: "https://learn.javascript.ru/basic-dom-node-properties", intro: true },
      { tasks: [1], lang: "RU", title: "MDN • textContent", url: "https://developer.mozilla.org/ru/docs/Web/API/Node/textContent" },
      { tasks: [2], lang: "EN", title: "OWASP • Защита от CSRF", url: "https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html" },
      { tasks: [3], lang: "EN", title: "MDN • Content Security Policy", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP" },
      { tasks: [4], lang: "EN", title: "OWASP • Обработка ошибок", url: "https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html" },
    ]
  },
  {
    id: 12, moduleId: 2, code: "2.4", hoursTheory: 4,
    topicId: "api_threat", illustration: "api_threat",
    title: "Идентификация и права на заметки",
    tags: ["JWT", "OAuth", "OIDC", "Argon2id", "BOLA"],
    goal: "Определи, кто может читать и менять заметку, и закрепи правила в тестах.",
    lesson: "Аутентификация устанавливает личность, авторизация отвечает за конкретное действие над объектом. OAuth описывает делегирование доступа, OpenID Connect добавляет идентификацию. В учебной версии используй тестовую зависимость FastAPI с фиксированными ролями.",
    result: "Приложи таблицу 3 × 3 и тесты функции для всех девяти ячеек. Подпиши, какие операции существуют только в модели и где нужен реальный провайдер входа.",
    question: "Почему достаточно скрыть кнопку только для удобства пользователя?",
    answer: "Интерфейс отражает доступные действия. Решение о доступе принимает сервер для каждой операции с конкретным объектом.",
    tasks: [
      { id: "w12-v2-1", hours: 4, text: "Составь матрицу для владельца, другого пользователя и гостя. Отрази чтение, изменение и удаление. Обоснуй отказ по умолчанию." },
      { id: "w12-v2-2", hours: 4, text: "Вынеси решение о доступе в функцию. Для списка и создания используй владельца из серверного контекста. В тестах задай двух вымышленных пользователей." },
      { id: "w12-v2-3", hours: 3, text: "Сравни парольный хеш Argon2id, уникальную соль и дополнительный секрет pepper. Объясни отличие криптографического генератора случайных значений от обычного." },
      { id: "w12-v2-4", hours: 3, text: "На схеме отдели проверку личности от выдачи прав и отметь границы прототипа. Опиши истечение доступа и выход из приложения. Объясни, почему подпись JWT сама по себе не скрывает содержимое и не заменяет решение о правах." },
    ],
    resources: [
      { tasks: [1], lang: "EN", title: "OWASP • Авторизация", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" },
      { tasks: [2], lang: "RU", title: "FastAPI • Подмена зависимостей в тестах", url: "https://fastapi.tiangolo.com/ru/advanced/testing-dependencies/" },
      { tasks: [3], lang: "EN", title: "OWASP • Хранение паролей", url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" },
      { tasks: [3], lang: "EN", title: "Python • Случайные значения для защиты данных", url: "https://docs.python.org/3/library/secrets.html" },
      { tasks: [4], lang: "RU", title: "FastAPI • Механизмы авторизации", url: "https://fastapi.tiangolo.com/ru/tutorial/security/first-steps/" },
      { tasks: [4], lang: "EN", title: "OpenID Connect • Введение", url: "https://openid.net/developers/how-connect-works/" },
      { tasks: [4], lang: "EN", title: "RFC 7519 • Формат JWT", url: "https://www.rfc-editor.org/rfc/rfc7519.html" },
      { tasks: [4], lang: "EN", title: "OWASP • Управление сессиями", url: "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html" },
    ]
  },
  {
    id: 13, moduleId: 2, code: "2.5", hoursTheory: 4,
    topicId: "api_threat", illustration: "api_threat",
    title: "Файлы и внешние интеграции",
    tags: ["Files", "SSRF", "XML", "JSON"],
    goal: "Подготовь проект функции «Вложение» и реши, какие форматы действительно нужны.",
    lesson: "Файл проходит приём, обработку, хранение и выдачу. Для каждого этапа нужны лимит, права доступа и реакция на ошибку. Удалённая загрузка добавляет отдельное исходящее соединение и требует отдельного решения.",
    result: "Оформи решение на одну страницу. Укажи жизненный цикл, две причины отказа и проверяемые критерии для каждого состояния. Реализовывать загрузку не требуется.",
    question: "Почему нельзя полагаться только на расширение?",
    answer: "Оно описывает имя. Сервис отдельно проверяет формат и содержимое, ограничивает объём, определяет место хранения и контролирует выдачу.",
    tasks: [
      { id: "w13-v2-1", hours: 4, text: "Ограничь первую версию одним форматом и размером. Выбери правила для серверного имени, места хранения и удаления." },
      { id: "w13-v2-2", hours: 3, text: "Спроектируй проверку права чтения при выдаче файла. Нарисуй состояния ожидания, отказа, успеха и удаления." },
      { id: "w13-v2-3", hours: 4, text: "Сравни JSON с сериализацией объектов Python. Зафиксируй допустимую схему метаданных и обоснуй отказ от pickle и XML для этой задачи." },
      { id: "w13-v2-4", hours: 3, text: "Для будущего импорта из доверенного каталога опиши разрешённые назначения, политику перенаправлений, таймаут и ограничение объёма." },
    ],
    resources: [
      { tasks: [1], lang: "EN", title: "OWASP • Приём файлов", url: "https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html" },
      { tasks: [2], lang: "EN", title: "OWASP • Авторизация", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" },
      { tasks: [3], lang: "EN", title: "Python • Ограничения pickle", url: "https://docs.python.org/3/library/pickle.html" },
      { tasks: [4], lang: "EN", title: "OWASP • Контроль исходящих запросов", url: "https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html" },
    ]
  },
  {
    id: 14, moduleId: 2, code: "2.6", hoursTheory: 4,
    topicId: "api_threat", illustration: "api_threat",
    title: "Контракт API и бизнес-правила",
    tags: ["API", "BOPLA", "REST", "GraphQL"],
    goal: "Переведи требования к полям и состояниям заметки в автоматические проверки.",
    lesson: "Право видеть запись и право видеть каждое поле — разные решения. Для списка, карточки и редактирования задай собственные схемы. Бизнес-правила описывают допустимые переходы между состояниями.",
    result: "В репозитории есть диаграмма переходов, перечень публичных полей и четыре теста. Покажи ожидаемый результат при повторной архивации.",
    question: "Может ли пользователь видеть запись без права видеть служебный комментарий?",
    answer: "Да. Видимость записи и её отдельных свойств задаётся политикой доступа и выходной схемой.",
    tasks: [
      { id: "w14-v2-1", hours: 3, text: "Сопоставь три категории OWASP API Security Top 10 с требованиями к правам, полям и расходу ресурсов." },
      { id: "w14-v2-2", hours: 3, text: "Добавь отдельную выходную модель списка. Сравни её с выбором полей в GraphQL и опиши общее правило авторизации." },
      { id: "w14-v2-3", hours: 4, text: "Нарисуй состояния «черновик → опубликовано → архив». Напиши чистую функцию переходов и тесты для разрешённого и запрещённого перехода." },
      { id: "w14-v2-4", hours: 2, text: "Ограничь размер страницы ответа API. Закрепи состав полей и границы размера в тестах FastAPI." },
    ],
    resources: [
      { tasks: [1], lang: "EN", title: "OWASP • Риски API 2023", url: "https://owasp.org/API-Security/editions/2023/en/0x11-t10/" },
      { tasks: [2], lang: "RU", title: "FastAPI • Модель ответа", url: "https://fastapi.tiangolo.com/ru/tutorial/response-model/" },
      { tasks: [2], lang: "EN", title: "GraphQL • Авторизация", url: "https://graphql.org/learn/authorization/" },
      { tasks: [3, 4], lang: "RU", title: "FastAPI • Тестирование", url: "https://fastapi.tiangolo.com/ru/tutorial/testing/" },
    ]
  },
  {
    id: 15, moduleId: 2, code: "2.7", hoursTheory: 4,
    topicId: "api_threat", illustration: "api_threat",
    title: "Модель угроз • От схемы к приоритетам",
    tags: ["DFD", "STRIDE", "CVSS"],
    goal: "Покажи команде, где хранятся данные, кто за них отвечает и какие решения нужны до выпуска.",
    lesson: "DFD описывает потоки данных и границы доверия. STRIDE помогает обсудить подлинность, целостность, доказуемость действий, конфиденциальность, доступность и права. Оценка технической тяжести CVSS дополняется контекстом продукта.",
    result: "Сохрани DFD и три строки реестра рисков. Свяжи каждую с требованием недели 9 либо добавь недостающее требование и объясни очерёдность.",
    question: "Почему одинаковая техническая тяжесть может дать разные сроки исправления?",
    answer: "Важны ценность данных, доступность сервиса, компенсирующие меры и обязательства перед пользователями.",
    tasks: [
      { id: "w15-t1", hours: 3, text: "Разбери STRIDE и элементы DFD. Назови актив, владельца и два допущения для заметок." },
      { id: "w15-t2", hours: 2, text: "Нарисуй DFD браузера, API, БД и журнала. Подпиши данные на стрелках. Будущие интеграции выдели пунктиром." },
      { id: "w15-v2-3", hours: 3, text: "Для трёх событий — потеря изменений, недоступность и раскрытие личной записи — опиши влияние, меру, владельца и способ приёмки." },
      { id: "w15-t4", hours: 2, text: "Сравни учебный стенд и рабочий сервис с тем же техническим дефектом. Объясни разницу в срочности и роль CVSS 4.0." },
    ],
    resources: [
      { tasks: [1, 2], lang: "RU", title: "GitHub • Создание схем Mermaid", url: "https://docs.github.com/ru/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams", intro: true },
      { tasks: [1, 2, 3], lang: "EN", title: "OWASP • Моделирование угроз", url: "https://owasp.org/www-community/Threat_Modeling" },
      { tasks: [4], lang: "EN", title: "FIRST • Руководство по CVSS 4.0", url: "https://www.first.org/cvss/v4.0/user-guide" },
    ]
  },
  {
    id: 16, moduleId: 2, code: "2.8", hoursTheory: 2,
    topicId: "api_threat", illustration: "api_threat",
    title: "Практикум • От требования до принятого PR",
    tags: ["Review", "UX", "Regression", "SSDLC"],
    goal: "Проведи полный цикл согласования одного изменения и защити его перед условной командой.",
    lesson: "Задание от продукта — добавить в список дату изменения заметки, видимую владельцу. На экране нужна локальная дата, API передаёт время с часовым поясом. Журнал должен позволять связать операции без текста заметки.",
    result: "Покажи путь «экран → контракт → код → тест → решение о выпуске». Другой разработчик может повторить тесты по README и проверить пример.",
    question: "Как ответить на просьбу записывать полное содержимое заметки ради отладки?",
    answer: "Уточнить диагностическую задачу. Предложить идентификатор запроса, статус и категорию ошибки, договориться о доступе и сроке хранения.",
    tasks: [
      { id: "w16-v2-1", hours: 6, text: "Добавь дату в выходную модель и экран. Обнови контракт и зафиксируй, как выглядит запись без даты." },
      { id: "w16-v2-2", hours: 3, text: "Покрой обычную запись и запись без даты тестами. Укажи ожидаемые поля ответа, поведение интерфейса и формат времени." },
      { id: "w16-v2-3", hours: 3, text: "Оформи PR с объяснением влияния, ссылками на требования, тесты и схему. Добавь пример события журнала без содержимого." },
      { id: "w16-v2-4", hours: 2, text: "Проведи пятиминутную защиту. Попроси обратную связь или запиши собственный ответ и отметь один нерешённый вопрос." },
    ],
    resources: [
      { tasks: [1], lang: "RU", title: "FastAPI • Модель ответа", url: "https://fastapi.tiangolo.com/ru/tutorial/response-model/" },
      { tasks: [2], lang: "RU", title: "FastAPI • Тестирование", url: "https://fastapi.tiangolo.com/ru/tutorial/testing/" },
      { tasks: [3, 4], lang: "EN", title: "OWASP • Ревью кода", url: "https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html" },
      { tasks: [3], lang: "EN", title: "OWASP • Журналы приложений", url: "https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html" },
    ]
  },
  {
    id: 17, moduleId: 3, code: "3.1", hoursTheory: 4,
    topicId: "docker_k8s", illustration: "docker",
    title: "Контейнер для сервиса заметок",
    tags: ["Docker", "Dockerfile", "Compose"],
    goal: "Подготовь запуск приложения на чистой машине с теми же зависимостями.",
    lesson: "Образ задаёт файлы и инструкции запуска, контейнер — работающий экземпляр. Для SQLite выдели каталог с правом записи и определи, что должно сохраниться при пересоздании контейнера.",
    result: "Добавь в README команды старта и остановки. Тестовая заметка остаётся после пересоздания, временные файлы и локальная база исключены из образа.",
    question: "Почему база исчезла после замены контейнера?",
    answer: "Данные в записываемом слое принадлежат конкретному контейнеру. Для постоянных данных нужен отдельный том или внешнее хранилище.",
    tasks: [
      { id: "w17-v2-1", hours: 3, text: "Собери образ сервиса с SQLite и опиши локальный запуск в Compose. Привяжи порт к localhost." },
      { id: "w17-t2", hours: 3, text: "Выдели установку зависимостей в отдельный слой. Выбери минимальный базовый образ и пользователя без прав root." },
      { id: "w17-t3", hours: 3, text: "Объясни, какие каталоги нужны для записи, зачем ограничивать привилегии и почему сервису заметок не нужен Docker socket." },
      { id: "w17-v2-4", hours: 3, text: "Проверь запуск, создание заметки и сохранность после пересоздания контейнера с тем же томом. Опиши остановку и резервное копирование." },
    ],
    resources: [
      { tasks: [1, 2, 3], lang: "RU", title: "FastAPI в контейнерах • Docker", url: "https://fastapi.tiangolo.com/ru/deployment/docker/", intro: true },
      { tasks: [1], lang: "EN", title: "Docker • Первое приложение Compose", url: "https://docs.docker.com/compose/gettingstarted/" },
      { tasks: [2, 3], lang: "EN", title: "Docker • Сборка образов", url: "https://docs.docker.com/build/building/best-practices/" },
      { tasks: [4], lang: "EN", title: "Docker • Тома", url: "https://docs.docker.com/engine/storage/volumes/" },
      { tasks: [3], lang: "EN", title: "OWASP • Защита Docker", url: "https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html" },
    ]
  },
  {
    id: 18, moduleId: 3, code: "3.2", hoursTheory: 5,
    topicId: "docker_k8s", illustration: "k8s",
    title: "Инфраструктура как код и управление секретами",
    tags: ["IaC", "Kubernetes", "RBAC", "Vault"],
    goal: "Научись читать декларативную конфигурацию и документировать минимальные права без развёртывания кластера.",
    lesson: "Манифест задаёт желаемое состояние. Для приложения зафиксируй образ, пользователя, тома и необходимые права. Base64 лишь кодирует данные. Управление секретами включает выдачу, ограничение времени жизни, ротацию и отзыв.",
    result: "Сохрани манифест, две проверки и схему жизненного цикла. Явно укажи, проверялся ли запуск в кластере и что осталось предположением.",
    question: "Что произойдёт при readOnlyRootFilesystem с локальной SQLite?",
    answer: "Для файла базы и его служебных файлов нужен отдельный доступный для записи каталог. Его задают явно и проверяют при запуске.",
    tasks: [
      { id: "w18-v2-1", hours: 4, text: "Составь учебный Deployment по документации Kubernetes. Подпиши назначение контейнера, ServiceAccount и тома. Достаточно локального YAML." },
      { id: "w18-t2", hours: 3, text: "Опиши в таблице роль приложения и роль оператора. Определи, нужен ли приложению вообще доступ к API Kubernetes." },
      { id: "w18-t3", hours: 3, text: "Задай securityContext для непривилегированного процесса и доступный для записи том SQLite. Преврати два требования к YAML в проверки конфигурации для CI." },
      { id: "w18-v2-4", hours: 3, text: "Нарисуй выдачу и отзыв временного секрета на примере Vault. Назови владельца, срок и действия при ошибке обновления. Используй только условные значения." },
    ],
    resources: [
      { tasks: [1, 2], lang: "RU", title: "Kubernetes • Основы", url: "https://kubernetes.io/ru/docs/tutorials/kubernetes-basics/", intro: true },
      { tasks: [1], lang: "EN", title: "Kubernetes • Deployment", url: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/" },
      { tasks: [2], lang: "EN", title: "Kubernetes • Практики RBAC", url: "https://kubernetes.io/docs/concepts/security/rbac-good-practices/" },
      { tasks: [3], lang: "EN", title: "Kubernetes • Security Context", url: "https://kubernetes.io/docs/tasks/configure-pod-container/security-context/" },
      { tasks: [4], lang: "EN", title: "Kubernetes • Обращение с Secrets", url: "https://kubernetes.io/docs/concepts/security/secrets-good-practices/" },
      { tasks: [4], lang: "EN", title: "Vault • Срок действия и отзыв", url: "https://developer.hashicorp.com/vault/docs/concepts/lease" },
    ]
  },
  {
    id: 19, moduleId: 3, code: "3.3", hoursTheory: 4,
    topicId: "cicd", illustration: "cicd",
    title: "CI для Python • Один рабочий процесс",
    tags: ["CI", "GitHub-Actions", "GitLab"],
    goal: "Автоматизируй тесты и сборку сервиса в GitHub Actions. Для GitLab достаточно сравнения понятий.",
    lesson: "Событие запускает рабочий процесс. Задание выполняется на runner и состоит из шагов. Отчёт о тестах можно сохранить как артефакт. Сборка должна зависеть от успешных тестов.",
    result: "Покажи два прогона одного PR. В первом тест остановил сборку, во втором образ собран. По журналу понятно, какой шаг потребовал правки.",
    question: "Что должен увидеть автор изменения при падении теста?",
    answer: "Название задания, идентификатор версии, ожидаемый и фактический результат и команду для локального повторения.",
    tasks: [
      { id: "w19-t1", hours: 3, text: "Сопоставь workflow, job, step, runner и artifact с понятиями GitLab CI. Нарисуй порядок выполнения." },
      { id: "w19-t2", hours: 4, text: "Настрой запуск форматирования, pytest и сборки образа для PR. Добавь проверки конфигурации из прошлой недели." },
      { id: "w19-t3", hours: 3, text: "Ограничь права процесса чтением кода, опиши выбор версий внешних компонентов и хранение параметров. Для тестов используй вымышленные значения." },
      { id: "w19-v2-4", hours: 2, text: "Сохрани отчёт о тестах. Смоделируй ошибку обычным неверным ожиданием длины строки в учебной ветке, затем верни верный тест." },
    ],
    resources: [
      { tasks: [1], lang: "EN", title: "GitLab • Основы CI/CD", url: "https://docs.gitlab.com/ci/quick_start/" },
      { tasks: [2, 4], lang: "RU", title: "GitHub Actions • Тестирование Python", url: "https://docs.github.com/ru/actions/tutorials/build-and-test-code/python" },
      { tasks: [3], lang: "RU", title: "GitHub Actions • Безопасное использование", url: "https://docs.github.com/ru/actions/reference/security/secure-use" },
      { tasks: [4], lang: "RU", title: "GitHub Actions • Артефакты", url: "https://docs.github.com/ru/actions/tutorials/store-and-share-data" },
    ]
  },
  {
    id: 20, moduleId: 3, code: "3.4", hoursTheory: 4,
    topicId: "cicd", illustration: "cicd",
    title: "Разбор отчётов и диалог с разработчиком",
    tags: ["SAST", "DAST", "SCA", "Triage"],
    goal: "Научись принимать решения по готовым сообщениям и объяснять их команде.",
    lesson: "SAST анализирует код, SCA относится к составу зависимостей, DAST наблюдает поведение работающего приложения. Входные данные практикума — три вымышленных уведомления. A и B описывают один устаревший пакет в одной сборке. У C нет номера сборки.",
    result: "В журнале три исходные записи и две независимые задачи. Неопределённость по C сохранена, а для A есть критерий приёмки.",
    question: "Почему отсутствие версии у C не означает ложное срабатывание?",
    answer: "Пока нельзя связать сообщение со сборкой. Запроси идентификатор артефакта и версию компонента, сохрани статус «нужны данные».",
    tasks: [
      { id: "w20-v2-1", hours: 3, text: "Составь таблицу SAST, SCA, DAST и контроля публикации секретов. Укажи вид входных данных, ограничения и адресата отчёта." },
      { id: "w20-v2-2", hours: 4, text: "Создай три карточки по условию. Свяжи A и B, сохрани оба источника. Для C напиши запрос на недостающие данные." },
      { id: "w20-v2-3", hours: 4, text: "Для A задано доступное совместимое обновление. Составь план изменения, регрессионный тест и условие возврата версии." },
      { id: "w20-v2-4", hours: 3, text: "Разыграй обсуждение с разработчиком. Зафиксируй решение, владельца, срок и свидетельство, после которого можно закрыть задачу." },
    ],
    resources: [
      { tasks: [1, 2], lang: "EN", title: "NIST • SSDF 1.1", url: "https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf" },
      { tasks: [1], lang: "EN", title: "OWASP • Управление секретами", url: "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html" },
      { tasks: [3, 4], lang: "RU", title: "GitHub • Создание задачи", url: "https://docs.github.com/ru/issues/tracking-your-work-with-issues/using-issues/creating-an-issue" },
    ]
  },
  {
    id: 21, moduleId: 3, code: "3.5", hoursTheory: 3,
    topicId: "cicd", illustration: "cicd",
    title: "Состав релиза и обновление зависимостей",
    tags: ["SBOM", "SPDX", "SCA", "CVE"],
    goal: "Свяжи версию приложения с перечнем компонентов и решением об обновлении.",
    lesson: "SBOM — перечень компонентов конкретной поставки. Lock-файл помогает воспроизвести выбранные версии. Состав репозитория может отличаться от содержимого готового образа. Явно указывай, к какому объекту относится документ.",
    result: "Подготовь записку об обновлении с двумя версиями, результатом CI и границами SBOM. Учебный пример явно обозначь.",
    question: "Достаточно ли SBOM для решения о выпуске?",
    answer: "Это инвентаризация. Нужны данные о применимости сообщения, влиянии на продукт, доступности исправления и результате тестов.",
    tasks: [
      { id: "w21-t1", hours: 3, text: "Покажи прямую и транзитивную зависимость на примере сервиса. Объясни назначение CVE, SBOM и lock-файла." },
      { id: "w21-v2-2", hours: 4, text: "Экспортируй SBOM репозитория в формате SPDX или возьми учебный пример SPDX. Подпиши источник и версию." },
      { id: "w21-v2-3", hours: 3, text: "Для учебного обновления опиши, когда приостанавливается выпуск, кто принимает остаточный риск и до какого числа действует исключение." },
      { id: "w21-v2-4", hours: 2, text: "Обнови одну совместимую зависимость в отдельной ветке. Сравни состав до и после, приложи результат тестов и план отката." },
    ],
    resources: [
      { tasks: [1, 2, 4], lang: "RU", title: "GitHub • Экспорт SBOM", url: "https://docs.github.com/ru/code-security/supply-chain-security/understanding-your-software-supply-chain/exporting-a-software-bill-of-materials-for-your-repository" },
      { tasks: [3], lang: "EN", title: "FIRST • Руководство по CVSS 4.0", url: "https://www.first.org/cvss/v4.0/user-guide" },
      { tasks: [4], lang: "RU", title: "GitHub Actions • Тестирование Python", url: "https://docs.github.com/ru/actions/tutorials/build-and-test-code/python" },
      { tasks: [1], lang: "EN", title: "OWASP • Цепочка поставок ПО", url: "https://cheatsheetseries.owasp.org/cheatsheets/Software_Supply_Chain_Security_Cheat_Sheet.html" },
    ]
  },
  {
    id: 22, moduleId: 3, code: "3.6", hoursTheory: 4,
    topicId: "cicd", illustration: "cicd",
    title: "Релиз • Решение и сопровождение",
    tags: ["Release", "CI", "SSDLC", "Incident"],
    goal: "Подготовь один воспроизводимый выпуск сервиса и отрепетируй действия после него.",
    lesson: "Для выпуска команда собирает подтверждения по одной версии кода. Раздели обязательные проверки и допустимые исключения. На случай отказа нужны владелец, критерий остановки, порядок возврата и уведомление пользователей.",
    result: "Сохрани release.md и проведи семиминутный показ. Если можешь повторить запуск и защитить два решения, переходи к неделе 27 и готовь отклики.",
    question: "Что делать, когда для обязательной проверки нет отчёта?",
    answer: "Сохранить статус «не проверено», запросить результат для нужной версии. До этого остановить выпуск либо оформить согласованное исключение по правилам команды.",
    tasks: [
      { id: "w22-v2-1", hours: 4, text: "Свяжи требование, тест, версию кода, результат CI и состав релиза в одной таблице. Отметь непроверенные допущения." },
      { id: "w22-v2-2", hours: 3, text: "Проведи настольное упражнение. После обновления часть пользователей не видит сохранённую дату. Распредели роли и подготовь уведомление без данных пользователей." },
      { id: "w22-v2-3", hours: 4, text: "Оформи решение о выпуске с условиями остановки. Опиши возврат версии и способ убедиться, что данные совместимы." },
      { id: "w22-v2-4", hours: 3, text: "Собери демонстрацию из README, схемы, PR и отчёта. Объясни, где в процессе уместны SAST, SCA и DAST и какие проверки реально выполнялись." },
    ],
    resources: [
      { tasks: [1, 3], lang: "EN", title: "NIST • SSDF 1.1", url: "https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf" },
      { tasks: [2], lang: "EN", title: "OWASP • Журналы приложений", url: "https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html" },
      { tasks: [4], lang: "RU", title: "GitHub • Содержание README", url: "https://docs.github.com/ru/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes" },
    ]
  },
  {
    id: 23, moduleId: 4, code: "4.1", hoursTheory: 5,
    topicId: "llm_agents", illustration: "ai_llm",
    title: "ИИ в продукте • Границы функции",
    tags: ["LLM", "OWASP", "Privacy"],
    goal: "Спроектируй необязательную функцию «Сводка заметок» на вымышленных примерах.",
    lesson: "Генерация текста вероятностна. Определи, какие данные разрешено использовать, что пользователь проверяет сам и как интерфейс обозначает неопределённость. Все упражнения можно выполнить без внешней модели.",
    result: "Сохрани макет и набор примеров. Каждый факт можно связать с источником. Сохранение сводки требует отдельного решения пользователя.",
    question: "Как отличить правдоподобный ответ от подтверждённого?",
    answer: "Сопоставить утверждения с доступными пользователю источниками и явно отметить то, что нельзя подтвердить.",
    tasks: [
      { id: "w23-v2-1", hours: 4, text: "Нарисуй путь от выбранных заметок до черновика сводки и пометь границы передачи данных." },
      { id: "w23-v2-2", hours: 3, text: "Сопоставь три риска OWASP для LLM с требованиями к данным, полномочиям и отображению ответа." },
      { id: "w23-v2-3", hours: 3, text: "Нарисуй два состояния интерфейса — сводка со ссылками на источники и отказ при нехватке данных." },
      { id: "w23-v2-4", hours: 2, text: "Составь пять вымышленных заметок и ожидаемые факты для оценки качества сводки." },
    ],
    resources: [
      { tasks: [1, 2, 3, 4], lang: "EN", title: "OWASP • Риски приложений с LLM", url: "https://genai.owasp.org/llm-top-10/" },
      { tasks: [3, 4], lang: "EN", title: "Hugging Face • Карточки моделей", url: "https://huggingface.co/docs/hub/model-cards" },
    ]
  },
  {
    id: 24, moduleId: 4, code: "4.2", hoursTheory: 5,
    topicId: "llm_agents", illustration: "ai_llm",
    title: "RAG, инструменты и MCP",
    tags: ["MCP", "RAG", "ACL"],
    goal: "Определи границы доступа к документам и действиям помощника.",
    lesson: "RAG добавляет к запросу отобранные документы. Решение о доступности принимает приложение до передачи контекста модели. MCP задаёт взаимодействие с инструментами. Полномочия и подтверждения проектируют отдельно.",
    result: "В схеме есть проверка прав, шесть ожидаемых решений и ветка отмены без изменения данных.",
    question: "Кто решает, можно ли передать документ модели?",
    answer: "Приложение с актуальным контекстом пользователя и политикой доступа. Модель получает только разрешённый набор.",
    tasks: [
      { id: "w24-v2-1", hours: 3, text: "Покажи на схеме индекс, поиск, фильтр прав и генерацию ответа. Возьми документы двух учебных пользователей." },
      { id: "w24-v2-2", hours: 4, text: "Составь карточку MCP-инструмента чтения с целью, параметрами, разрешениями и условиями отказа." },
      { id: "w24-v2-3", hours: 3, text: "Заполни матрицу допуска для трёх документов и двух пользователей. Покажи, что изменится после отзыва доступа." },
      { id: "w24-v2-4", hours: 3, text: "Спроектируй экран подтверждения для отдельного действия записи. Укажи, что увидит пользователь при отмене." },
    ],
    resources: [
      { tasks: [1, 3], lang: "EN", title: "OWASP • Защита RAG", url: "https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html" },
      { tasks: [2, 4], lang: "EN", title: "MCP • Практики безопасности", url: "https://modelcontextprotocol.io/specification/latest/basic/security_best_practices" },
    ]
  },
  {
    id: 25, moduleId: 4, code: "4.3", hoursTheory: 3,
    topicId: "llm_agents", illustration: "ai_llm",
    title: "Поставка моделей и происхождение данных",
    tags: ["ML", "SBOM", "safetensors"],
    goal: "Составь паспорт компонента без загрузки и исполнения модели.",
    lesson: "Формат файла, происхождение и качество модели требуют отдельных решений. Pickle допускает исполнение кода при восстановлении объектов. Safetensors хранит тензоры, но сам по себе не подтверждает происхождение и качество весов.",
    result: "Оформи два решения по паспорту — с полными и с неполными данными. Объясни основания каждого.",
    question: "Доказывает ли совпадение контрольной суммы благонадёжность модели?",
    answer: "Оно связывает файл с эталоном. Ещё нужны доверие к источнику, проверка лицензии и оценка пригодности для задачи.",
    tasks: [
      { id: "w25-v2-1", hours: 3, text: "Составь паспорт вымышленной модели с поставщиком, версией, лицензией, форматом и источником контрольной суммы." },
      { id: "w25-v2-2", hours: 3, text: "Сравни документацию pickle и safetensors. Запиши допустимые форматы и правила согласования исключений." },
      { id: "w25-v2-3", hours: 4, text: "Определи условия принятия компонента при неизвестном происхождении. Назначь ответственного и список необходимых документов." },
      { id: "w25-v2-4", hours: 2, text: "Добавь в паспорт связь с версией приложения и план возврата к предыдущему компоненту." },
    ],
    resources: [
      { tasks: [1, 3, 4], lang: "EN", title: "Hugging Face • Карточки моделей", url: "https://huggingface.co/docs/hub/model-cards" },
      { tasks: [2], lang: "EN", title: "Python • Ограничения pickle", url: "https://docs.python.org/3/library/pickle.html" },
      { tasks: [2], lang: "EN", title: "Hugging Face • Safetensors", url: "https://huggingface.co/docs/safetensors/index" },
    ]
  },
  {
    id: 26, moduleId: 4, code: "4.4", hoursTheory: 4,
    topicId: "llm_agents", illustration: "ai_llm",
    title: "Оценка сводок и решение о запуске",
    tags: ["LLM", "UX", "Metrics"],
    goal: "Сравни две версии функции на одном наборе учебных данных.",
    lesson: "Для маленького набора полезнее показать примеры ошибок и абсолютные числа. Отдельно оцени точность фактов, наличие источников и поведение при нехватке информации.",
    result: "Приложи десять оценок и одно обоснованное решение. Ясно отдели результаты ручной симуляции от эксперимента с моделью.",
    question: "Можно ли переносить результат пяти примеров на всех пользователей?",
    answer: "Такая выборка позволяет обсудить отдельные сценарии. Для оценки реального качества нужны представительные данные и согласованная методика.",
    tasks: [
      { id: "w26-v2-1", hours: 4, text: "Для пяти примеров недели 23 подготовь по две учебные сводки вручную и обозначь их происхождение." },
      { id: "w26-v2-2", hours: 4, text: "Составь таблицу «ожидаемый факт / подтверждение / источник / решение». Независимо оцени каждый вариант." },
      { id: "w26-v2-3", hours: 3, text: "Покажи на макете один спорный ответ и способ сообщить об ошибке без передачи текста личных заметок." },
      { id: "w26-v2-4", hours: 3, text: "Напиши рекомендацию о запуске, укажи ограничения выборки и условие отключения функции." },
    ],
    resources: [
      { tasks: [1, 2], lang: "EN", title: "Hugging Face • Карточки моделей", url: "https://huggingface.co/docs/hub/model-cards" },
      { tasks: [3, 4], lang: "EN", title: "OWASP • Риски приложений с LLM", url: "https://genai.owasp.org/llm-top-10/" },
      { tasks: [3, 4], lang: "EN", title: "OWASP • Защита RAG", url: "https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html" },
    ]
  },
  {
    id: 27, moduleId: 5, code: "5.1", hoursTheory: 2,
    topicId: "career_prep", illustration: "career",
    title: "Портфолио • Один законченный кейс",
    tags: ["GitHub", "Portfolio", "README"],
    goal: "Собери доказательства навыков из уже выполненных работ в одном репозитории.",
    lesson: "Читателю важно за минуту понять задачу, роль автора и результат. В начале README дай ссылку на демонстрацию и способ запуска. После этого изложи два инженерных решения, компромиссы и ограничения.",
    result: "Посторонний читатель может запустить проект, найти тест конкретного требования и объяснить твой вклад. Приложение с ИИ для этого не требуется.",
    question: "Что показать, если на демонстрацию дали одну минуту?",
    answer: "Один пользовательский сценарий, правило на сервере и тест этого правила в CI. Закончи ограничением и следующим шагом.",
    tasks: [
      { id: "w27-v2-1", hours: 5, text: "Проверь запуск сервиса и тестов из чистого каталога. Убери зависимость от локальных файлов компьютера, приложи версию среды." },
      { id: "w27-v2-2", hours: 5, text: "Свяжи макет, матрицу доступа, DFD, два требования ASVS, PR и результат CI. Укажи, какие проверки действительно запускались." },
      { id: "w27-v2-3", hours: 3, text: "Напиши кейс «Как я связал видимость данных на экране с правами в API». Покажи одно решение, которое поменялось после теста или обсуждения." },
      { id: "w27-t4", hours: 2, text: "Подготовь README, скриншоты на вымышленных данных и трёхминутную демонстрацию. Отметь ограничения входа и непроверенные части." },
    ],
    resources: [
      { tasks: [3, 4], lang: "RU", title: "GitHub • Оформление Markdown", url: "https://docs.github.com/ru/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax", intro: true },
      { tasks: [2], lang: "RU", title: "GitHub • Создание схем Mermaid", url: "https://docs.github.com/ru/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams", intro: true },
      { tasks: [1, 4], lang: "RU", title: "GitHub • Содержание README", url: "https://docs.github.com/ru/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes" },
      { tasks: [2, 3], lang: "RU", title: "GitHub • О pull request", url: "https://docs.github.com/ru/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests" },
    ]
  },
  {
    id: 28, moduleId: 5, code: "5.2", hoursTheory: 4,
    topicId: "career_prep", illustration: "career",
    title: "Пробное интервью и первые отклики",
    tags: ["Junior", "Interview", "CV"],
    goal: "Подбери подходящие вакансии и аргументируй каждый навык конкретным примером.",
    lesson: "Для каждой вакансии раздели обязательные и желательные требования. Опыт дизайна полезен там, где нужно уточнить требования, объяснить последствия для пользователя и согласовать решение с разработчиком.",
    result: "Есть резюме, три разбора вакансий и запись интервью. Оцени каждый ответ по шкале 0 — не объяснил, 1 — описал идею, 2 — показал на проекте и назвал ограничение. Для каждого нуля назначь повтор.",
    question: "Как объяснить смену профессии, не преувеличивая опыт?",
    answer: "Расскажи о решении из дизайна, которое потребовало согласовать доступ к данным, затем покажи собственную реализацию в учебном сервисе. Чётко обозначь свою роль в каждом случае.",
    tasks: [
      { id: "w28-v2-1", hours: 3, text: "Выбери три открытые позиции Junior AppSec или стажировки. Сохрани даты и составь таблицу «требование → мой пример → пробел → следующий шаг»." },
      { id: "w28-v2-2", hours: 4, text: "Проведи интервью на 35 минут. Выдели 5 минут на рассказ о себе, 10 на HTTP и права, 10 на PR и CI, 10 на обратную связь. Повтори вопросы недель 4, 9, 12, 15, 20 и 22." },
      { id: "w28-v2-3", hours: 2, text: "Составь резюме на одну страницу. Раздели коммерческий опыт и учебный проект. Для двух требований вакансии напиши по одному доказательству со ссылкой." },
      { id: "w28-v2-4", hours: 5, text: "Подготовь несколько адресных откликов. Заведи личный трекер ответов и запланируй повтор самого слабого раздела через неделю." },
    ],
    resources: [
      { tasks: [1, 3, 4], lang: "RU", title: "Хабр Карьера • Вакансии", url: "https://career.habr.com/vacancies" },
      { tasks: [2], lang: "EN", title: "OWASP • Требования ASVS", url: "https://owasp.org/www-project-application-security-verification-standard/" },
      { tasks: [2], lang: "RU", title: "GitHub Actions • Тестирование Python", url: "https://docs.github.com/ru/actions/tutorials/build-and-test-code/python" },
    ]
  },
]

export const ROADMAP_WEEKS = lessons.map(week => {
  const hoursTotal = week.tasks.reduce((sum, task) => sum + task.hours, 0)
  return {
    ...week,
    ...chapters[week.id],
    hoursTotal,
    hoursPractice: hoursTotal - week.hoursTheory,
    optional: week.moduleId === 4,
  }
})

export const CORE = ROADMAP_WEEKS.filter(week => !week.optional)
export const OPTIONAL = ROADMAP_WEEKS.filter(week => week.optional)

export function routeFor(week) {
  return week.optional ? OPTIONAL : CORE
}

export function taskResources(week, index) {
  return week.resources.filter(resource => resource.tasks.includes(index + 1))
}

export function calculateProgress(completedTasks) {
  const weekStats = {}
  const moduleStats = {}
  function summary(weeks) {
    const tasks = weeks.flatMap(week => week.tasks)
    const done = tasks.filter(task => completedTasks[task.id])
    const hours = list => list.reduce((sum, task) => sum + task.hours, 0)
    return {
      totalTasks: tasks.length, doneTasks: done.length,
      totalHours: hours(tasks), doneHours: hours(done),
      percent: Math.round(done.length * 100 / tasks.length)
    }
  }
  for (const week of ROADMAP_WEEKS) {
    const { totalTasks: total, doneTasks: done, percent, doneHours } = summary([week])
    const status = done === 0 ? 'todo' : done === total ? 'done' : 'in_progress'
    weekStats[week.id] = { total, done, percent, doneHours, status }
  }
  for (const mod of MODULES) {
    moduleStats[mod.id] = summary(ROADMAP_WEEKS.filter(week => week.moduleId === mod.id))
  }
  const main = summary(CORE)
  return {
    ...main, overallPercent: main.percent, weekStats, moduleStats,
    completedWeeksCount: CORE.filter(week => weekStats[week.id].status === 'done').length,
    fullPercent: summary(ROADMAP_WEEKS).percent
  }
}
