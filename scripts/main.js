const STORAGE_KEY = "donana_calendar";
const AUTH_KEY = "donana_auth";

const defaultData = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const sample = {};
  const stays = [
    { start: 2, end: 4, price: 320, adults: 2, children: 0, checkin: "14:00", checkout: "12:00" },
    { start: 6, end: 9, price: 360, adults: 2, children: 1, checkin: "15:00", checkout: "11:00" },
    { start: 12, end: 14, price: 340, adults: 3, children: 0, checkin: "13:30", checkout: "12:00" },
    { start: 18, end: 21, price: 380, adults: 2, children: 2, checkin: "14:30", checkout: "11:30" },
    { start: 24, end: 27, price: 320, adults: 1, children: 0, checkin: "16:00", checkout: "12:00" },
  ];

  stays.forEach((stay) => {
    for (let day = stay.start; day <= stay.end; day += 1) {
      const dateKey = `${monthKey}-${String(day).padStart(2, "0")}`;
      sample[dateKey] = {
        status: "unavailable",
        price: stay.price,
        guests: { adults: stay.adults, children: stay.children },
        checkinTime: stay.checkin,
        checkoutTime: stay.checkout,
        isCheckin: day === stay.start,
        isCheckout: day === stay.end,
      };
    }
  });

  [1, 5, 10, 16, 22, 28].forEach((day) => {
    const dateKey = `${monthKey}-${String(day).padStart(2, "0")}`;
    if (!sample[dateKey]) {
      sample[dateKey] = {
        status: "available",
        price: 320,
        guests: { adults: 2, children: 0 },
        checkinTime: "14:00",
        checkoutTime: "12:00",
        isCheckin: false,
        isCheckout: false,
      };
    }
  });
  return { [monthKey]: sample };
};

const loadCalendarData = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  const seed = defaultData();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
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

const renderPublicCalendar = (baseDate) => {
  const data = loadCalendarData();
  const monthKey = getMonthKey(baseDate);
  if (!data[monthKey]) {
    data[monthKey] = {};
    saveCalendarData(data);
  }

  const titleEl = document.getElementById("public-calendar-title");
  const grid = document.getElementById("public-calendar-grid");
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
    const cell = document.createElement("div");
    cell.className = `calendar-day ${info.status}`;

    const dayLabel = document.createElement("span");
    dayLabel.className = "day-number";
    dayLabel.textContent = String(day);

    const price = document.createElement("span");
    price.className = "day-price";
    price.textContent = `R$ ${info.price}`;

    const status = document.createElement("span");
    status.className = "day-status";
    status.textContent = info.status === "available" ? "Disponível" : "Indisponível";

    cell.appendChild(dayLabel);
    cell.appendChild(price);
    cell.appendChild(status);
    grid.appendChild(cell);
  }
};

const setupCalendarNav = (state) => {
  document.querySelectorAll("[data-cal-nav]").forEach((button) => {
    button.addEventListener("click", () => {
      const dir = button.getAttribute("data-cal-nav");
      state.date = new Date(state.date.getFullYear(), state.date.getMonth() + (dir === "next" ? 1 : -1), 1);
      renderPublicCalendar(state.date);
    });
  });
};

const setupLogin = () => {
  const form = document.getElementById("login-form");
  const feedback = document.getElementById("login-feedback");
  if (!form || !feedback) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const username = data.get("username");
    const password = data.get("password");

    if (username === "admin" && password === "admin") {
      localStorage.setItem(AUTH_KEY, "true");
      feedback.textContent = "Login realizado. Redirecionando...";
      window.location.href = "./admin.html";
      return;
    }

    feedback.textContent = "Usuário ou senha incorretos.";
  });
};

const init = () => {
  const state = { date: new Date() };
  renderPublicCalendar(state.date);
  setupCalendarNav(state);
  setupLogin();
};

init();
