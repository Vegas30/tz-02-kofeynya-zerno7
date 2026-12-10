/*
 * Галерея фотографий класса на главной странице.
 * Открывает выбранное фото в модальном окне с переключением стрелками и клавишами.
 */
function initGallery() {
  var buttons = document.querySelectorAll("[data-gallery-item]");
  var modal = document.getElementById("gallery-modal");
  var modalImg = document.getElementById("gallery-modal-img");
  var modalCaption = document.getElementById("gallery-modal-caption");
  var prevBtn = document.getElementById("gallery-prev");
  var nextBtn = document.getElementById("gallery-next");
  var closeBtn = document.getElementById("gallery-close");
  var currentIndex = 0;
  var lastTrigger = null;
  var i;

  if (!buttons.length || !modal || !modalImg || !modalCaption) {
    return;
  }

  /* Показывает в модальном окне изображение с индексом index */
  function showSlide(index) {
    var total = buttons.length;
    var btn;
    var img;

    currentIndex = (index + total) % total;
    btn = buttons[currentIndex];
    img = btn.querySelector("img");

    if (img) {
      modalImg.src = img.getAttribute("src");
      modalImg.alt = img.getAttribute("alt") || "";
      modalCaption.textContent = img.getAttribute("alt") || "";
    }
  }

  /* Делает фон неинтерактивным, пока открыто модальное окно */
  function setBackgroundInert(isInert) {
    var children = document.body.children;
    var idx;
    var node;

    for (idx = 0; idx < children.length; idx += 1) {
      node = children[idx];
      if (node !== modal && node.tagName !== "SCRIPT") {
        node.inert = isInert;
        if (isInert) {
          node.setAttribute("aria-hidden", "true");
        } else {
          node.removeAttribute("aria-hidden");
        }
      }
    }
  }

  /* Открывает модальное окно и переводит фокус на кнопку закрытия */
  function openModal(index, trigger) {
    lastTrigger = trigger;
    showSlide(index);
    setBackgroundInert(true);
    modal.hidden = false;
    if (closeBtn) {
      closeBtn.focus();
    }
  }

  /* Закрывает модальное окно и возвращает фокус на превью */
  function closeModal() {
    modal.hidden = true;
    modalImg.src = "";
    setBackgroundInert(false);
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  for (i = 0; i < buttons.length; i += 1) {
    (function (idx) {
      buttons[idx].addEventListener("click", function () {
        openModal(idx, buttons[idx]);
      });
    }(i));
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", function () {
      showSlide(currentIndex - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", function () {
      showSlide(currentIndex + 1);
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", closeModal);
  }

  modal.addEventListener("click", function (event) {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", function (event) {
    var focusable;
    var first;
    var last;

    if (modal.hidden) {
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
    } else if (event.key === "Tab") {
      focusable = modal.querySelectorAll("button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])");
      if (!focusable.length) {
        return;
      }
      first = focusable[0];
      last = focusable[focusable.length - 1];

      if (event.shiftKey) {
        if (document.activeElement === first || !modal.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !modal.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    } else if (event.key === "ArrowLeft") {
      showSlide(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
      showSlide(currentIndex + 1);
    }
  });
}

document.addEventListener("DOMContentLoaded", initGallery);
