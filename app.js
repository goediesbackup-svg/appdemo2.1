// =====================
// NAVIGATION
// =====================

function hideAll() {
  document.querySelectorAll("section").forEach(section => {
    section.classList.add("hidden");
  });
}

window.showSection = function(id) {
  document.getElementById("homeScreen").style.display = "none";
  document.getElementById("overview").style.display = "none";
  hideAll();
  document.getElementById(id).classList.remove("hidden");
};

window.goHome = function() {
  document.getElementById("homeScreen").style.display = "block";
  document.getElementById("overview").style.display = "block";
  hideAll();
  updateOverview();
};

// =====================
// STORAGE
// =====================

function get(key) {
  return JSON.parse(localStorage.getItem(key)) || [];
}

function set(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let notes = get("notes");
let habits = get("habits");
let events = get("events");
let notifiedToday = get("notifiedToday");

// =====================
// INIT
// =====================

window.addEventListener("load", () => {
  loadBackup();

  notes = get("notes");
  habits = get("habits");
  events = get("events");
  notifiedToday = get("notifiedToday");

  renderNotes();
  renderHabits();
  renderCalendar();
  loadWeather();
  goHome();

  startReminderChecker();
});

// =====================
// WEATHER
// =====================

window.loadWeather = async function() {
  const weatherElement = document.getElementById("weather");

  if (!weatherElement) return;

  try {
    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=51.1942&longitude=5.9875&current_weather=true"
    );

    const data = await response.json();
    const weather = data.current_weather;

    weatherElement.innerHTML = `
      <b>Roermond</b><br>
      🌡 ${weather.temperature}°C<br>
      💨 Wind: ${weather.windspeed} km/h
    `;
  } catch {
    weatherElement.innerHTML = "Weather unavailable";
  }
};

// =====================
// TEXT HELPERS
// =====================

function limitWords(text, maxWords = 5) {
  if (!text) return "None";

  const words = text.trim().split(/\s+/);

  if (words.length <= maxWords) {
    return text;
  }

  return words.slice(0, maxWords).join(" ") + "...";
}

function firstWords(text, count = 2) {
  if (!text) return "None";
  return text.trim().split(/\s+/).slice(0, count).join(" ");
}

// =====================
// NOTIFICATIONS
// =====================

window.enableNotifications = function() {
  if (!("Notification" in window)) {
    alert("Notifications are not supported on this browser.");
    return;
  }

  Notification.requestPermission().then(permission => {
    if (permission === "granted") {
      alert("Notifications enabled!");
    } else {
      alert("Notifications were not enabled.");
    }
  });
};

function sendReminder(name) {
  if (!("Notification" in window)) return;

  if (Notification.permission === "granted") {
    new Notification("Reminder", {
      body: `isint it time for ${name} right now?`
    });
  }
}

function todayKey(type, id) {
  const today = new Date().toDateString();
  return `${today}-${type}-${id}`;
}

function currentTimeString() {
  const now = new Date();

  return (
    String(now.getHours()).padStart(2, "0") +
    ":" +
    String(now.getMinutes()).padStart(2, "0")
  );
}

function checkReminders() {
  const currentTime = currentTimeString();

  habits.forEach(habit => {
    if (!habit.time) return;

    const key = todayKey("habit", habit.id);

    if (habit.time === currentTime && !notifiedToday.includes(key)) {
      sendReminder(habit.name);
      notifiedToday.push(key);
      set("notifiedToday", notifiedToday);
    }
  });

  events.forEach(event => {
    if (!event.time) return;

    const key = todayKey("event", event.id);

    if (event.time === currentTime && !notifiedToday.includes(key)) {
      sendReminder(event.name);
      notifiedToday.push(key);
      set("notifiedToday", notifiedToday);
    }
  });
}

function startReminderChecker() {
  checkReminders();
  setInterval(checkReminders, 30000);
}

// =====================
// NOTES
// =====================

window.addNote = function() {
  const input = document.getElementById("noteInput");

  if (!input) return;

  const text = input.value.trim();

  if (!text) return;

  notes.push({
    id: Date.now(),
    text: text,
    createdAt: Date.now()
  });

  set("notes", notes);
  input.value = "";

  renderNotes();
  updateOverview();
  saveBackup();
};

window.deleteNote = function(id) {
  if (!confirm("Delete note?")) return;

  notes = notes.filter(note => note.id !== id);

  set("notes", notes);

  renderNotes();
  updateOverview();
  saveBackup();
};

window.renderNotes = function() {
  const list = document.getElementById("notesList");

  if (!list) return;

  const search =
    document.getElementById("noteSearch")?.value?.toLowerCase() || "";

  list.innerHTML = "";

  notes
    .filter(note => note.text.toLowerCase().includes(search))
    .sort((a, b) => (b.createdAt || b.id) - (a.createdAt || a.id))
    .forEach(note => {
      const li = document.createElement("li");

      li.innerHTML = `
        ${note.text}
        <button onclick="deleteNote(${note.id})">❌</button>
      `;

      list.appendChild(li);
    });
};

// =====================
// HABITS
// =====================

window.addHabit = function() {
  const nameInput = document.getElementById("habitName");
  const hourInput = document.getElementById("habitHour");
  const minuteInput = document.getElementById("habitMinute");

  if (!nameInput || !hourInput || !minuteInput) return;

  const name = nameInput.value.trim();
  const hour = String(hourInput.value || "0").padStart(2, "0");
  const minute = String(minuteInput.value || "0").padStart(2, "0");

  if (!name) return;

  habits.push({
    id: Date.now(),
    name: name,
    time: `${hour}:${minute}`,
    streak: 0,
    done: false,
    createdAt: Date.now()
  });

  set("habits", habits);

  nameInput.value = "";
  hourInput.value = "";
  minuteInput.value = "";

  renderHabits();
  updateOverview();
  saveBackup();
};

window.toggleHabit = function(id) {
  habits = habits.map(habit => {
    if (habit.id === id) {
      habit.done = !habit.done;

      if (habit.done) {
        habit.streak = (habit.streak || 0) + 1;
      }
    }

    return habit;
  });

  set("habits", habits);

  renderHabits();
  updateOverview();
  saveBackup();
};

window.deleteHabit = function(id) {
  if (!confirm("Delete habit?")) return;

  habits = habits.filter(habit => habit.id !== id);

  set("habits", habits);

  renderHabits();
  updateOverview();
  saveBackup();
};

window.renderHabits = function() {
  const list = document.getElementById("habitsList");

  if (!list) return;

  list.innerHTML = "";

  habits
    .sort((a, b) => (b.createdAt || b.id) - (a.createdAt || a.id))
    .forEach(habit => {
      const li = document.createElement("li");

      li.innerHTML = `
        ${habit.done ? "✅" : "⬜"} ${habit.name}
        ${habit.time ? `at ${habit.time}` : ""}
        🔥${habit.streak || 0}
        <button onclick="toggleHabit(${habit.id})">✔</button>
        <button onclick="deleteHabit(${habit.id})">❌</button>
      `;

      list.appendChild(li);
    });
};

// =====================
// CALENDAR
// =====================

window.addCalendarEvent = function() {
  const day = document.getElementById("daySelect")?.value;
  const time = document.getElementById("eventTime")?.value;
  const name = document.getElementById("eventName")?.value.trim();

  if (!day || !time || !name) return;

  events.push({
    id: Date.now(),
    day: day,
    time: time,
    name: name,
    createdAt: Date.now()
  });

  set("events", events);

  document.getElementById("eventTime").value = "";
  document.getElementById("eventName").value = "";

  renderCalendar();
  updateOverview();
  saveBackup();
};

window.deleteEvent = function(id) {
  if (!confirm("Delete event?")) return;

  events = events.filter(event => event.id !== id);

  set("events", events);

  renderCalendar();
  updateOverview();
  saveBackup();
};

window.renderCalendar = function() {
  const calendar = document.getElementById("weeklyCalendar");

  if (!calendar) return;

  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
  ];

  calendar.innerHTML = "";

  days.forEach(day => {
    const column = document.createElement("div");
    column.className = "day-column";

    column.innerHTML = `<b>${day}</b>`;

    events
      .filter(event => event.day === day)
      .sort((a, b) => a.time.localeCompare(b.time))
      .forEach(event => {
        const eventDiv = document.createElement("div");
        eventDiv.className = "event";

        eventDiv.innerHTML = `
          <strong>${event.time}</strong><br>
          ${event.name}
          <br>
          <button onclick="deleteEvent(${event.id})">❌</button>
        `;

        column.appendChild(eventDiv);
      });

    calendar.appendChild(column);
  });
};

// =====================
// OVERVIEW
// =====================

function getRecentNote() {
  if (!notes.length) return null;

  return [...notes].sort(
    (a, b) => (b.createdAt || b.id) - (a.createdAt || a.id)
  )[0];
}

function getRecentHabit() {
  if (!habits.length) return null;

  return [...habits].sort(
    (a, b) => (b.createdAt || b.id) - (a.createdAt || a.id)
  )[0];
}

function getSoonestEvent() {
  if (!events.length) return null;

  const dayOrder = {
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
    Sunday: 7
  };

  return [...events].sort((a, b) => {
    const dayCompare = dayOrder[a.day] - dayOrder[b.day];

    if (dayCompare !== 0) return dayCompare;

    return a.time.localeCompare(b.time);
  })[0];
}

function updateOverview() {
  const overview = document.getElementById("overviewContent");

  if (!overview) return;

  const recentNote = getRecentNote();
  const recentHabit = getRecentHabit();
  const soonestEvent = getSoonestEvent();

  overview.innerHTML = `
    📝 Latest Note: ${
      recentNote ? limitWords(recentNote.text, 5) : "None"
    }<br>

    ⏰ Latest Habit: ${
      recentHabit ? limitWords(recentHabit.name, 5) : "None"
    }<br>

    📅 Soonest Event: ${
      soonestEvent
        ? `${soonestEvent.time} ${firstWords(soonestEvent.name, 2)}`
        : "None"
    }
  `;
}

// =====================
// EXPORT BACKUP
// =====================

window.exportData = function() {
  const data = {
    notes: notes,
    habits: habits,
    events: events,
    exportedAt: new Date().toISOString()
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "dashboard-backup.json";
  link.click();

  URL.revokeObjectURL(url);
};

// =====================
// AUTO BACKUP
// =====================

function saveBackup() {
  const data = {
    notes: notes,
    habits: habits,
    events: events,
    notifiedToday: notifiedToday,
    savedAt: Date.now()
  };

  localStorage.setItem("AUTO_BACKUP", JSON.stringify(data));
}

function loadBackup() {
  const rawBackup = localStorage.getItem("AUTO_BACKUP");

  if (!rawBackup) return;

  try {
    const data = JSON.parse(rawBackup);

    notes = data.notes || [];
    habits = data.habits || [];
    events = data.events || [];
    notifiedToday = data.notifiedToday || [];

    set("notes", notes);
    set("habits", habits);
    set("events", events);
    set("notifiedToday", notifiedToday);
  } catch (error) {
    console.error("Backup restore failed:", error);
  }
}

window.addEventListener("beforeunload", saveBackup);

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    saveBackup();
  }
});