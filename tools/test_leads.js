/*
 * Локальная регрессия формы и настоящего Code.gs. Сеть и Google не используются.
 * Запуск: node --test tools/test_leads.js
 * DOM, LockService и SpreadsheetApp — заменители, не браузер и не Apps Script.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ROOT = path.resolve(__dirname, "..");
const HEADERS = ["request_id", "created_at", "name", "phone", "email", "course", "start_month",
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "status"];
const FIELDS = ["request_id", "name", "phone", "email", "course", "start_month",
  "utm_source", "utm_medium", "utm_campaign", "utm_content"];

/* Читает исходник из проекта. */
function source(file) {
  return fs.readFileSync(path.join(ROOT, file), "utf8");
}

/* Создаёт заявку только с синтетическими тестовыми данными. */
function validLead(overrides) {
  return Object.assign({
    request_id: "REQ-12345678-abcd-4abc-8abc-123456789abc", name: "Локальный тест",
    phone: "+79002070777", email: "", course: "barista_basic", start_month: "dec_2026",
    utm_source: "qa", utm_medium: "test", utm_campaign: "local", utm_content: "receiver"
  }, overrides);
}

/* Выполняет настоящий Code.gs с таблицей в памяти и контролирует ScriptLock. */
function receiver(options) {
  options = options || {};
  const rows = [HEADERS.slice()];
  const calls = [];
  const writes = [];
  let held = false;
  let capacity = options.capacity || 1000;
  let context;

  /* Проверяет, что обращения к таблице защищены блокировкой. */
  function lockedCall(name) {
    assert.equal(held, true, "Без ScriptLock: " + name);
    calls.push(name);
  }

  /* Создаёт диапазон с используемой частью Apps Script API. */
  function range(row, column, height, width) {
    height = height || 1;
    width = width || 1;
    const result = {
      getValues: function () {
        lockedCall("getValues");
        const values = [];
        for (let r = 0; r < height; r += 1) {
          values.push((rows[row - 1 + r] || []).slice(column - 1, column - 1 + width));
        }
        return values;
      },
      setNumberFormat: function (format) {
        lockedCall("format:" + column + ":" + format);
        return result;
      },
      setValues: function (values) {
        lockedCall("write");
        if (options.writeFailure) {
          throw new Error("Внутренний текст, который не должен уйти посетителю");
        }
        if (options.onWrite) {
          options.onWrite(context);
        }
        writes.push(Array.from(values[0]));
        rows[row - 1] = Array.from(values[0], function (value) {
          /* Моделируем маркер текста; это не тест реального движка Google Sheets. */
          return typeof value === "string" && value.startsWith("'") ? value.slice(1) : value;
        });
        return result;
      },
      createTextFinder: function (needle) {
        lockedCall("find");
        const finder = {
          matchEntireCell: function (value) { assert.equal(value, true); return finder; },
          matchCase: function (value) { assert.equal(value, false); return finder; },
          useRegularExpression: function (value) { assert.equal(value, false); return finder; },
          findNext: function () {
            return rows.slice(row - 1, row - 1 + height).find(function (cells) {
              return String(cells[column - 1]).toLowerCase() === needle.toLowerCase();
            }) || null;
          }
        };
        return finder;
      }
    };
    return result;
  }

  const sheet = {
    getRange: function (r, c, h, w) { lockedCall("range"); return range(r, c, h, w); },
    getLastRow: function () { lockedCall("lastRow"); return rows.length; },
    getMaxRows: function () { lockedCall("maxRows"); return capacity; },
    insertRowsAfter: function (after, count) {
      lockedCall("expand"); assert.equal(after, capacity); capacity += count;
    }
  };
  context = {
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: function (text) {
        return { text: text, setMimeType: function (mime) { this.mime = mime; return this; } };
      }
    },
    LockService: {
      getScriptLock: function () {
        return {
          tryLock: function (timeout) {
            calls.push("lock"); assert.ok(timeout > 0);
            if (held || options.busy) { return false; }
            held = true; return true;
          },
          releaseLock: function () { assert.equal(held, true); calls.push("release"); held = false; }
        };
      }
    },
    SpreadsheetApp: {
      openById: function (id) {
        lockedCall("open");
        assert.equal(id, "17kLSX5YK6hmJq1pl8giUUIvemrWc4FRtQheyaSftpZc");
        return { getSheetByName: function (name) {
          assert.equal(name, "leads"); return options.missingSheet ? null : sheet;
        } };
      },
      flush: function () { lockedCall("flush"); }
    }
  };
  vm.createContext(context);
  vm.runInContext(source("apps-script/Code.gs"), context);
  return {
    context: context, rows: rows, calls: calls, writes: writes,
    post: function (payload) {
      const response = context.doPost({ postData: { contents: JSON.stringify(payload) } });
      assert.equal(response.mime, "application/json");
      return JSON.parse(response.text);
    }
  };
}

/* Создаёт минимальную модель формы; скрипты формы, данных и аналитики настоящие. */
function browser(options) {
  options = options || {};
  const state = { requests: [], logs: [], focused: "", storage: Object.assign({}, options.storage) };
  const elements = {};
  const errors = {};
  const wraps = {};
  const formListeners = {};
  const documentListeners = {};
  const form = {
    elements: elements,
    querySelector: function (selector) {
      if (selector.startsWith("#error-")) { return errors[selector.slice(7).replace(/-/g, "_")]; }
      const match = selector.match(/data-field-wrap="([^"]+)"/);
      return match ? wraps[match[1]] : null;
    },
    addEventListener: function (name, handler) { formListeners[name] = handler; }
  };
  FIELDS.concat(["consent"]).forEach(function (name) {
    const listeners = {};
    const attributes = {};
    elements[name] = {
      value: "", checked: false, options: [{ value: "" }],
      addEventListener: function (event, handler) {
        listeners[event] = listeners[event] || []; listeners[event].push(handler);
      },
      dispatch: function (event) { (listeners[event] || []).forEach(function (handler) { handler(); }); },
      setAttribute: function (key, value) { attributes[key] = value; },
      removeAttribute: function (key) { delete attributes[key]; },
      getAttribute: function (key) { return attributes[key]; },
      focus: function () { state.focused = name; },
      remove: function (index) { this.options.splice(index, 1); },
      appendChild: function (option) { this.options.push(option); }
    };
    errors[name] = { textContent: "" };
    wraps[name] = { invalid: false, classList: { toggle: function (key, value) { wraps[name].invalid = value; } } };
  });
  const button = { disabled: true };
  const status = { textContent: "" };
  const note = { hidden: true, textContent: "" };
  const nodes = { "lead-form": form, "lead-submit": button, "lead-form-status": status, "selected-intake-note": note };
  let counter = 0;
  const context = {
    URLSearchParams: URLSearchParams,
    // Запускаем резервный переход вручную, без ожидания реальной секунды.
    setTimeout: function (callback, delay) {
      state.timer = { callback: callback, delay: delay };
      return 1;
    },
    clearTimeout: function () { state.timer = null; },
    location: { href: "contacts.html", search: options.search || "" },
    crypto: { randomUUID: function () {
      counter += 1;
      return "12345678-abcd-4abc-8abc-" + String(counter).padStart(12, "0");
    } },
    sessionStorage: {
      getItem: function (key) { if (options.blockedStorage) { throw new Error("blocked"); } return state.storage[key] || null; },
      setItem: function (key, value) { if (options.blockedStorage) { throw new Error("blocked"); } state.storage[key] = value; }
    },
    console: {
      log: function () { state.logs.push(Array.from(arguments)); },
      warn: function () { state.logs.push(Array.from(arguments)); },
      error: function () { state.logs.push(Array.from(arguments)); }
    },
    document: {
      getElementById: function (id) { return nodes[id] || null; },
      createElement: function () { return {}; },
      addEventListener: function (event, handler) { documentListeners[event] = handler; }
    },
    fetch: function (url, init) {
      const request = { url: url, init: init, payload: JSON.parse(init.body) };
      state.requests.push(request);
      return options.send ? options.send(request, state.requests.length) : Promise.resolve(reply({ ok: true }));
    }
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(source("js/data.js"), context);
  vm.runInContext(source("js/analytics.js"), context);
  vm.runInContext(source("js/form-config.js"), context);
  if (options.demo) {
    context.ZERNO.form.endpoint = null;
  } else if (options.live) {
    context.ZERNO.form.endpoint = "https://script.google.com/macros/s/TEST/exec";
  }
  vm.runInContext(source("js/form.js"), context);
  documentListeners.DOMContentLoaded();

  /* Возвращает отправленные в настоящую очередь аналитики события. */
  state.events = function () {
    return Array.from(context.dataLayer, function (args) { return JSON.parse(JSON.stringify(Array.from(args))); });
  };
  /* Заполняет корректные пользовательские поля после инициализации. */
  state.fill = function (overrides) {
    const lead = validLead(overrides);
    ["name", "phone", "email", "course", "start_month"].forEach(function (key) { elements[key].value = lead[key]; });
    elements.consent.checked = true;
  };
  /* Имитирует событие submit, включая повтор во время активного запроса. */
  state.submit = function () { formListeners.submit({ preventDefault: function () {} }); };
  Object.assign(state, { context: context, form: form, elements: elements, errors: errors, wraps: wraps, button: button, status: status });
  return state;
}

/* Создаёт HTTP-ответ для подменённого fetch. */
function reply(data, ok) {
  return { ok: ok !== false, status: ok === false ? 503 : 200, json: function () { return Promise.resolve(data); } };
}

/* Даёт завершиться всей цепочке промисов формы. */
async function settle() {
  await new Promise(function (resolve) { setImmediate(resolve); });
}

test("Приёмник: валидная заявка, порядок A:L, дата и статус только сервера", function () {
  const app = receiver();
  const payload = validLead({ status: "paid", created_at: "не серверная дата", email: "qa@example.invalid" });
  assert.deepEqual(app.post(payload), { ok: true });
  assert.equal(app.rows.length, 2);
  const row = app.rows[1];
  assert.equal(row.length, 12);
  assert.equal(row[0], payload.request_id);
  assert.equal(Object.prototype.toString.call(row[1]), "[object Date]");
  assert.deepEqual(row.slice(2), [payload.name, payload.phone, payload.email, payload.course, payload.start_month,
    "qa", "test", "local", "receiver", "new"]);
  assert.ok(app.calls.indexOf("flush") < app.calls.indexOf("release"));
});

test("Приёмник: необязательный e-mail и отсутствующие/пустые UTM", function () {
  const app = receiver();
  const payload = validLead({ utm_source: " ", utm_medium: "", utm_content: "\t" });
  delete payload.email;
  delete payload.utm_campaign;
  assert.equal(app.post(payload).ok, true);
  assert.deepEqual(app.rows[1].slice(7, 11), ["direct", "none", "not_set", "not_set"]);
  assert.equal(app.rows[1][4], "");
});

test("И-05: тот же request_id и вариант регистра дают ошибку, без второй строки", function () {
  const app = receiver();
  assert.equal(app.post(validLead()).ok, true);
  for (const id of [validLead().request_id, validLead().request_id.toUpperCase()]) {
    const result = app.post(validLead({ request_id: id }));
    assert.equal(result.ok, false);
    assert.equal(result.code, "duplicate");
  }
  assert.equal(app.rows.length, 2);
  assert.equal(app.writes.length, 1);
  assert.equal(app.calls.filter(function (call) { return call === "release"; }).length, 3);
});

for (const key of FIELDS) {
  test("Приёмник: лимит 200 до trim для " + key, function () {
    const app = receiver();
    const result = app.post(validLead({ [key]: " ".repeat(201) }));
    assert.equal(result.ok, false);
    assert.equal(result.field_name, key);
    assert.equal(app.rows.length, 1);
    assert.equal(app.calls.length, 0, "При невалидном поле таблица недоступна");
  });
  test("Приёмник: нестроковые значения запрещены для " + key, function () {
    for (const value of [null, 42, true, [], {}]) {
      const app = receiver();
      const result = app.post(validLead({ [key]: value }));
      assert.equal(result.ok, false);
      assert.equal(result.field_name, key);
      assert.equal(app.rows.length, 1);
    }
  });
}

for (const [key, value] of [
  ["request_id", ""], ["request_id", "REQ-not-a-uuid"], ["name", ""], ["name", "А"], ["name", "А".repeat(61)],
  ["phone", ""], ["phone", "123"], ["phone", "+7 (900) 207-07-77"], ["email", "wrong@"],
  ["course", ""], ["course", "other"], ["start_month", ""], ["start_month", "mar_2027"]
]) {
  test("Приёмник: отклонение " + key + " / " + (value || "пусто"), function () {
    const app = receiver();
    const result = app.post(validLead({ [key]: value }));
    assert.equal(result.ok, false);
    assert.equal(result.field_name, key);
    assert.equal(app.rows.length, 1);
  });
}

test("Приёмник: оба граничных имени 2/60 и UTM 200 принимаются", function () {
  for (const length of [2, 60]) {
    const app = receiver();
    assert.equal(app.post(validLead({ name: "А".repeat(length), utm_source: "u".repeat(200) })).ok, true);
    assert.equal(app.rows[1][7].length, 200);
  }
});

test("Приёмник: повреждённый JSON и не-объекты не записываются", function () {
  const app = receiver();
  for (const input of [undefined, {}, { postData: { contents: "{" } }, { postData: { contents: "" } }]) {
    assert.equal(JSON.parse(app.context.doPost(input).text).ok, false);
  }
  for (const payload of [null, [], "text", 1]) { assert.equal(app.post(payload).ok, false); }
  assert.equal(app.rows.length, 1);
});

test("Приёмник: неверные заголовки не исправляются и блокировка освобождается", function () {
  const app = receiver();
  app.rows[0][10] = "wrong";
  assert.equal(app.post(validLead()).ok, false);
  assert.equal(app.rows[0][10], "wrong");
  assert.equal(app.rows.length, 1);
  assert.equal(app.calls.at(-1), "release");
});

test("Приёмник: отсутствующий лист, занятая блокировка и исключение записи", function () {
  for (const options of [{ missingSheet: true }, { busy: true }, { writeFailure: true }]) {
    const app = receiver(options);
    const result = app.post(validLead());
    assert.equal(result.ok, false);
    assert.ok(result.error);
    assert.ok(!result.error.includes("Внутренний"));
    assert.equal(app.rows.length, 1);
    if (options.busy) { assert.deepEqual(app.calls, ["lock"]); }
    else { assert.equal(app.calls.at(-1), "release"); }
  }
});

test("Приёмник: вложенный конкурентный вызов не получает доступ к таблице", function () {
  let nested;
  const app = receiver({ onWrite: function (context) {
    nested = JSON.parse(context.doPost({ postData: { contents: JSON.stringify(validLead()) } }).text);
  } });
  assert.equal(app.post(validLead()).ok, true);
  assert.equal(nested.ok, false);
  assert.equal(app.post(validLead()).code, "duplicate");
  assert.equal(app.rows.length, 2);
});

test("Приёмник: перед записью нейтрализует начала формул и сохраняет текст/дату", function () {
  for (const prefix of ["=", "+", "-", "@", "'"]) {
    const app = receiver({ capacity: 1 });
    assert.equal(app.post(validLead({ name: prefix + "тест", utm_content: prefix + "метка" })).ok, true);
    assert.equal(app.writes[0][2], "'" + prefix + "тест");
    assert.equal(app.writes[0][3], "'+79002070777");
    assert.equal(app.writes[0][10], "'" + prefix + "метка");
    assert.equal(app.rows[1][2], prefix + "тест");
    assert.ok(app.calls.includes("expand"));
    assert.ok(app.calls.includes("format:1:@"));
    assert.ok(app.calls.includes("format:2:yyyy-mm-dd hh:mm:ss"));
  }
});

test("Контракт: все курсы/месяцы из data.js разрешены приёмником", function () {
  const page = browser();
  for (const course of page.context.ZERNO.courses) {
    for (const month of page.context.ZERNO.startMonths) {
      assert.equal(receiver().post(validLead({ course: course.id, start_month: month.id })).ok, true);
    }
  }
});

test("Форма: демо без POST, ID, логов, generate_lead и редиректа", function () {
  const page = browser({ demo: true });
  page.fill();
  page.submit();
  assert.equal(page.requests.length, 0);
  assert.equal(page.elements.request_id.value, "");
  assert.equal(page.context.location.href, "contacts.html");
  assert.equal(page.status.textContent, "Демо-режим: данные проверены, заявка не отправлена");
  assert.equal(page.button.disabled, false);
  assert.deepEqual(page.events(), []);
  assert.deepEqual(page.logs, []);
});

for (const phone of ["+7 (900) 207-07-77", "8 (900) 207-07-77", "79002070777", "9002070777"]) {
  test("Форма → приёмник: нормализованный телефон из " + phone, async function () {
    const app = receiver();
    const page = browser({ live: true, send: function (request) { return Promise.resolve(reply(app.post(request.payload))); } });
    page.fill({ phone: phone });
    page.submit();
    assert.equal(page.button.disabled, true);
    await settle();
    assert.equal(page.requests.length, 1);
    assert.equal(page.requests[0].payload.phone, "+79002070777");
    assert.equal(page.requests[0].init.headers["Content-Type"], "text/plain;charset=utf-8");
    assert.equal(app.rows.length, 2);
    assert.equal(page.context.location.href, "contacts.html");
    page.context.dataLayer[0][2].event_callback();
    assert.equal(page.timer, null);
    assert.ok(page.context.location.href.startsWith("thanks.html?request_id=REQ-"));
    assert.equal(page.elements.request_id.value, "");
    assert.deepEqual(page.events(), [["event", "generate_lead", { lead_course: "barista_basic", lead_source: "direct" }]]);
    assert.deepEqual(page.logs, []);
    assert.deepEqual(page.storage, {});
    assert.deepEqual(Object.keys(page.requests[0].payload).sort(), FIELDS.slice().sort());
  });
}

for (const [key, value, type] of [
  ["phone", "", "empty"], ["phone", "123", "format"], ["phone", "+7900abc2070777", "format"],
  ["name", "", "empty"], ["name", "А", "format"], ["email", "wrong@", "format"],
  ["course", "", "empty"], ["course", "other", "format"],
  ["start_month", "", "empty"], ["start_month", "other", "format"]
]) {
  test("Форма: ошибка поля " + key + " / " + (value || "пусто"), function () {
    const page = browser({ live: true });
    page.fill({ [key]: value });
    page.submit();
    assert.equal(page.requests.length, 0);
    assert.equal(page.focused, key);
    assert.ok(page.errors[key].textContent);
    assert.equal(page.elements[key].getAttribute("aria-invalid"), "true");
    assert.deepEqual(page.events(), [["event", "form_error", { field_name: key, error_type: type }]]);
    page.elements[key].dispatch("change");
    assert.equal(page.errors[key].textContent, "");
    assert.equal(page.elements[key].getAttribute("aria-invalid"), undefined);
  });
}

test("Форма: без согласия запрос не отправляется", function () {
  const page = browser({ live: true });
  page.fill();
  page.elements.consent.checked = false;
  page.submit();
  assert.equal(page.requests.length, 0);
  assert.equal(page.focused, "consent");
  assert.deepEqual(page.events(), [["event", "form_error", { field_name: "consent", error_type: "consent" }]]);
});

for (const failure of ["network", "http", "json", "server"]) {
  test("Форма: повтор без изменений сохраняет ID после " + failure, async function () {
    const page = browser({ live: true, send: function (request, count) {
      if (count > 1) { return Promise.resolve(reply({ ok: true })); }
      if (failure === "network") { return Promise.reject(new Error("offline")); }
      if (failure === "http") { return Promise.resolve(reply({}, false)); }
      if (failure === "json") { return Promise.resolve({ ok: true, json: function () { return Promise.reject(new Error("HTML")); } }); }
      return Promise.resolve(reply({ ok: false, error: "Сервер отклонил заявку" }));
    } });
    page.fill();
    page.submit();
    await settle();
    const id = page.requests[0].payload.request_id;
    assert.equal(page.elements.request_id.value, id);
    assert.equal(page.button.disabled, false);
    assert.equal(page.context.location.href, "contacts.html");
    assert.deepEqual(page.events(), [["event", "form_error", { field_name: "form", error_type: "server" }]]);
    page.submit();
    await settle();
    assert.equal(page.requests[1].payload.request_id, id);
    assert.equal(page.elements.request_id.value, "");
    assert.equal(page.events().filter(function (event) { return event[1] === "generate_lead"; }).length, 1);
  });
}

test("Форма: реальное изменение данных после ошибки создаёт новый request_id", async function () {
  const changes = { name: "Другой тест", phone: "+79002070778", email: "qa@example.invalid", course: "latte_art", start_month: "jan_2027" };
  for (const field of Object.keys(changes)) {
    const page = browser({ live: true, send: function () { return Promise.resolve(reply({ ok: false })); } });
    page.fill();
    page.submit();
    await settle();
    const id = page.requests[0].payload.request_id;
    page.elements[field].value = changes[field];
    page.elements[field].dispatch("input");
    page.submit();
    await settle();
    assert.notEqual(page.requests[1].payload.request_id, id);
  }
});

test("Форма: согласие, событие без правки и эквивалентный телефон не меняют ID", async function () {
  const page = browser({ live: true, send: function () { return Promise.resolve(reply({ ok: false })); } });
  page.fill();
  page.submit();
  await settle();
  const id = page.requests[0].payload.request_id;
  page.elements.consent.checked = false;
  page.elements.consent.dispatch("change");
  page.submit();
  assert.equal(page.requests.length, 1);
  page.elements.consent.checked = true;
  page.elements.consent.dispatch("change");
  page.elements.phone.value = "+7 (900) 207-07-77";
  page.elements.phone.dispatch("input");
  page.elements.name.dispatch("input");
  page.submit();
  await settle();
  assert.equal(page.requests[1].payload.request_id, id);
});

test("Форма: заблокированный тег не мешает переходу, поздний ответ не повторяет его", async function () {
  const page = browser({ live: true, search: "?utm_source=instagram" });
  page.fill();
  page.submit();
  await settle();
  assert.equal(page.timer.delay, 1000);
  assert.equal(page.context.location.href, "contacts.html");
  assert.equal(page.events()[0][2].lead_source, "instagram");
  page.submit();
  assert.equal(page.requests.length, 1);
  page.timer.callback();
  assert.equal(page.context.location.href, "thanks.html?request_id=" + page.requests[0].payload.request_id);
  page.context.location.href = "index.html";
  page.context.dataLayer[0][2].event_callback();
  assert.equal(page.context.location.href, "index.html");
  assert.equal(page.events().length, 1);
});

test("Форма: сбой аналитики после ok:true не вызывает ложную ошибку сервера", async function () {
  const page = browser({ live: true });
  // Имитируем исключение в обработчике тега.
  page.context.Z7.track = function () { throw new Error("tag unavailable"); };
  page.fill();
  page.submit();
  await settle();
  assert.equal(page.timer, null);
  assert.equal(page.context.location.href, "thanks.html?request_id=" + page.requests[0].payload.request_id);
  assert.equal(page.requests.length, 1);
});

test("Форма: два submit во время ожидания создают один POST и один generate_lead", async function () {
  let complete;
  const page = browser({ live: true, send: function () { return new Promise(function (resolve) { complete = resolve; }); } });
  page.fill();
  page.submit();
  page.submit();
  assert.equal(page.requests.length, 1);
  assert.equal(page.button.disabled, true);
  assert.deepEqual(page.events(), []);
  complete(reply({ ok: true }));
  await settle();
  assert.equal(page.events().length, 1);
  page.submit();
  assert.equal(page.requests.length, 1);
});

test("Потерянный ответ: повтор того же ID отклонён, второй строки и фиктивного лида нет", async function () {
  const app = receiver();
  const page = browser({ live: true, send: function (request, count) {
    const result = app.post(request.payload);
    if (count === 1) { return Promise.reject(new Error("Ответ потерян после записи")); }
    return Promise.resolve(reply(result));
  } });
  page.fill();
  page.submit();
  await settle();
  page.submit();
  await settle();
  assert.equal(page.requests[0].payload.request_id, page.requests[1].payload.request_id);
  assert.equal(app.rows.length, 2);
  assert.equal(page.context.location.href, "contacts.html");
  assert.match(page.status.textContent, /уже получена/);
  assert.ok(page.events().every(function (event) { return event[1] === "form_error"; }));
});

test("Форма: серверная ошибка известного поля подсвечивается с error_type=server", async function () {
  const page = browser({ live: true, send: function () {
    return Promise.resolve(reply({ ok: false, field_name: "start_month", error: "Выберите месяц старта из списка." }));
  } });
  page.fill();
  page.submit();
  await settle();
  assert.equal(page.focused, "start_month");
  assert.equal(page.errors.start_month.textContent, "Выберите месяц старта из списка.");
  assert.deepEqual(page.events(), [["event", "form_error", { field_name: "form", error_type: "server" }]]);
});

test("Форма: UTM из sessionStorage, дефолты, недоступное хранилище и отсутствующее скрытое поле", function () {
  const page = browser({ storage: { utm_source: "instagram", utm_medium: "social", utm_campaign: "barista_dec_2026", utm_content: "reel" } });
  page.fill();
  delete page.form.elements.utm_content;
  const payload = page.context.buildPayload(page.form);
  assert.equal(payload.utm_source, "instagram");
  assert.equal(payload.utm_content, "reel");
  assert.deepEqual(Object.keys(page.storage).sort(), ["utm_campaign", "utm_content", "utm_medium", "utm_source"]);
  const blocked = browser({ blockedStorage: true });
  blocked.fill();
  assert.equal(blocked.context.buildPayload(blocked.form).utm_source, "direct");
});

test("Форма: lead_source ограничен 100 символами, контракт заявки — 200", async function () {
  const page = browser({ live: true, storage: { utm_source: "u".repeat(200) } });
  page.fill();
  page.submit();
  await settle();
  assert.equal(page.requests[0].payload.utm_source.length, 200);
  assert.equal(page.events()[0][2].lead_source.length, 100);
});

test("Разметка: обязательные списки, порядок конфига, предоставленный /exec и безопасный старт", function () {
  const html = source("contacts.html");
  for (const name of ["course", "start_month"]) {
    const select = html.match(new RegExp('<select[^>]+name="' + name + '"[^>]*>'));
    assert.ok(select);
    assert.match(select[0], /\brequired\b/);
    const errorId = "error-" + name.replace(/_/g, "-");
    assert.ok(html.includes('id="' + errorId + '"'));
  }
  assert.ok(html.indexOf('src="js/data.js"') < html.indexOf('src="js/form-config.js"'));
  assert.ok(html.indexOf('src="js/form-config.js"') < html.indexOf('src="js/form.js"'));
  assert.equal(browser().context.ZERNO.form.endpoint, "https://script.google.com/macros/s/AKfycbyOP0MDmyyScgFjbr9qdIZ6sjV_PxqReo3o5IWwVbNjGOLnROB_eRXe8HYLzYrhLRU8/exec");
  assert.equal(browser({ demo: true }).context.ZERNO.form.endpoint, null);
  assert.match(html.match(/<form\b[^>]+id="lead-form"[^>]*>/)[0], /method="post"/);
  assert.match(html.match(/<button\b[^>]+id="lead-submit"[^>]*>/)[0], /\bdisabled\b/);
  assert.equal(browser().button.disabled, false, "Инициализация должна включить кнопку");
});
