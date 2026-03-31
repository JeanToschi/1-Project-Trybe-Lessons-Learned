const STORAGE_KEY = "donana_calendar";
const AUTH_KEY = "donana_auth";

const redirectIfUnauthorized = () => {
  if (localStorage.getItem(AUTH_KEY) !== "true") {
    window.location.href = "./index.html";
  }
};

const loadCalendarData = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : {};
};

const saveCalendarData = (data) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

const getMonthKey = (date) => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const getMonthName = (date) => {
  return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
};

const weekdayLabels = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const renderAdminCalendar = (baseDate, selectedDate, onSelect) => {
  const data = loadCalendarData();
  const monthKey = getMonthKey(baseDate);
  if (!data[monthKey]) data[monthKey] = {};

  const titleEl = document.getElementById("admin-calendar-title");
  const grid = document.getElementById("admin-calendar-grid");
  if (!titleEl || !grid) return;

  titleEl.textContent = getMonthName(baseDate);
  grid.innerHTML = "";

  weekdayLabels.forEach((label) => {
    const cell = document.createElement("div");
    cell.className = "calendar-weekday";
    cell.textContent = label;
    grid.appendChild(cell);
  });

  const firstDay = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0).getDate();

  for (let i = 0; i < startOffset; i += 1) {
    const empty = document.createElement("div");
    empty.className = "calendar-empty";
    grid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${monthKey}-${String(day).padStart(2, "0")}`;
    const info = data[monthKey][dateKey] || {
      status: "available",
      price: 320,
      guests: { adults: 2, children: 0 },
      checkinTime: "14:00",
      checkoutTime: "12:00",
      isCheckin: false,
      isCheckout: false,
    };
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = `calendar-day ${info.status}`;
    if (selectedDate === dateKey) cell.classList.add("selected");
    cell.dataset.date = dateKey;

    const dayLabel = document.createElement("span");
    dayLabel.className = "day-number";
    dayLabel.textContent = String(day);

    const price = document.createElement("span");
    price.className = "day-price";
    price.textContent = `R$ ${info.price}`;

    const status = document.createElement("span");
    status.className = "day-status";
    status.textContent = info.status === "available" ? "Disponível" : "Indisponível";

    const times = document.createElement("span");
    times.className = "day-time";
    const timeParts = [];
    if (info.isCheckin) timeParts.push(`Check-in ${info.checkinTime || "--:--"}`);
    if (info.isCheckout) timeParts.push(`Check-out ${info.checkoutTime || "--:--"}`);
    times.textContent = timeParts.join(" · ");

    cell.appendChild(dayLabel);
    cell.appendChild(price);
    cell.appendChild(status);
    if (timeParts.length > 0) cell.appendChild(times);

    cell.addEventListener("click", () => onSelect(dateKey));
    grid.appendChild(cell);
  }
};

const init = () => {
  redirectIfUnauthorized();

  const state = { date: new Date(), selected: null };
  const selectedLabel = document.getElementById("selected-date");
  const form = document.getElementById("admin-form");
  const feedback = document.getElementById("admin-feedback");
  const summary = document.getElementById("admin-summary");

  const selectDate = (dateKey) => {
    state.selected = dateKey;
    const data = loadCalendarData();
    const monthKey = dateKey.slice(0, 7);
    const info = data[monthKey]?.[dateKey] || {
      status: "available",
      price: 320,
      guests: { adults: 2, children: 0 },
      checkinTime: "14:00",
      checkoutTime: "12:00",
      isCheckin: false,
      isCheckout: false,
    };

    if (selectedLabel) selectedLabel.textContent = `Selecionado: ${dateKey.split("-").reverse().join("/")}`;
    if (form) {
      form.status.value = info.status;
      form.price.value = info.price;
      form.adults.value = info.guests?.adults ?? 0;
      form.children.value = info.guests?.children ?? 0;
      form.checkinTime.value = info.checkinTime || "";
      form.checkoutTime.value = info.checkoutTime || "";
      form.isCheckin.checked = Boolean(info.isCheckin);
      form.isCheckout.checked = Boolean(info.isCheckout);
    }

    if (summary) {
      const dateLabel = dateKey.split("-").reverse().join("/");
      const statusLabel = info.status === "available" ? "Disponível" : "Indisponível";
      const guestsLabel = `${info.guests?.adults ?? 0} adultos, ${info.guests?.children ?? 0} crianças`;
      const checkinText = info.isCheckin ? info.checkinTime || "--:--" : "—";
      const checkoutText = info.isCheckout ? info.checkoutTime || "--:--" : "—";
      summary.innerHTML = `
        <h4>Resumo da data</h4>
        <ul class="summary-list">
          <li><strong>Data:</strong> ${dateLabel}</li>
          <li><strong>Status:</strong> ${statusLabel}</li>
          <li><strong>Valor:</strong> R$ ${info.price}</li>
          <li><strong>Hóspedes:</strong> ${guestsLabel}</li>
          <li><strong>Check-in:</strong> ${checkinText}</li>
          <li><strong>Check-out:</strong> ${checkoutText}</li>
        </ul>
      `;
    }

    renderAdminCalendar(state.date, state.selected, selectDate);
  };

  renderAdminCalendar(state.date, state.selected, selectDate);

  document.querySelectorAll("[data-cal-nav]").forEach((button) => {
    button.addEventListener("click", () => {
      const dir = button.getAttribute("data-cal-nav");
      state.date = new Date(state.date.getFullYear(), state.date.getMonth() + (dir === "next" ? 1 : -1), 1);
      renderAdminCalendar(state.date, state.selected, selectDate);
    });
  });

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!state.selected) {
        if (feedback) feedback.textContent = "Selecione uma data para editar.";
        return;
      }

      const data = loadCalendarData();
      const monthKey = state.selected.slice(0, 7);
      if (!data[monthKey]) data[monthKey] = {};

      data[monthKey][state.selected] = {
        status: form.status.value,
        price: Number(form.price.value) || 0,
        guests: {
          adults: Number(form.adults.value) || 0,
          children: Number(form.children.value) || 0,
        },
        checkinTime: form.checkinTime.value,
        checkoutTime: form.checkoutTime.value,
        isCheckin: form.isCheckin.checked,
        isCheckout: form.isCheckout.checked,
      };

      saveCalendarData(data);
      if (feedback) feedback.textContent = "Atualizado com sucesso.";
      selectDate(state.selected);
    });
  }

  const logout = document.getElementById("logout-button");
  if (logout) {
    logout.addEventListener("click", () => {
      localStorage.removeItem(AUTH_KEY);
      window.location.href = "./index.html";
    });
  }
};

init();
