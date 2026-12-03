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

  /* Открывает модальное окно и переводит фокус на кнопку закрытия */
  function openModal(index, trigger) {
    lastTrigger = trigger;
    showSlide(index);
    modal.hidden = false;
    if (closeBtn) {
      closeBtn.focus();
    }
  }

  /* Закрывает модальное окно и возвращает фокус на превью */
  function closeModal() {
    modal.hidden = true;
    modalImg.src = "";
    if (lastTrigger) {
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
    if (modal.hidden) {
      return;
    }
    if (event.key === "Escape") {
      closeModal();
    } else if (event.key === "ArrowLeft") {
      showSlide(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
      showSlide(currentIndex + 1);
    }
  });
}

document.addEventListener("DOMContentLoaded", initGallery);
