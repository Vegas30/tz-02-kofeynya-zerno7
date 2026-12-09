| Ресурс | Ссылка или состояние |
|---|---|
| Сайт на Vercel | [tz-02-kofeynya-zerno7-l7a0uny0o-valuiskov-8463.vercel.app](https://tz-02-kofeynya-zerno7-l7a0uny0o-valuiskov-8463.vercel.app/) |
| Репозиторий | [tz-02-kofeynya-zerno7](https://github.com/Vegas30/tz-02-kofeynya-zerno7) (ветка `impl/gemini-4-hydrogen`) |
| Документация | [Оглавление](docs/INDEX.md) |
| План и текущий статус | [Задачи](docs/tasks.md#текущий-статус) |
| События аналитики | [docs/events.md](docs/events.md) |
| Изображения | [Источники и ограничения](docs/images.md) |
| Журнал запросов | [docs/prompts.md](docs/prompts.md) |

# «Зерно 7» — статический сайт кофейни и школы бариста

Статический сайт без сборки и сторонних библиотек (чистый HTML, CSS, JavaScript), открывается напрямую из файловой системы или с хостинга.

Реализованы:
- 8 основных страниц (`index.html`, `courses.html`, `menu.html`, `beans.html`, `latte-guide.html`, `contacts.html`, `thanks.html`, `privacy.html`) и `404.html`;
- стили `css/tokens.css`, `css/base.css`, `css/components.css`, `css/pages.css` в фирменной палитре (`#7A4A2A`, `#F6EFE6`, `#24211F`) со шрифтами `Unbounded` и `Inter`;
- скрипты `js/data.js`, `js/analytics.js`, `js/common.js`, `js/quiz.js`, `js/gallery.js`, `js/courses.js`, `js/menu.js`, `js/guide.js`, `js/form.js`, `js/thanks.js`;
- два PDF-документа: `files/program-barista.pdf` и `files/latte-guide.pdf`;
- каталог событий `docs/events.md` (все 14 программируемых событий и 6 автособытий GA4).

## Проверки

Автоматическая проверка структуры, разметки, цен, изображений и каталога событий (использует только стандартную библиотеку Python):

```powershell
python -X utf8 tools/check.py
```

Регрессионные тесты подготовки изображений (при установленном Pillow в `.venv`):

```powershell
.\.venv\Scripts\python.exe -I -X utf8 tools/test_prepare_images.py
```

## Пробелы

- **Демо-места на потоках:** значения `seatsFree` в `js/data.js` — условные демо-числа, не подключённые к реальной системе записи (один поток намеренно с `seatsFree: 0` для проверки неактивной кнопки).
- **Демо-режим формы:** **форма работает в демо-режиме, заявки не отправляются** (`ZERNO.form.endpoint = null` в `js/data.js`). Проверка полей, UTM-меток и `Z7.track` работает, при отправке имитируется ответ `ok: true` и происходит переход на `thanks.html?request_id=...`; личные данные никуда не передаются и не сохраняются. Подключение приёмника Apps Script запланировано на этап 3.
- **Аналитика GA4:** идентификатор `ZERNO.analytics.measurementId` равен `null`. Все вызовы идут через заглушку `gtag` в `js/analytics.js` в массив `dataLayer`; слот `<!-- ga4:start --><!-- ga4:end -->` подготовлен во всех HTML-файлах для этапа 2.
- **Lighthouse и адаптивность:** снимок Lighthouse главной страницы в мобильном режиме в `screens/lighthouse/` не сохранён (задача Q3), ручная проверка на ширинах 375, 768 и 1280 px (Q2) в полном объёме не проводилась.
- **Размер JS и журнал запросов:** `tools/check.py` выдаёт предупреждения (WARN) о превышении целевого объёма JS (1022 строки без `data.js` при цели до 600) и количестве записей в `docs/prompts.md` (6 записей при требовании не меньше 11).
- **Изображения и исходные данные (T0.6, T0.1, T0.7):** версия модели Gemini, дата генерации и условия коммерческого использования для набора в `img/` не подтверждены автором; остаются визуальные замечания к `class-01.webp` и `guide-step-4.webp`; адреса соцсетей и контакты мессенджеров требуют подтверждения.

Не получилось: сделать и сохранить мобильный снимок Lighthouse в `screens/lighthouse/` (Q3), провести ручную проверку вёрстки на контрольных ширинах (Q2) и сократить объём JS до 600 строк в рамках задачи документации.
Нейросеть использовалась для: создания HTML-страниц, CSS-стилей, JS-скриптов, генерации PDF-документов (`files/program-barista.pdf`, `files/latte-guide.pdf`), ведения `docs/events.md` и актуализации `README.md`.
