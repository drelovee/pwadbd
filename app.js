const statusEl = document.getElementById("status");
const listEl = document.getElementById("tasks");
const inputEl = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const reloadBtn = document.getElementById("reloadBtn");

function setStatus(message) {
  statusEl.textContent = message;
}

function checkConfig() {
  if (!window.supabase) {
    setStatus("Ошибка: библиотека Supabase не загрузилась. Возможно, CDN недоступен.");
    return false;
  }

  if (
    !SUPABASE_URL ||
    !SUPABASE_KEY ||
    SUPABASE_URL.includes("PASTE") ||
    SUPABASE_KEY.includes("PASTE")
  ) {
    setStatus("Ошибка: вставь SUPABASE_URL и SUPABASE_KEY в файл config.js");
    return false;
  }

  return true;
}

let db = null;

if (checkConfig()) {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  loadTasks();
}

async function loadTasks() {
  if (!db) return;

  setStatus("Загружаю задачи из Supabase...");

  const { data, error } = await db
    .from("tasks")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    setStatus("Ошибка загрузки: " + error.message);
    return;
  }

  renderTasks(data || []);
  setStatus("Загружено задач: " + (data ? data.length : 0));
}

function renderTasks(tasks) {
  listEl.innerHTML = "";

  if (tasks.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Пока задач нет. Добавь первую.";
    listEl.appendChild(li);
    return;
  }

  for (const task of tasks) {
    const li = document.createElement("li");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.done);
    checkbox.addEventListener("change", async () => {
      await toggleTask(task.id, checkbox.checked);
    });

    const title = document.createElement("span");
    title.textContent = task.title;
    if (task.done) title.classList.add("done");

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "danger";
    deleteBtn.textContent = "Удалить";
    deleteBtn.addEventListener("click", async () => {
      await deleteTask(task.id);
    });

    li.appendChild(checkbox);
    li.appendChild(title);
    li.appendChild(deleteBtn);
    listEl.appendChild(li);
  }
}

async function addTask() {
  if (!db) return;

  const title = inputEl.value.trim();

  if (!title) {
    setStatus("Введите текст задачи.");
    return;
  }

  addBtn.disabled = true;
  setStatus("Добавляю задачу...");

  const { error } = await db
    .from("tasks")
    .insert({ title });

  addBtn.disabled = false;

  if (error) {
    console.error(error);
    setStatus("Ошибка добавления: " + error.message);
    return;
  }

  inputEl.value = "";
  await loadTasks();
}

async function toggleTask(id, done) {
  if (!db) return;

  setStatus("Обновляю задачу...");

  const { error } = await db
    .from("tasks")
    .update({ done })
    .eq("id", id);

  if (error) {
    console.error(error);
    setStatus("Ошибка обновления: " + error.message);
    return;
  }

  await loadTasks();
}

async function deleteTask(id) {
  if (!db) return;

  setStatus("Удаляю задачу...");

  const { error } = await db
    .from("tasks")
    .delete()
    .eq("id", id);

  if (error) {
    console.error(error);
    setStatus("Ошибка удаления: " + error.message);
    return;
  }

  await loadTasks();
}

addBtn.addEventListener("click", addTask);
reloadBtn.addEventListener("click", loadTasks);

inputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    addTask();
  }
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(console.error);
}
