---
title: Журнал событий аналитики
date: 2026-12-09
tags: [analytics, events, zerno7]
---

# Журнал событий аналитики

Каталог всех 20 событий сайта по [data-schema.md](data-schema.md) (раздел 3): 6 автособытий GA4 (расширенная статистика без кода после подключения тега на этапе 2) и 14 событий, реализованных в коде.

Единственное место вызова `gtag('event', ...)` — `js/analytics.js` (строка 61, функция `Z7.track`). События по клику с атрибутом `data-event` обрабатывает общий делегат `handleEventClick` в `js/analytics.js` (строки 65–102), передавая только разрешённые для события параметры из `Z7_EVENT_PARAMS`. Имена событий и параметров заданы в `snake_case` (до 40 символов), значения не длиннее 100 символов; имя, телефон и e-mail посетителя в GA4 не передаются.

## Программируемые события (14)

| № | Событие | Тип | Где отправляется (файл и строка) | Параметры и примеры значений | Как |
|---|---|---|---|---|---|
| 7 | `generate_lead` (ключевое) | рекоменд. | `js/form.js:178` (диспетчер `js/analytics.js:61`) | `lead_course`: `"latte_art"`, `lead_source`: `"direct"` | `Z7.track` |
| 8 | `cta_click` | своё | `index.html:52, 71, 267`, `courses.html:52`, `menu.html:52`, `beans.html:52, 223`, `latte-guide.html:52, 153`, `contacts.html:52`, `thanks.html:52`, `privacy.html:52`, `404.html:52`, `js/courses.js:58`, `js/quiz.js:174` | `button_name`: `"hero_trial"`, `page_section`: `"hero"` | `data-event` |
| 9 | `view_course` | своё | `index.html:90, 105, 120, 135`, `courses.html:70, 89, 105, 121` | `course_name`: `"barista_basic"` | `data-event` |
| 10 | `select_course_date` | своё | `js/courses.js:48` | `course_name`: `"barista_basic"`, `start_date`: `"2026-12-01"` | `data-event` |
| 11 | `quiz_complete` | своё | `js/quiz.js:181` (диспетчер `js/analytics.js:61`) | `quiz_result`: `"latte_art"` | `Z7.track` |
| 12 | `menu_filter` | своё | `menu.html:70–74` (открытое расхождение: `menu.html:70` отправляет `filter_value = "all"` вне перечисления `docs/data-schema.md`, ожидает решения автора) | `filter_value`: `"lactose-free"` | `data-event` |
| 13 | `bean_view` | своё | `beans.html:82, 97, 113, 129, 145, 161` | `bean_name`: `"brazil-santos"`, `roast_level`: `"medium"` | `data-event` |
| 14 | `promo_copy` | своё | `latte-guide.html:142` | `promo_code`: `"LATTE10"` | `data-event` |
| 15 | `contact_click` (ключевое) | своё | `index.html:51, 285–286` (и шапка/подвал на всех страницах), `menu.html:187`, `contacts.html:155, 161`, `thanks.html:92`, `privacy.html:93, 97, 138` | `contact_type`: `"phone"` / `"email"` | `data-event` |
| 16 | `messenger_click` (ключевое) | своё | `contacts.html:176, 177` | `messenger`: `"telegram"` / `"whatsapp"` | `data-event` |
| 17 | `social_click` | своё | `index.html:293–295` (подвал на всех страницах), `thanks.html:103–105` | `network`: `"instagram"`, `page_section`: `"footer"` / `"thanks"` | `data-event` |
| 18 | `form_error` | своё | `js/form.js:195, 255` (диспетчер `js/analytics.js:61`) | `field_name`: `"phone"`, `error_type`: `"format"` | `Z7.track` |
| 19 | `map_open` (по выбору) | своё | `index.html:267`, `menu.html:188`, `contacts.html:190` | `map_service`: `"yandex"` | `data-event` |
| 20 | `gallery_view` (по выбору) | своё | `index.html:217, 224, 231, 238, 245, 252` | `photo_index`: `"1"` | `data-event` |

## Автособытия GA4 (6)

Собираются расширенной статистикой GA4 автоматически без дополнительного кода после установки тега в слот `<!-- ga4:start --><!-- ga4:end -->` на этапе 2.

| № | Событие | Тип | Когда отправляется | Параметры и примеры значений | Как |
|---|---|---|---|---|---|
| 1 | `page_view` | авто | Открытие любой страницы | `page_location`: `"https://.../courses.html"`, `page_title`: `"Курсы школы бариста"` | GA4 |
| 2 | `scroll` | авто | Прокрутка страницы до 90 % | `percent_scrolled`: `90` | GA4 |
| 3 | `click` | авто | Переход по ссылке на внешний сайт | `link_url`: `"https://t.me/zerno7_coffee"`, `outbound`: `true` | GA4 |
| 4 | `file_download` | авто | Скачивание PDF (`files/program-barista.pdf`, `files/latte-guide.pdf`) | `file_name`: `"latte-guide.pdf"`, `file_extension`: `"pdf"` | GA4 |
| 5 | `form_start` | авто | Первое взаимодействие с формой на `contacts.html` | `form_id`: `"lead-form"` | GA4 |
| 6 | `form_submit` | авто | Отправка формы на `contacts.html` | `form_id`: `"lead-form"` | GA4 |

Related: [data-schema.md](data-schema.md), [architecture.md](architecture.md), [spec.md](spec.md)
