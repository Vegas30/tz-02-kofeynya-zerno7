/*
 * Zerno7 — Leads Receiver. Скопируйте файл в одноимённый проект Apps Script.
 * Развёртывание и приёмка: docs/leads-receiver.md. Паролей и ключей здесь нет.
 */
var LEADS_SHEET_ID = "17kLSX5YK6hmJq1pl8giUUIvemrWc4FRtQheyaSftpZc";
var LEADS_SHEET_NAME = "leads";
var LEADS_HEADERS = [
  "request_id", "created_at", "name", "phone", "email", "course", "start_month",
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "status"
];
var LEADS_FIELDS = [
  "request_id", "name", "phone", "email", "course", "start_month",
  "utm_source", "utm_medium", "utm_campaign", "utm_content"
];
var LEADS_COURSES = ["barista_basic", "latte_art", "alternative", "corporate"];
var LEADS_MONTHS = ["dec_2026", "jan_2027", "feb_2027"];

/* Создаёт JSON-ответ; служебные исключения и личные данные в ответ не попадают. */
function jsonResponse_(result) {
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

/* Описывает ошибку контракта, не подставляя полученное от посетителя значение. */
function leadError_(field, message) {
  return { ok: false, error: message, field_name: field };
}

/* Проверяет типы и длины до trim, затем поля, списки и значения UTM по ТЗ 6.1–6.2. */
function validateLead_(raw) {
  var lead = {};
  var key;
  var value;
  var i;

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return leadError_("form", "Ожидается JSON-объект заявки.");
  }
  for (i = 0; i < LEADS_FIELDS.length; i += 1) {
    key = LEADS_FIELDS[i];
    value = Object.prototype.hasOwnProperty.call(raw, key) ? raw[key] : "";
    if (typeof value !== "string") {
      return leadError_(key, "Поле " + key + " должно быть строкой.");
    }
    if (value.length > 200) {
      return leadError_(key, "Поле " + key + " не должно превышать 200 символов.");
    }
    lead[key] = value.trim();
  }

  if (!/^REQ-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(lead.request_id)) {
    return leadError_("request_id", "Некорректный номер заявки. Обновите страницу формы.");
  }
  /* Регистр шестнадцатеричных цифр не должен позволять обойти проверку повторов. */
  lead.request_id = "REQ-" + lead.request_id.slice(4).toLowerCase();
  if (lead.name.length < 2 || lead.name.length > 60) {
    return leadError_("name", "Имя должно содержать от 2 до 60 символов.");
  }
  if (!/^\+7\d{10}$/.test(lead.phone)) {
    return leadError_("phone", "Введите телефон в формате +7 и 10 цифр.");
  }
  if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)) {
    return leadError_("email", "Проверьте формат e-mail.");
  }
  if (LEADS_COURSES.indexOf(lead.course) === -1) {
    return leadError_("course", "Выберите курс из списка.");
  }
  if (LEADS_MONTHS.indexOf(lead.start_month) === -1) {
    return leadError_("start_month", "Выберите месяц старта из списка.");
  }

  lead.utm_source = lead.utm_source || "direct";
  lead.utm_medium = lead.utm_medium || "none";
  lead.utm_campaign = lead.utm_campaign || "not_set";
  lead.utm_content = lead.utm_content || "not_set";
  /* created_at, status и неизвестные поля браузера намеренно не копируются. */
  return { ok: true, lead: lead };
}

/* Проверяет заголовки: при ошибке настройки не перезаписывает существующий лист. */
function hasLeadHeaders_(sheet) {
  var headers = sheet.getRange(1, 1, 1, LEADS_HEADERS.length).getValues()[0];
  var i;
  for (i = 0; i < LEADS_HEADERS.length; i += 1) {
    if (headers[i] !== LEADS_HEADERS[i]) {
      return false;
    }
  }
  return true;
}

/* Ищет точное совпадение только в колонке A; вызывается внутри ScriptLock. */
function hasRequestId_(sheet, lastRow, requestId) {
  if (lastRow < 2) {
    return false;
  }
  return Boolean(sheet.getRange(2, 1, lastRow - 1, 1)
    .createTextFinder(requestId)
    .matchEntireCell(true)
    .matchCase(false)
    .useRegularExpression(false)
    .findNext());
}

/* Не даёт строке посетителя превратиться в формулу Google Sheets. */
function sheetText_(value) {
  if (/^[=+\-@']/.test(value)) {
    return "'" + value;
  }
  return value;
}

/* Записывает одну строку: текстовые поля остаются текстом, created_at — датой. */
function writeLead_(sheet, rowNumber, lead) {
  var row = [
    lead.request_id, new Date(), sheetText_(lead.name), sheetText_(lead.phone),
    sheetText_(lead.email), lead.course, lead.start_month,
    sheetText_(lead.utm_source), sheetText_(lead.utm_medium),
    sheetText_(lead.utm_campaign), sheetText_(lead.utm_content), "new"
  ];
  var range;
  if (rowNumber > sheet.getMaxRows()) {
    sheet.insertRowsAfter(sheet.getMaxRows(), 1);
  }
  range = sheet.getRange(rowNumber, 1, 1, LEADS_HEADERS.length);
  range.setNumberFormat("@");
  sheet.getRange(rowNumber, 2).setNumberFormat("yyyy-mm-dd hh:mm:ss");
  range.setValues([row]);
}

/* Принимает POST, проверяет заявку и атомарно относительно этого скрипта защищает запись от повтора. */
function doPost(e) {
  var raw;
  var checked;
  var lock = null;
  var locked = false;
  var sheet;
  var lastRow;

  try {
    raw = JSON.parse(e && e.postData ? e.postData.contents : "");
  } catch (err) {
    return jsonResponse_(leadError_("form", "Не удалось прочитать JSON заявки."));
  }
  checked = validateLead_(raw);
  if (!checked.ok) {
    return jsonResponse_(checked);
  }

  try {
    lock = LockService.getScriptLock();
    locked = lock.tryLock(10000);
    if (!locked) {
      return jsonResponse_({ ok: false, error: "Приёмник занят. Попробуйте ещё раз." });
    }
    sheet = SpreadsheetApp.openById(LEADS_SHEET_ID).getSheetByName(LEADS_SHEET_NAME);
    if (!sheet || !hasLeadHeaders_(sheet)) {
      return jsonResponse_({ ok: false, error: "Приёмник не настроен. Свяжитесь с нами по телефону." });
    }
    lastRow = sheet.getLastRow();
    if (hasRequestId_(sheet, lastRow, checked.lead.request_id)) {
      /* И-05 прямо требует ошибку, а не идемпотентный успешный ответ. */
      return jsonResponse_({
        ok: false,
        code: "duplicate",
        error: "Заявка с таким номером уже получена. Повторная запись не создана. Если подтверждение не появилось, свяжитесь с нами по телефону."
      });
    }
    writeLead_(sheet, lastRow + 1, checked.lead);
    /* Фиксируем запись до освобождения блокировки и до успешного ответа. */
    SpreadsheetApp.flush();
    return jsonResponse_({ ok: true });
  } catch (err) {
    /* Не отправляем посетителю внутреннее исключение или тело заявки. */
    return jsonResponse_({ ok: false, error: "Не удалось записать заявку. Попробуйте ещё раз или позвоните нам." });
  } finally {
    if (locked) {
      lock.releaseLock();
    }
  }
}
