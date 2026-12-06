// ==========  CLUTCH.UA — інтерактивність  ==========
document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* --- мобільне меню --- */
  const burger = $('#burger'), nav = $('#nav');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  });
  $$('#nav a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open'); burger.classList.remove('open'); burger.setAttribute('aria-expanded', false);
  }));

  /* --- прогрес прокрутки, кнопка «нагору», активний пункт меню --- */
  const progress = $('#progress'), toTop = $('#toTop');
  const sections = $$('main section[id]');
  const onScroll = () => {
    const h = document.documentElement;
    progress.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
    toTop.classList.toggle('show', h.scrollTop > 600);
    let current = '';
    sections.forEach(s => { if (s.getBoundingClientRect().top < 120) current = s.id; });
    $$('#nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  onScroll();

  /* --- поява блоків при прокрутці + діаграма --- */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible', 'go'); io.unobserve(e.target); }
  }), { threshold: .15 });
  $$('.reveal, .chart').forEach(el => io.observe(el));

  /* --- анімовані лічильники --- */
  $$('.counter').forEach(el => {
    if (location.hash === '#shot') { el.textContent = el.dataset.to; return; } // режим для скріншотів
    const to = +el.dataset.to, start = to > 100 ? to - 120 : 0, t0 = performance.now(), dur = 1600;
    const tick = now => {
      const p = Math.min((now - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(start + (to - start) * eased);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => { el.textContent = to; }, dur + 150); // гарантоване фінальне значення
  });

  /* --- ролі: перевертання на сенсорних екранах --- */
  $$('.role').forEach(r => r.addEventListener('click', () => r.classList.toggle('flipped')));

  /* --- калькулятор закупівлі --- */
  const budget = $('#budget'), budgetOut = $('#budgetOut'), total = $('#total');
  const items = $$('#shop input');
  const money = n => '$' + n.toLocaleString('uk-UA');
  const recalc = () => {
    const b = +budget.value;
    const spent = items.filter(i => i.checked).reduce((s, i) => s + +i.dataset.price, 0);
    // якщо бюджет зменшився — знімаємо найдорожчі покупки
    if (spent > b) {
      const checked = items.filter(i => i.checked).sort((a, c) => c.dataset.price - a.dataset.price);
      checked[0].checked = false; return recalc();
    }
    const left = b - spent;
    budgetOut.textContent = money(b);
    total.innerHTML = `Витрачено: <b>${money(spent)}</b> · Залишок: <b>${money(left)}</b>`;
    items.forEach(i => {
      const no = !i.checked && +i.dataset.price > left;
      i.disabled = no; i.parentElement.classList.toggle('disabled', no);
    });
  };
  budget.addEventListener('input', recalc);
  items.forEach(i => i.addEventListener('change', recalc));
  recalc();

  /* --- чек-лист (зберігається в браузері) --- */
  const chks = $$('.chk'), cnt = $('#checkCount');
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem('clutch-checklist') || '[]'); } catch (e) {}
  chks.forEach((c, i) => { c.checked = !!saved[i]; });
  const upd = () => {
    cnt.textContent = chks.filter(c => c.checked).length + ' / ' + chks.length;
    try { localStorage.setItem('clutch-checklist', JSON.stringify(chks.map(c => c.checked))); } catch (e) {}
  };
  chks.forEach(c => c.addEventListener('change', upd)); upd();

  /* --- квіз --- */
  const Q = [
    { q: 'Скільки гравців у кожній команді в CS2?', a: ['4', '5', '6', '10'], r: 1, e: 'Класичний формат — 5 на 5.' },
    { q: 'До скількох перемог у раундах триває матч у форматі MR12?', a: ['12', '13', '16', '24'], r: 1, e: 'Потрібно виграти 13 раундів із 24 основного часу.' },
    { q: 'Як називається роль гравця, що керує тактикою команди?', a: ['Люркер', 'Ентрі-фрагер', 'IGL (капітан)', 'Сапорт'], r: 2, e: 'IGL — in-game leader, «мозок» команди.' },
    { q: 'Скільки коштує снайперська гвинтівка AWP?', a: ['$2700', '$3100', '$4750', '$5000'], r: 2, e: 'AWP — найдорожча гвинтівка гри: $4750.' },
    { q: 'Який Major виграла NAVI у 2024 році?', a: ['PGL Major Stockholm', 'PGL Major Copenhagen', 'IEM Cologne Major', 'BLAST Paris Major'], r: 1, e: 'PGL Major Copenhagen 2024 — перший Major в історії CS2.' },
    { q: 'Що таке «еко-раунд»?', a: ['Раунд без гранат', 'Раунд, коли команда заощаджує гроші', 'Останній раунд матчу', 'Раунд на пістолетах'], r: 1, e: 'Команда майже нічого не купує, щоб наступного раунду зробити повну закупівлю.' }
  ];
  let qi = 0, score = 0, qText, qAns, qFb, qNext, qNum, qScore;
  const box = $('#quizBox'), tpl = box.innerHTML;
  function bind() {
    qi = 0; score = 0;
    qText = $('#qText'); qAns = $('#qAnswers'); qFb = $('#qFeedback'); qNext = $('#qNext'); qNum = $('#qNum'); qScore = $('#qScore');
    qNext.addEventListener('click', next);
    render();
  }

  function render() {
    const cur = Q[qi];
    qNum.textContent = `Питання ${qi + 1} з ${Q.length}`;
    qScore.textContent = `Бали: ${score}`;
    qText.textContent = cur.q; qFb.textContent = ''; qNext.disabled = true;
    qAns.innerHTML = '';
    cur.a.forEach((txt, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = txt;
      b.addEventListener('click', () => answer(i, b)); qAns.appendChild(b);
    });
  }
  function answer(i, btn) {
    const cur = Q[qi], btns = $$('button', qAns);
    btns.forEach(b => b.disabled = true);
    btns[cur.r].classList.add('right');
    if (i === cur.r) { score++; qFb.textContent = '✔ Правильно! ' + cur.e; }
    else { btn.classList.add('wrong'); qFb.textContent = '✘ Ні. ' + cur.e; }
    qScore.textContent = `Бали: ${score}`;
    qNext.disabled = false;
    qNext.textContent = qi === Q.length - 1 ? 'Результат' : 'Далі';
  }
  function next() {
    if (qi < Q.length - 1) { qi++; render(); return; }
    const verdict = score === Q.length ? 'Ти зробив ейс! Готовий до клатчу.' :
                    score >= 4 ? 'Сильно! Ще трохи практики — і на турнір.' :
                    score >= 2 ? 'Непогано, але варто перечитати розділи вище.' : 'Почни з розділу «Що таке CS2» — усе вийде!';
    box.innerHTML = `<div class="quiz__result"><p>Твій результат</p><b>${score} / ${Q.length}</b><p>${verdict}</p><br><button class="btn btn--primary" id="qAgain">Пройти ще раз</button></div>`;
    $('#qAgain').addEventListener('click', () => { box.innerHTML = tpl; bind(); });
  }
  bind();

  /* --- лайтбокс для інфографіки --- */
  const lb = $('#lightbox');
  $('#infoLink').addEventListener('click', e => { e.preventDefault(); lb.hidden = false; });
  lb.addEventListener('click', () => { lb.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.hidden = true; });
});
