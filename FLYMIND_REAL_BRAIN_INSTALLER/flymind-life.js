/* FLYMIND Life layer for FlyBrain. The upstream FlyBrain engine owns the fly,
   sensory signals, connectome worker and motor behaviour. This layer adds the
   fictional age/money/apartment story and lets purchases spawn food in-engine. */
(function () {
  'use strict';
  if (window.__FLYMIND_LIFE_INSTALLED__) return;
  window.__FLYMIND_LIFE_INSTALLED__ = true;

  var state = {
    started: false,
    money: 1000,
    age: 18,
    day: 1,
    startedAt: 0,
    log: [],
    trackedFood: [],
    nextFoodId: 1,
    lastFoodCount: 0,
    dayLengthMs: 120000,
    lastKnownBrainReady: false,
    engineLoadDeadline: Date.now() + 45000
  };

  var root = document.createElement('div');
  root.id = 'flymind-life-root';
  root.innerHTML = `
    <section class="fm-splash" id="fmSplash">
      <div class="fm-story">
        <div class="fm-kicker">FLYMIND · LIFE SIM / CONNECTOME EXPERIMENT</div>
        <h1>Мире исполнилось 18.</h1>
        <p>Она выросла в небогатой семье. Родители не смогли обеспечить ей беззаботный старт, но отдали небольшую квартиру и последние <b>1 000 ₽</b> на первое время. Сегодня Мира начинает самостоятельную жизнь.</p>
        <div class="fm-gift">
          <div><strong>18 лет</strong><span>совершеннолетие в сюжете</span></div>
          <div><strong>1 000 ₽</strong><span>все стартовые деньги</span></div>
          <div><strong>Квартира</strong><span>небольшая, своя</span></div>
        </div>
        <p>Мира — игровая антропоморфная муха. Её реакции на еду, свет и прикосновения будут идти через подключённую модель FlyWire, а бюджет и взрослая жизнь — через игровые правила.</p>
        <button class="fm-btn primary" id="fmStart">Въехать и начать →</button>
        <p class="fm-note">Научная оговорка: настоящая плодовая мушка живёт не 18 лет. Возраст и семейная история — художественный слой игры. Нейросимуляция — приближённая LIF-модель коннектома, не цифровое сознание.</p>
      </div>
    </section>

    <section class="fm-hud" id="fmHud" hidden>
      <div class="fm-head"><span class="fm-brand">FLYMIND / LIFE</span><span class="fm-day" id="fmDay">ДЕНЬ 1 · 18 ЛЕТ</span></div>
      <div class="fm-row"><span>Деньги</span><strong class="fm-money" id="fmMoney">1 000 ₽</strong></div>
      <div class="fm-row"><span>Жильё</span><strong>Своя квартира</strong></div>
      <div class="fm-row"><span>Голод</span><strong id="fmHungerText">—</strong></div>
      <div class="fm-meter"><i id="fmHungerBar"></i></div>
      <div class="fm-row"><span>Энергия</span><strong id="fmEnergyText">—</strong></div>
      <div class="fm-meter energy"><i id="fmEnergyBar"></i></div>
      <div class="fm-row"><span>Поведение</span><strong id="fmBehaviour">ожидание</strong></div>
      <div class="fm-actions">
        <button class="fm-btn primary" id="fmShop">Магазин</button>
        <button class="fm-btn" id="fmStoryLog">Дневник</button>
      </div>
      <div class="fm-brain" id="fmBrain"><span class="fm-dot"></span><b>Мозг:</b> загрузка коннектома…</div>
      <div class="fm-log" id="fmLog" aria-live="polite"></div>
    </section>

    <section class="fm-modal" id="fmShopModal" hidden>
      <div class="fm-modal-card">
        <div class="fm-modal-head"><h2>Магазин у дома</h2><button class="fm-close" id="fmShopClose" aria-label="Закрыть">×</button></div>
        <div class="fm-shop-item"><div>🍎 Яблоко<small>Еда для Миры · 1 порция</small></div><button class="fm-btn" data-food="apple">90 ₽</button></div>
        <div class="fm-shop-item"><div>🍌 Банан<small>Еда для Миры · 1 порция</small></div><button class="fm-btn" data-food="banana">120 ₽</button></div>
        <div class="fm-shop-item"><div>🍇 Виноград<small>Еда для Миры · 1 порция</small></div><button class="fm-btn" data-food="grapes">160 ₽</button></div>
        <div class="fm-status" id="fmShopStatus"></div>
        <p class="fm-note">В текущей модели все три покупки подаются в мозг как общий сигнал «пища рядом». Различия вкуса и питательной ценности пока не моделируются.</p>
      </div>
    </section>
  `;
  document.body.appendChild(root);

  var $ = function (id) { return document.getElementById(id); };
  var moneyFormat = new Intl.NumberFormat('ru-RU');
  var itemPrices = { apple: 90, banana: 120, grapes: 160 };
  var itemNames = { apple: 'яблоко', banana: 'банан', grapes: 'виноград' };

  function logEvent(message) {
    var time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    state.log.unshift(time + ' · ' + message);
    state.log = state.log.slice(0, 12);
    renderLog();
  }

  function renderLog() {
    var el = $('fmLog');
    if (!el) return;
    el.innerHTML = state.log.length
      ? state.log.slice(0, 5).map(function (entry) { return '<div>' + escapeHtml(entry) + '</div>'; }).join('')
      : '<div>Пока событий нет.</div>';
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function getBrain() { return window.BRAIN || null; }
  function getFood() { return Array.isArray(window.food) ? window.food : null; }
  function getFly() { return window.fly || null; }

  function drawApartment(ctx) {
    var w = window.innerWidth;
    var h = window.innerHeight;
    var left = Math.min(42, w * 0.035);
    var top = 66;
    var roomW = Math.max(300, w - left * 2);
    var roomH = Math.max(260, h - top - 38);

    // Decorative room only: the upstream neural model still controls the fly.
    ctx.fillStyle = '#172b31';
    ctx.fillRect(left, top, roomW, roomH);
    ctx.fillStyle = '#21383b';
    ctx.fillRect(left + 9, top + 9, roomW - 18, roomH - 18);
    ctx.strokeStyle = 'rgba(151,207,194,.12)';
    ctx.lineWidth = 1;
    for (var x = left + 30; x < left + roomW - 10; x += 42) {
      ctx.beginPath(); ctx.moveTo(x, top + 10); ctx.lineTo(x, top + roomH - 10); ctx.stroke();
    }
    for (var y = top + 30; y < top + roomH - 10; y += 42) {
      ctx.beginPath(); ctx.moveTo(left + 10, y); ctx.lineTo(left + roomW - 10, y); ctx.stroke();
    }
    // Window
    ctx.fillStyle = '#35616b'; ctx.fillRect(left + roomW * .39, top + 8, roomW * .22, 13);
    ctx.fillStyle = '#7bc8d0'; ctx.fillRect(left + roomW * .40, top + 10, roomW * .20, 8);
    // Bed
    ctx.fillStyle = '#314b61'; ctx.fillRect(left + roomW * .72, top + roomH * .18, roomW * .20, roomH * .23);
    ctx.fillStyle = '#9abac3'; ctx.fillRect(left + roomW * .73, top + roomH * .19, roomW * .18, roomH * .07);
    ctx.fillStyle = '#536f83'; ctx.fillRect(left + roomW * .73, top + roomH * .28, roomW * .18, roomH * .12);
    // Kitchen counter
    ctx.fillStyle = '#465b59'; ctx.fillRect(left + roomW * .08, top + roomH * .16, roomW * .23, roomH * .11);
    ctx.fillStyle = '#93aaa0'; ctx.fillRect(left + roomW * .09, top + roomH * .17, roomW * .21, 5);
    // Small table
    ctx.fillStyle = '#5a4838'; ctx.fillRect(left + roomW * .38, top + roomH * .62, roomW * .18, roomH * .10);
    ctx.fillStyle = '#94775a'; ctx.fillRect(left + roomW * .39, top + roomH * .63, roomW * .16, 5);
    // Door
    ctx.fillStyle = '#604b3d'; ctx.fillRect(left + roomW * .03, top + roomH * .77, roomW * .11, roomH * .18);
    ctx.fillStyle = '#d0b57a'; ctx.beginPath(); ctx.arc(left + roomW * .12, top + roomH * .86, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(223,245,237,.48)';
    ctx.font = '11px Segoe UI, Arial';
    ctx.fillText('КВАРТИРА МИРЫ', left + 16, top + roomH - 13);
  }

  // Draw the apartment under the engine's food objects. The engine's original
  // draw loop still renders the fly and remains responsible for movement.
  if (typeof window.drawFood === 'function' && window.ctx) {
    var originalDrawFood = window.drawFood;
    window.drawFood = function () {
      drawApartment(window.ctx);
      return originalDrawFood.apply(this, arguments);
    };
  }

  function startLife() {
    if (state.started) return;
    state.started = true;
    state.startedAt = Date.now();
    $('fmSplash').hidden = true;
    $('fmHud').hidden = false;
    var brain = getBrain();
    if (brain && brain.drives) {
      brain.drives.hunger = Math.max(brain.drives.hunger || 0, 0.52);
      brain.drives.fatigue = Math.min(brain.drives.fatigue || 0, 0.15);
    }
    logEvent('Мира переехала в свою небольшую квартиру. Родители оставили ей 1 000 ₽.');
    logEvent('Начался первый день самостоятельной жизни.');
    updateHud();
  }

  function buyFood(kind) {
    var price = itemPrices[kind];
    if (!price) return;
    if (state.money < price) {
      $('fmShopStatus').textContent = 'Не хватает денег. Осталось ' + moneyFormat.format(state.money) + ' ₽.';
      return;
    }
    var flyObj = getFly();
    var foodArr = getFood();
    var brain = getBrain();
    if (!flyObj || !foodArr || !brain || !brain.drives) {
      $('fmShopStatus').textContent = 'Игровой мир ещё загружается. Попробуй через пару секунд.';
      return;
    }

    state.money -= price;
    var angle = Math.random() * Math.PI * 2;
    var radius = 34;
    var x = Math.max(85, Math.min(window.innerWidth - 55, flyObj.x + Math.cos(angle) * radius));
    var y = Math.max(105, Math.min(window.innerHeight - 55, flyObj.y + Math.sin(angle) * radius));
    var item = { x: x, y: y, radius: 10, feedStart: 0, feedDuration: 0, eaten: 0, __flymindId: state.nextFoodId++, __flymindKind: kind };
    foodArr.push(item);
    state.trackedFood.push({ id: item.__flymindId, kind: kind });

    // The purchased item is inserted into FlyBrain's own world-food array.
    // Its main loop turns proximity into foodNearby/foodContact sensory input.
    brain.drives.hunger = Math.max(brain.drives.hunger, 0.78);
    $('fmShopStatus').textContent = 'Куплено: ' + itemNames[kind] + '. Ищи его рядом с Мирой на карте.';
    logEvent('Мира купила ' + itemNames[kind] + ' за ' + price + ' ₽. Пища добавлена в мир симуляции.');
    updateHud();
  }

  function updateHud() {
    if (!state.started) return;
    var brain = getBrain();
    $('fmMoney').textContent = moneyFormat.format(state.money) + ' ₽';
    $('fmDay').textContent = 'ДЕНЬ ' + state.day + ' · ' + state.age + ' ЛЕТ';

    if (brain && brain.drives) {
      var hunger = Math.max(0, Math.min(1, Number(brain.drives.hunger) || 0));
      var fatigue = Math.max(0, Math.min(1, Number(brain.drives.fatigue) || 0));
      var energy = 1 - fatigue;
      $('fmHungerText').textContent = Math.round(hunger * 100) + '%';
      $('fmEnergyText').textContent = Math.round(energy * 100) + '%';
      $('fmHungerBar').style.width = Math.round(hunger * 100) + '%';
      $('fmEnergyBar').style.width = Math.round(energy * 100) + '%';
    }
    var behaviour = window.behavior && window.behavior.current ? window.behavior.current : 'ожидание';
    $('fmBehaviour').textContent = behaviour;

    var ready = !!(brain && brain.workerReady);
    var brainEl = $('fmBrain');
    if (ready) {
      brainEl.innerHTML = '<span class="fm-dot ready"></span><b>FlyWire-модель активна</b><br>' +
        Number(brain.workerNeuronCount || 0).toLocaleString('ru-RU') + ' нейронов · ' +
        Number(brain.workerEdgeCount || 0).toLocaleString('ru-RU') + ' связей';
      state.lastKnownBrainReady = true;
    } else if (Date.now() > state.engineLoadDeadline) {
      brainEl.innerHTML = '<span class="fm-dot failed"></span><b>Полный коннектом не подтверждён.</b><br>Проверь, что открыта локальная версия и в engine/data лежат connectome.bin.gz и neuron_meta.json.';
    } else {
      brainEl.innerHTML = '<span class="fm-dot"></span><b>Мозг:</b> загрузка коннектома…';
    }
  }

  function tick() {
    if (!state.started) return;
    var elapsed = Date.now() - state.startedAt;
    var newDay = Math.floor(elapsed / state.dayLengthMs) + 1;
    if (newDay > state.day) {
      state.day = newDay;
      logEvent('Наступил день ' + state.day + '. Мира продолжает самостоятельную жизнь.');
    }
    var foodArr = getFood() || [];
    for (var i = state.trackedFood.length - 1; i >= 0; i--) {
      var tracked = state.trackedFood[i];
      var stillExists = foodArr.some(function (item) { return item.__flymindId === tracked.id; });
      if (!stillExists) {
        logEvent('Мира съела ' + itemNames[tracked.kind] + '. Это изменило её внутреннее состояние.');
        state.trackedFood.splice(i, 1);
      }
    }
    updateHud();
  }

  $('fmStart').addEventListener('click', startLife);
  $('fmShop').addEventListener('click', function () { $('fmShopModal').hidden = false; $('fmShopStatus').textContent = ''; });
  $('fmShopClose').addEventListener('click', function () { $('fmShopModal').hidden = true; });
  $('fmShopModal').addEventListener('click', function (event) { if (event.target === $('fmShopModal')) $('fmShopModal').hidden = true; });
  $('fmShopModal').querySelectorAll('[data-food]').forEach(function (button) {
    button.addEventListener('click', function () { buyFood(button.getAttribute('data-food')); });
  });
  $('fmStoryLog').addEventListener('click', function () {
    var message = state.log.length ? state.log.join('\n') : 'Пока событий нет.';
    window.alert('Дневник Миры\n\n' + message.replace(/ · /g, ' — '));
  });

  // Add a subdued apartment interior behind the FlyBrain fly, keeping its
  // existing engine canvas and sensory/motor simulation intact.
  window.__FLYMIND_LIFE__ = {
    version: '0.2.0',
    start: startLife,
    buyFood: buyFood,
    getState: function () { return { money: state.money, age: state.age, day: state.day, started: state.started }; }
  };

  setInterval(tick, 500);
})();
