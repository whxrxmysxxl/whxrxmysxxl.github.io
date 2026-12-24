(function () {
  var race = document.getElementById('race');
  var button = document.getElementById('run');
  var status = document.getElementById('say');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var names = { uk: { a: 'Олена', b: 'Максим' }, en: { a: 'Olena', b: 'Maksym' } };

  function finish(announce) {
    var lang = document.documentElement.lang === 'en' ? 'en' : 'uk';
    var winner = Math.random() < 0.5 ? 'a' : 'b';
    race.dataset.winner = winner;
    race.dataset.state = 'done';
    button.disabled = false;
    if (!announce) return;
    status.textContent = names[lang][winner] + (lang === 'uk' ? ': 201, записано. Другий запит: 409, час зайнятий.' : ': 201, booked. The other request: 409, time taken.');
  }

  function run(announce) {
    if (race.dataset.state === 'run') return;
    status.textContent = '';
    race.dataset.state = 'run';
    button.disabled = true;
    setTimeout(finish, calm.matches ? 0 : 1100, announce);
  }

  button.addEventListener('click', function () { run(true); });
  if (!calm.matches) run(false);
})();
