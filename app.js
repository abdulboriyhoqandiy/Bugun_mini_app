(function () {
  "use strict";

  const STORAGE_KEY = "bugun_mini_app_v1";
  const PRAYERS = ["Bomdod", "Peshin", "Asr", "Shom", "Xufton"];

  // Zikr va salovatlar ro'yxatini shu yerda bemalol yangilashingiz mumkin:
  const DEFAULT_DHIKRS = [
    { id: "subhanallah", title: "Subhanalloh", type: "Zikr", target: 100 },
    { id: "alhamdulillah", title: "Alhamdulillah", type: "Zikr", target: 100 },
    { id: "allahuakbar", title: "Allohu akbar", type: "Zikr", target: 100 },
    { id: "salovat", title: "Salovat", type: "Salovat", target: 100 }
  ];

  function createInitialState() {
    const counts = {};
    DEFAULT_DHIKRS.forEach((d) => {
      counts[d.id] = 0;
    });

    const prayers = {};
    PRAYERS.forEach((p) => {
      prayers[p] = false;
    });

    return {
      activeTab: "today",
      cycleDay: 1,
      cycleLength: 30,
      dhikrCounts: counts,
      quranPages: 0,
      quranTarget: 2,
      prayers: prayers,
      qazoCount: 0,
      tahajjudDone: false,
      tahajjudNote: "Tungi uyg‘onish va sokin ibodat uchun tayyorlaning.",
      conscienceNote: "Vijdon oldida rosti: bugungi tahajjud samimiy va shoshilmasdan o‘qildimi?",
      fastingToday: false,
      fastingMonthDays: 0
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      return Object.assign(createInitialState(), parsed);
    } catch (e) {
      return createInitialState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // ignore storage errors
    }
  }

  function getTodayCompletionPercent() {
    const dhikrSum = DEFAULT_DHIKRS.reduce((acc, item) => {
      const cur = Number(state.dhikrCounts[item.id] || 0);
      return acc + Math.min(1, cur / Math.max(1, item.target));
    }, 0);
    const dhikrRatio = dhikrSum / DEFAULT_DHIKRS.length;

    const quranRatio = Math.min(1, Number(state.quranPages || 0) / Math.max(1, state.quranTarget));

    const prayerDoneCount = PRAYERS.filter((p) => Boolean(state.prayers[p])).length;
    const prayerRatio = prayerDoneCount / PRAYERS.length;

    const tahajjudRatio = state.tahajjudDone ? 1 : 0;
    const fastingRatio = state.fastingToday ? 1 : 0;

    const totalRatio = (dhikrRatio + quranRatio + prayerRatio + tahajjudRatio + fastingRatio) / 5;
    return Math.round(totalRatio * 100);
  }

  function renderToday(container) {
    const pct = getTodayCompletionPercent();
    const totalDhikr = DEFAULT_DHIKRS.reduce((s, d) => s + Number(state.dhikrCounts[d.id] || 0), 0);
    const prayerDone = PRAYERS.filter((p) => state.prayers[p]).length;

    container.innerHTML = `
      <section class="card card-hero">
        <div class="row-between">
          <div>
            <p class="card-meta" style="margin-top:0;">Bugungi umumiy bajarilish</p>
            <p class="card-meta">${pct === 100 ? "Bugungi vazifalar to‘liq bajarildi" : "Kundalik ibodat ko‘rsatkichi"}</p>
          </div>
          <div class="pct-badge">${pct}%</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%;"></div>
        </div>
      </section>

      <section class="card">
        <div class="row-between">
          <div>
            <h2 class="card-title">Zikr va Salovatlar</h2>
            <p class="card-meta">Jami bugun: ${totalDhikr} marta</p>
          </div>
          <button class="action-btn secondary" data-go="dhikr" type="button">Ochish</button>
        </div>
      </section>

      <section class="card">
        <div class="row-between">
          <div>
            <h2 class="card-title">Qur'on</h2>
            <p class="card-meta">${state.quranPages} / ${state.quranTarget} sahifa</p>
          </div>
          <button class="action-btn secondary" data-go="quran" type="button">Ochish</button>
        </div>
      </section>

      <section class="card">
        <div class="row-between">
          <div>
            <h2 class="card-title">5 vaqt Namoz</h2>
            <p class="card-meta">${prayerDone}/5 bajarildi · Qazo: ${state.qazoCount}</p>
          </div>
          <button class="action-btn secondary" data-go="prayer" type="button">Ochish</button>
        </div>
      </section>

      <section class="card">
        <div class="row-between">
          <div>
            <h2 class="card-title">Tahajjud</h2>
            <p class="card-meta">${state.tahajjudDone ? "Bajarildi" : "Hali belgilanmagan"} · Eslatma va vijdonga havola</p>
          </div>
          <button class="action-btn secondary" data-go="tahajjud" type="button">Ochish</button>
        </div>
      </section>

      <section class="card">
        <div class="row-between">
          <div>
            <h2 class="card-title">Ro‘za</h2>
            <p class="card-meta">Bugun: ${state.fastingToday ? "Tutildi" : "Belgilanmagan"} · Shu oyda: ${state.fastingMonthDays} kun</p>
          </div>
          <button class="action-btn secondary" data-go="fasting" type="button">Ochish</button>
        </div>
      </section>
    `;

    container.querySelectorAll("[data-go]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.getAttribute("data-go");
        saveState();
        renderAll();
      });
    });
  }

  function renderDhikr(container) {
    container.innerHTML = DEFAULT_DHIKRS.map((item) => {
      const cur = Number(state.dhikrCounts[item.id] || 0);
      const p = Math.min(100, Math.round((cur / Math.max(1, item.target)) * 100));
      return `
        <section class="card">
          <div class="row-between">
            <div>
              <h2 class="card-title">${item.title}</h2>
              <p class="card-meta">${item.type} · ${cur} / ${item.target}</p>
            </div>
            <div class="pct-badge" style="font-size:18px;">${p}%</div>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${p}%;"></div>
          </div>
          <div class="chips-grid">
            <button class="action-btn" data-dhikr-inc="${item.id}" data-step="1" type="button">+1</button>
            <button class="chip-btn" data-dhikr-inc="${item.id}" data-step="33" type="button">+33</button>
            <button class="chip-btn" data-dhikr-inc="${item.id}" data-step="100" type="button">+100</button>
            <button class="chip-btn" data-dhikr-reset="${item.id}" type="button">Nollash</button>
          </div>
        </section>
      `;
    }).join("");

    container.querySelectorAll("[data-dhikr-inc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-dhikr-inc");
        const step = Number(btn.getAttribute("data-step") || 1);
        state.dhikrCounts[id] = Number(state.dhikrCounts[id] || 0) + step;
        saveState();
        renderAll();
      });
    });

    container.querySelectorAll("[data-dhikr-reset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-dhikr-reset");
        state.dhikrCounts[id] = 0;
        saveState();
        renderAll();
      });
    });
  }

  function renderQuran(container) {
    const pct = Math.min(100, Math.round((state.quranPages / Math.max(1, state.quranTarget)) * 100));
    container.innerHTML = `
      <section class="card">
        <div class="row-between">
          <div>
            <h2 class="card-title">Qur'on tilovati</h2>
            <p class="card-meta">Bugun: ${state.quranPages} / ${state.quranTarget} sahifa</p>
          </div>
          <div class="pct-badge" style="font-size:20px;">${pct}%</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%;"></div>
        </div>
        <div class="chips-grid">
          <button class="action-btn" id="quran-plus" type="button">+1 sahifa</button>
          <button class="chip-btn" id="quran-plus2" type="button">+2 sahifa</button>
          <button class="chip-btn" id="quran-reset" type="button">Nollash</button>
        </div>
      </section>
    `;

    document.getElementById("quran-plus").onclick = () => {
      state.quranPages += 1;
      saveState();
      renderAll();
    };
    document.getElementById("quran-plus2").onclick = () => {
      state.quranPages += 2;
      saveState();
      renderAll();
    };
    document.getElementById("quran-reset").onclick = () => {
      state.quranPages = 0;
      saveState();
      renderAll();
    };
  }

  function renderPrayer(container) {
    const doneCount = PRAYERS.filter((p) => state.prayers[p]).length;
    container.innerHTML = `
      <section class="card">
        <h2 class="card-title">5 vaqt Farz Namoz</h2>
        <p class="card-meta">Bajarildi: ${doneCount}/5 · O‘qilmasa Qazo bo‘limiga yoziladi</p>
        <div class="chips-grid">
          ${PRAYERS.map((p) => {
            const checked = Boolean(state.prayers[p]);
            return `<button class="chip-btn ${checked ? "active" : ""}" data-prayer="${p}" type="button">${checked ? "✓ " : ""}${p}</button>`;
          }).join("")}
        </div>
        <div class="chips-grid" style="margin-top:14px;">
          <button class="action-btn secondary" id="add-missed-to-qazo" type="button">Belgilanmaganlarni Qazoga yozish</button>
        </div>
      </section>
    `;

    container.querySelectorAll("[data-prayer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.getAttribute("data-prayer");
        state.prayers[p] = !state.prayers[p];
        saveState();
        renderAll();
      });
    });

    document.getElementById("add-missed-to-qazo").onclick = () => {
      const missed = PRAYERS.filter((p) => !state.prayers[p]).length;
      if (missed > 0) {
        state.qazoCount = Number(state.qazoCount || 0) + missed;
        saveState();
        renderAll();
      }
    };
  }

  function renderTahajjud(container) {
    container.innerHTML = `
      <section class="card">
        <div class="row-between">
          <div>
            <h2 class="card-title">Tahajjud namozi</h2>
            <p class="card-meta">Alohida bo‘lim · Qazo yozilmaydi</p>
          </div>
          <button class="action-btn ${state.tahajjudDone ? "" : "secondary"}" id="toggle-tahajjud" type="button">
            ${state.tahajjudDone ? "✓ Bajarildi" : "Bajarildi deb belgilash"}
          </button>
        </div>

        <div class="card" style="margin-top:12px; background:var(--bg-card-soft);">
          <p class="gold-label" style="color:var(--emerald);">Eslatma</p>
          <textarea id="tahajjud-note-input" class="textarea-input" placeholder="Tahajjud uchun eslatma...">${state.tahajjudNote}</textarea>
        </div>

        <div class="gold-box">
          <p class="gold-label">Vijdonga havola</p>
          <textarea id="conscience-note-input" class="textarea-input" placeholder="Samimiy o‘z-o‘zini tekshirish savoli yoki mulohaza...">${state.conscienceNote}</textarea>
        </div>
      </section>
    `;

    document.getElementById("toggle-tahajjud").onclick = () => {
      state.tahajjudDone = !state.tahajjudDone;
      saveState();
      renderAll();
    };

    document.getElementById("tahajjud-note-input").addEventListener("input", (e) => {
      state.tahajjudNote = e.target.value;
      saveState();
    });

    document.getElementById("conscience-note-input").addEventListener("input", (e) => {
      state.conscienceNote = e.target.value;
      saveState();
    });
  }

  function renderFasting(container) {
    container.innerHTML = `
      <section class="card">
        <h2 class="card-title">Ro‘za</h2>
        <p class="card-meta">Bir oyda tutilgan ro‘zalar hisobi</p>
        <div class="row-between" style="margin-top:12px;">
          <div>
            <div class="pct-badge">${state.fastingMonthDays} kun</div>
            <p class="card-meta">Shu oyda jami tutilgan</p>
          </div>
          <button class="action-btn ${state.fastingToday ? "" : "secondary"}" id="toggle-fasting-today" type="button">
            ${state.fastingToday ? "✓ Bugun ro‘za tutildi" : "Bugun ro‘za tutdim"}
          </button>
        </div>
        <div class="chips-grid" style="margin-top:14px;">
          <button class="chip-btn" id="fasting-add-day" type="button">+1 kun (oylik hisob)</button>
          <button class="chip-btn" id="fasting-sub-day" type="button">-1 kun</button>
          <button class="chip-btn" id="fasting-reset-month" type="button">Oylikni nollash</button>
        </div>
      </section>
    `;

    document.getElementById("toggle-fasting-today").onclick = () => {
      state.fastingToday = !state.fastingToday;
      if (state.fastingToday) {
        state.fastingMonthDays += 1;
      } else {
        state.fastingMonthDays = Math.max(0, state.fastingMonthDays - 1);
      }
      saveState();
      renderAll();
    };

    document.getElementById("fasting-add-day").onclick = () => {
      state.fastingMonthDays += 1;
      saveState();
      renderAll();
    };

    document.getElementById("fasting-sub-day").onclick = () => {
      state.fastingMonthDays = Math.max(0, state.fastingMonthDays - 1);
      saveState();
      renderAll();
    };

    document.getElementById("fasting-reset-month").onclick = () => {
      state.fastingMonthDays = 0;
      state.fastingToday = false;
      saveState();
      renderAll();
    };
  }

  function renderQazo(container) {
    container.innerHTML = `
      <section class="card">
        <h2 class="card-title">Qazo namozlar</h2>
        <p class="card-meta">5 vaqt namozdan qolgan qazo hisobi</p>
        <div class="pct-badge" style="margin-top:10px;">${state.qazoCount} ta</div>
        <div class="chips-grid">
          <button class="action-btn" id="qazo-plus" type="button">+1 qazo</button>
          <button class="chip-btn" id="qazo-minus" type="button">-1 qoplandi</button>
          <button class="chip-btn" id="qazo-plus5" type="button">+5 qazo</button>
        </div>
      </section>
    `;

    document.getElementById("qazo-plus").onclick = () => {
      state.qazoCount += 1;
      saveState();
      renderAll();
    };
    document.getElementById("qazo-minus").onclick = () => {
      state.qazoCount = Math.max(0, state.qazoCount - 1);
      saveState();
      renderAll();
    };
    document.getElementById("qazo-plus5").onclick = () => {
      state.qazoCount += 5;
      saveState();
      renderAll();
    };
  }

  function renderCycle(container) {
    container.innerHTML = `
      <section class="card">
        <h2 class="card-title">Sikl kuzatuvi</h2>
        <p class="card-meta">Joriy sikl: ${state.cycleDay}-kun / ${state.cycleLength}-kun</p>
        <div class="chips-grid">
          <button class="action-btn" id="cycle-next" type="button">Keyingi kun (+1)</button>
          <button class="chip-btn" id="cycle-reset" type="button">1-kunga qaytarish</button>
        </div>
      </section>
    `;

    document.getElementById("cycle-next").onclick = () => {
      state.cycleDay = state.cycleDay >= state.cycleLength ? 1 : state.cycleDay + 1;
      saveState();
      renderAll();
    };

    document.getElementById("cycle-reset").onclick = () => {
      state.cycleDay = 1;
      saveState();
      renderAll();
    };
  }

  const TITLES = {
    today: "Bugun",
    dhikr: "Zikr / Salovat",
    quran: "Qur'on",
    prayer: "Namoz",
    tahajjud: "Tahajjud",
    fasting: "Ro‘za",
    qazo: "Qazo",
    cycle: "Sikl"
  };

  function renderAll() {
    const contentEl = document.getElementById("app-content");
    const titleEl = document.getElementById("page-title");
    const subEl = document.getElementById("page-subtitle");

    if (!contentEl) return;

    const tab = state.activeTab || "today";
    titleEl.textContent = TITLES[tab] || "Bugun";
    subEl.textContent = `1-oy to‘plami · ${state.cycleDay}-kun`;

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
    });

    if (tab === "dhikr") renderDhikr(contentEl);
    else if (tab === "quran") renderQuran(contentEl);
    else if (tab === "prayer") renderPrayer(contentEl);
    else if (tab === "tahajjud") renderTahajjud(contentEl);
    else if (tab === "fasting") renderFasting(contentEl);
    else if (tab === "qazo") renderQazo(contentEl);
    else if (tab === "cycle") renderCycle(contentEl);
    else renderToday(contentEl);
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeTab = btn.getAttribute("data-tab");
      saveState();
      renderAll();
    });
  });

  document.getElementById("reset-btn").addEventListener("click", () => {
    const monthDays = state.fastingMonthDays;
    const qazo = state.qazoCount;
    const cycleDay = state.cycleDay;
    state = createInitialState();
    state.fastingMonthDays = monthDays;
    state.qazoCount = qazo;
    state.cycleDay = cycleDay;
    saveState();
    renderAll();
  });

  renderAll();
})();
