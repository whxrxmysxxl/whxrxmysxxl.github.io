(function () {
  var root = document.documentElement;
  var langButton = document.getElementById('lang');
  var themeButton = document.getElementById('theme');
  var kit = document.getElementById('kit');
  var titles = {
    uk: 'Vyrii, кейс - Роман Сарваді',
    en: 'Vyrii case study - Roman Sarvadi'
  };

  function remember(key, value) {
    try { localStorage.setItem(key, value); } catch (error) {}
  }

  function setLang(lang) {
    root.lang = lang;
    document.title = titles[lang];
    langButton.textContent = lang === 'uk' ? 'EN' : 'UA';
    langButton.setAttribute('aria-label', lang === 'uk' ? 'Switch to English' : 'Перемкнути на українську');
    document.querySelectorAll('[data-alt-en]').forEach(function (image) {
      image.alt = lang === 'uk' ? image.dataset.altUk : image.dataset.altEn;
    });
    remember('lang', lang);
  }

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    themeButton.setAttribute('aria-label', theme === 'dark' ? 'Світла тема / Light theme' : 'Темна тема / Dark theme');
    remember('theme', theme);
  }

  function pick(button) {
    kit.setAttribute('data-' + button.dataset.set, button.value);
    document.querySelectorAll('[data-set="' + button.dataset.set + '"]').forEach(function (other) {
      other.setAttribute('aria-pressed', String(other === button));
    });
  }

  setLang(root.lang === 'en' ? 'en' : 'uk');
  setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  langButton.addEventListener('click', function () { setLang(root.lang === 'uk' ? 'en' : 'uk'); });
  themeButton.addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });
  document.querySelectorAll('[data-set]').forEach(function (button) {
    button.addEventListener('click', function () { pick(button); });
  });
})();
