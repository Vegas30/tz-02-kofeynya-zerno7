/**
 * gallery.js — галерея учебного класса
 */

(function() {
  'use strict';
  
  function init() {
    var galleryItems = document.querySelectorAll('.gallery__item img');
    
    galleryItems.forEach(function(img, index) {
      img.addEventListener('click', function() {
        if (window.Z7 && window.Z7.track) {
          Z7.track('gallery_view', { photo_index: index + 1 });
        }
      });
    });
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();