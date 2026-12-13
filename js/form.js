/*
 * Страница записи и контактов: подстановка параметров, проверка и отправка формы.
 */

/* Читает UTM-метку из sessionStorage или возвращает значение по умолчанию */
function readUtmValue(key, fallback) {
  var saved = "";
  try {
    saved = window.sessionStorage.getItem(key) || "";
  } catch (err) {
    saved = "";
  }
  return (saved || fallback).slice(0, 200);
}

/* Заполняет скрытые поля UTM и возвращает объект с метками */
function syncUtmFields(form) {
  var utm = {
    utm_source: readUtmValue("utm_source", "direct"),
    utm_medium: readUtmValue("utm_medium", "none"),
    utm_campaign: readUtmValue("utm_campaign", "not_set"),
    utm_content: readUtmValue("utm_content", "not_set")
  };

  form.elements.utm_source.value = utm.utm_source;
  form.elements.utm_medium.value = utm.utm_medium;
  form.elements.utm_campaign.value = utm.utm_campaign;
  form.elements.utm_content.value = utm.utm_content;
  return utm;
}

/* Генерирует идентификатор заявки формата REQ-<UUID> */
function createRequestId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return "REQ-" + window.crypto.randomUUID();
  }
  return "REQ-" + "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (ch) {
    var rand = Math.floor(Math.random() * 16);
    var val = ch === "x" ? rand : (rand & 3) | 8;
    return val.toString(16);
  });
}

/* Заполняет выпадающий список из массива data.js, сохраняя первый пустой пункт */
function fillSelectOptions(selectEl, items) {
  var i;
  var option;

  if (!selectEl || !items || !items.length) {
    return;
  }
  while (selectEl.options.length > 1) {
    selectEl.remove(1);
  }
  for (i = 0; i < items.length; i += 1) {
    option = document.createElement("option");
    option.value = items[i].id;
    option.textContent = items[i].title;
    selectEl.appendChild(option);
  }
}

/* Выбирает значение в select, только если такой option существует */
function setSelectIfValid(selectEl, value) {
  var i;
  for (i = 0; i < selectEl.options.length; i += 1) {
    if (selectEl.options[i].value === value) {
      selectEl.value = value;
      return;
    }
  }
}

/* Подставляет курс и месяц старта из параметров ?course= и ?intake= */
function applyUrlSelection(courseSelect, monthSelect, noteEl) {
  var params = new URLSearchParams(window.location.search);
  var courseId = params.get("course") || "";
  var intakeId = params.get("intake") || "";
  var intakes = window.ZERNO && window.ZERNO.intakes ? window.ZERNO.intakes : [];
  var i;
  var intake = null;

  for (i = 0; i < intakes.length; i += 1) {
    if (intakes[i].id === intakeId) {
      intake = intakes[i];
      break;
    }
  }
  if (intake) {
    setSelectIfValid(courseSelect, intake.courseId);
    setSelectIfValid(monthSelect, intake.startMonth);
    if (noteEl && window.Z7 && window.Z7.fmt) {
      noteEl.textContent = "Выбран поток: " + window.Z7.fmt.date(intake.date);
      noteEl.hidden = false;
    }
    return;
  }
  if (courseId) {
    setSelectIfValid(courseSelect, courseId);
  }
}

/* Показывает или очищает сообщение об ошибке конкретного поля */
function setFieldError(form, fieldName, message) {
  var wrap = form.querySelector('[data-field-wrap="' + fieldName + '"]');
  var errEl = form.querySelector("#error-" + fieldName);
  var input = form.elements[fieldName];

  if (wrap) {
    wrap.classList.toggle("is-invalid", Boolean(message));
  }
  if (errEl) {
    errEl.textContent = message || "";
  }
  if (input && input.setAttribute) {
    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  }
}

/* Проверяет поля формы на клиенте и возвращает список ошибок */
function validateForm(form) {
  var errors = [];
  var nameVal = form.elements.name.value.trim();
  var phoneVal = form.elements.phone.value.trim();
  var phoneClean = phoneVal.replace(/[\s()-]/g, "");
  var emailVal = form.elements.email.value.trim();

  if (!nameVal) {
    errors.push({ field: "name", type: "empty", text: "Укажите ваше имя." });
  } else if (nameVal.length < 2 || nameVal.length > 60) {
    errors.push({ field: "name", type: "format", text: "Имя должно содержать от 2 до 60 символов." });
  }

  if (!phoneVal) {
    errors.push({ field: "phone", type: "empty", text: "Укажите номер телефона." });
  } else if (phoneVal.length > 200 || !/^\+7\d{10}$/.test(phoneClean)) {
    errors.push({ field: "phone", type: "format", text: "Введите телефон в формате +7 и 10 цифр." });
  }

  if (emailVal && (emailVal.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal))) {
    errors.push({ field: "email", type: "format", text: "Проверьте формат e-mail." });
  }

  if (!form.elements.consent.checked) {
    errors.push({ field: "consent", type: "consent", text: "Отметьте согласие на обработку данных." });
  }

  return errors;
}

/* Собирает объект заявки для отправки в приёмник */
function buildPayload(form) {
  var requestId = createRequestId().slice(0, 200);
  var utm = syncUtmFields(form);

  form.elements.request_id.value = requestId;
  return {
    request_id: requestId,
    name: form.elements.name.value.trim().slice(0, 200),
    phone: form.elements.phone.value.trim().slice(0, 200),
    email: form.elements.email.value.trim().slice(0, 200),
    course: form.elements.course.value.slice(0, 200),
    start_month: form.elements.start_month.value.slice(0, 200),
    utm_source: utm.utm_source,
    utm_medium: utm.utm_medium,
    utm_campaign: utm.utm_campaign,
    utm_content: utm.utm_content
  };
}

/* Завершает успешную отправку: шлёт generate_lead и ведёт на thanks.html */
function finishLeadSuccess(payload) {
  if (window.Z7 && window.Z7.track) {
    window.Z7.track("generate_lead", {
      lead_course: payload.course || "not_set",
      lead_source: payload.utm_source
    });
  }
  window.location.href = "thanks.html?request_id=" + encodeURIComponent(payload.request_id);
}

/* Обрабатывает ошибку ответа сервера или сети при отправке заявки */
function handleServerError(submitBtn, statusEl, message) {
  if (submitBtn) {
    submitBtn.disabled = false;
  }
  if (statusEl) {
    statusEl.textContent = message || "Не удалось отправить заявку. Попробуйте ещё раз или свяжитесь с нами по телефону.";
  }
  if (window.Z7 && window.Z7.track) {
    window.Z7.track("form_error", { field_name: "form", error_type: "server" });
  }
}

/* Подключает логику формы заявки на странице contacts.html */
function initLeadForm() {
  var form = document.getElementById("lead-form");
  var submitBtn = document.getElementById("lead-submit");
  var statusEl = document.getElementById("lead-form-status");
  var noteEl = document.getElementById("selected-intake-note");
  var fields = ["name", "phone", "email", "consent"];
  var i;

  if (!form) {
    return;
  }

  if (window.ZERNO) {
    fillSelectOptions(form.elements.course, window.ZERNO.courses);
    fillSelectOptions(form.elements.start_month, window.ZERNO.startMonths);
  }
  applyUrlSelection(form.elements.course, form.elements.start_month, noteEl);
  syncUtmFields(form);

  for (i = 0; i < fields.length; i += 1) {
    (function (fieldName) {
      var input = form.elements[fieldName];
      if (input) {
        input.addEventListener(fieldName === "consent" ? "change" : "input", function () {
          setFieldError(form, fieldName, "");
          if (statusEl) {
            statusEl.textContent = "";
          }
        });
      }
    })(fields[i]);
  }

  form.addEventListener("submit", function (event) {
    var errors;
    var payload;
    var endpoint;

    event.preventDefault();
    for (i = 0; i < fields.length; i += 1) {
      setFieldError(form, fields[i], "");
    }
    if (statusEl) {
      statusEl.textContent = "";
    }

    errors = validateForm(form);
    if (errors.length) {
      for (i = 0; i < errors.length; i += 1) {
        setFieldError(form, errors[i].field, errors[i].text);
      }
      if (form.elements[errors[0].field]) {
        form.elements[errors[0].field].focus();
      }
      if (window.Z7 && window.Z7.track) {
        window.Z7.track("form_error", { field_name: errors[0].field, error_type: errors[0].type });
      }
      return;
    }

    payload = buildPayload(form);
    endpoint = window.ZERNO && window.ZERNO.form ? window.ZERNO.form.endpoint : null;
    if (submitBtn) {
      submitBtn.disabled = true;
    }

    if (!endpoint) {
      console.warn("демо-режим: заявка никуда не отправлена", payload);
      finishLeadSuccess(payload);
      return;
    }

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      return response.json();
    }).then(function (data) {
      if (data && data.ok === true) {
        finishLeadSuccess(payload);
      } else {
        handleServerError(submitBtn, statusEl, data && data.error ? data.error : "");
      }
    }).catch(function () {
      handleServerError(submitBtn, statusEl, "");
    });
  });
}

document.addEventListener("DOMContentLoaded", initLeadForm);
