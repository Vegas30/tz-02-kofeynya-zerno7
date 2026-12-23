---
title: Журнал событий аналитики
date: 2026-12-23
tags: [analytics, events, zerno7]
---

# Журнал событий аналитики

Каталог всех 20 событий сайта по [data-schema.md](data-schema.md) (раздел 3): 6 автособытий GA4 и 14 событий, реализованных в коде. Наличие вызова в коде не доказывает получение события ресурсом.

Единственное место вызова `gtag('event', ...)` — `js/analytics.js` (строка 61, функция `Z7.track`). События по клику с атрибутом `data-event` обрабатывает общий делегат `handleEventClick` в `js/analytics.js` (строки 65–102), передавая только разрешённые для события параметры из `Z7_EVENT_PARAMS`. Имена событий и параметров заданы в `snake_case` (до 40 символов), значения не длиннее 100 символов; имя, телефон и e-mail посетителя не включаются в параметры обработчиком кликов.

## Подключение и статус проверки

- Пользователь подтвердил 23 декабря 2026 года веб-поток `G-LTMC08YED3` и сообщил, что до этой правки видел события в Tag Assistant и Realtime, кроме `messenger_click`. Это свидетельство пользователя, а не повторный тест исполнителя.
- В локальных файлах на всех 9 страницах установлен прямой загрузчик `/gtag/js?id=G-LTMC08YED3` и ровно один `gtag('config', 'G-LTMC08YED3')` в `<head>`: `404.html:42–50`, остальные страницы `25–33`. Загрузчик контейнера `gtm.js` больше не используется. Отдельного ручного `page_view` нет.
- Все 11 Telegram-ссылок и одна WhatsApp-ссылка размечены как `messenger_click`. Изменены 10 ссылок Telegram, ранее имевших `social_click`; кнопки Telegram/WhatsApp на контактах уже были размечены правильно. При слиянии с `origin/main` (`80cdf4f`) сохранены обновлённые адреса соцсетей: Telegram проекта `https://t.me/zerno7coffee` и Instagram `https://www.instagram.com/zerno7.coffee/`; отдельная контактная ссылка школы `https://t.me/zerno7_school` сохранена. Instagram/VK сохраняют `social_click`; один клик Telegram не создаёт дополнительный `social_click`.
- При разрешении конфликтов защищённый `js/data.js` не редактировался: сохранена версия `origin/main` с обновлёнными адресами соцсетей. Его `analytics.measurementId: null` — исходная заготовка, не источник действующей конфигурации и не выключатель тега, см. D4 и [architecture.md](architecture.md#4-содержимое-head).
- `node --test tools/test_analytics.js`: 6 тестов, 6 PASS, 0 FAIL. Проверены настоящий inline-код тега, порядок `js` → `config` → событие, все 12 ссылок мессенджеров (прямой клик и клик по дочернему элементу), 20 ссылок Instagram/VK, разрешённые параметры, недоступный `sessionStorage` и сохранение четырёх UTM. Тесты выполняются в Node VM без Google; они проверяют очередь и делегат, а не сеть или приём событий ресурсом.
- Полный локальный вывод тестов и валидатора: [screens/analytics/ga4-2026-12-23.txt](../screens/analytics/ga4-2026-12-23.txt). После публикации исправлений нужно повторить проверку ниже. Новые браузерная проверка, Lighthouse и настройка ресурса GA4 исполнителем не выполнялись; доступ Viewer и настройка ключевых событий не подтверждены.

## Локальная проверка этапа 3

23 декабря 2026 года исправлен D2 и подготовлен приёмник. `tools/test_leads.js` исполняет настоящие `form.js`/`analytics.js` и `Code.gs` с заменителями сервисов: проверяются все четыре типа `form_error`, отсутствие `generate_lead` в демо и при ошибке/повторе, единственный лид после `ok: true`, состав параметров без PII и ограничение `lead_source` 100 символами. Это проверка очереди, не доставки в GA4. Полный финальный лог — [screens/leads/receiver-2026-12-23.txt](../screens/leads/receiver-2026-12-23.txt), облачные испытания — [leads-receiver.md](leads-receiver.md).

## Программируемые события (14)

| № | Событие | Тип | Где отправляется (файл и строка) | Параметры и примеры значений | Как |
|---|---|---|---|---|---|
| 7 | `generate_lead` (ключевое) | рекоменд. | `js/form.js:232` (диспетчер `js/analytics.js:61`); только после ответа реального приёмника `ok: true`, не в демо-режиме | `lead_course`: `"latte_art"`, `lead_source`: `"direct"` | `Z7.track` |
| 8 | `cta_click` | своё | `index.html:68,87,286`, `courses.html:68`, `menu.html:68`, `beans.html:68,239`, `latte-guide.html:68,169`, `contacts.html:68`, `thanks.html:68`, `privacy.html:68`, `404.html:85`, `js/courses.js:58`, `js/quiz.js:174` | `button_name`: `"hero_trial"`, `page_section`: `"hero"` | `data-event` |
| 9 | `view_course` | своё | `index.html:106,121,136,151`, `courses.html:86,105,121,137` | `course_name`: `"barista_basic"` | `data-event` |
| 10 | `select_course_date` | своё | `js/courses.js:48` | `course_name`: `"barista_basic"`, `start_date`: `"2026-12-01"` | `data-event` |
| 11 | `quiz_complete` | своё | `js/quiz.js:181` (диспетчер `js/analytics.js:61`) | `quiz_result`: `"latte_art"` | `Z7.track` |
| 12 | `menu_filter` | своё | `menu.html:86,87,88,89,90`, (открытое расхождение: `menu.html:86` отправляет `filter_value = "all"` вне перечисления `docs/data-schema.md`, ожидает решения автора) | `filter_value`: `"lactose-free"` | `data-event` |
| 13 | `bean_view` | своё | `beans.html:98,113,129,145,161,177` | `bean_name`: `"brazil-santos"`, `roast_level`: `"medium"` | `data-event` |
| 14 | `promo_copy` | своё | `latte-guide.html:158` | `promo_code`: `"LATTE10"` | `data-event` |
| 15 | `contact_click` (ключевое) | своё | `index.html:67,304,305`, `courses.html:67,225,226`, `menu.html:67,203,227,228`, `beans.html:67,257,258`, `latte-guide.html:67,187,188`, `contacts.html:67,171,177,205,229,230`, `thanks.html:67,108,140,141`, `privacy.html:67,109,113,154,174,175`, `404.html:84,127,128` | `contact_type`: `"phone"` / `"email"` | `data-event` |
| 16 | `messenger_click` (ключевое) | своё | `index.html:314`, `courses.html:235`, `menu.html:237`, `beans.html:267`, `latte-guide.html:197`, `contacts.html:192,193,239`, `thanks.html:121,150`, `privacy.html:184`, `404.html:137` | `messenger`: `"telegram"` / `"whatsapp"` | `data-event` |
| 17 | `social_click` | своё | `index.html:312,313`, `courses.html:233,234`, `menu.html:235,236`, `beans.html:265,266`, `latte-guide.html:195,196`, `contacts.html:237,238`, `thanks.html:119,120,148,149`, `privacy.html:182,183`, `404.html:135,136` | `network`: `"instagram"` / `"vk"`, `page_section`: `"footer"` / `"thanks"` | `data-event` |
| 18 | `form_error` | своё | `js/form.js:249,317` (диспетчер `js/analytics.js:61`); клиент: `empty`/`format`/`consent`, сеть/приёмник: `server` | `field_name`: `"phone"`, `error_type`: `"format"` | `Z7.track` |
| 19 | `map_open` (по выбору) | своё | `index.html:283`, `menu.html:204`, `contacts.html:206` | `map_service`: `"yandex"` | `data-event` |
| 20 | `gallery_view` (по выбору) | своё | `index.html:233,240,247,254,261,268` | `photo_index`: `"1"` | `data-event` |

## Автособытия GA4 (6)

`page_view` создаётся базовой конфигурацией тега при загрузке страницы. Остальные события зависят от включённых настроек расширенной статистики веб-потока; их настройки и доставка этой локальной проверкой не подтверждались. Программировать отдельные дубли автособытий не нужно.

| № | Событие | Тип | Когда отправляется | Параметры и примеры значений | Как |
|---|---|---|---|---|---|
| 1 | `page_view` | авто | Открытие любой страницы | `page_location`: `"https://.../courses.html"`, `page_title`: `"Курсы школы бариста"` | GA4 |
| 2 | `scroll` | авто | Прокрутка страницы до 90 % | `percent_scrolled`: `90` | GA4 |
| 3 | `click` | авто | Переход по ссылке на внешний сайт | `link_url`: `"https://t.me/zerno7coffee"`, `outbound`: `true` | GA4 |
| 4 | `file_download` | авто | Скачивание PDF (`files/program-barista.pdf`, `files/latte-guide.pdf`) | `file_name`: `"latte-guide.pdf"`, `file_extension`: `"pdf"` | GA4 |
| 5 | `form_start` | авто | Первое взаимодействие с формой на `contacts.html` | `form_id`: `"lead-form"` | GA4 |
| 6 | `form_submit` | авто | Отправка формы на `contacts.html` | `form_id`: `"lead-form"` | GA4 |

Автоматический `click` внешней ссылки может сопровождать наш `messenger_click`: это разные события, а не двойная отправка `messenger_click`. Автоматический `form_submit` не доказывает успешного приёма заявки; `generate_lead` допустим только после ответа реального приёмника `ok: true`.

## Повторная проверка после публикации

1. Открыть опубликованную версию через Tag Assistant, проверить на всех страницах один Google tag с подтверждённым ID, без второго прямого тега или параллельного контейнера. События до этой локальной правки не подтверждают доставку после неё.
2. Нажать Telegram в подвале, на `thanks.html` и в блоке мессенджеров `contacts.html`. В Realtime/DebugView проверить `messenger_click` с `messenger=telegram`, без дополнительного `social_click` от того же клика. Для WhatsApp — `messenger=whatsapp`.
3. Проверить Instagram/VK: `social_click` с `network` и `page_section`. Проверить один `page_view` при открытии страницы и остальные обязательные события/параметры по ТЗ 4.2–4.4; не создавать фиктивную успешную заявку для проверки `generate_lead`.
4. В ресурсе GA4 отдельно проверить расширенную статистику, ключевые события (`generate_lead`, `contact_click`, `messenger_click`), пользовательские параметры и доступ Viewer по ТЗ. После подключения тега повторить мобильный Lighthouse главной по G-07/S-15. До фактических проверок не отмечать весь этап 2 и общую приёмку завершёнными.

Related: [data-schema.md](data-schema.md), [architecture.md](architecture.md), [spec.md](spec.md)
