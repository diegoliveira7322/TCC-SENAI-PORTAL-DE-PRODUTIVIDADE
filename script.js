/* =========================================================
   PORTAL DE PRODUTIVIDADE – TCC
   Parte 1: Tasks + Metas 30 dias
   Parte 2: Calendário Pessoal
   Parte 3: Rotinas Semanais (integrado)
   ========================================================= */

/* =========================================================
   UTILS
   ========================================================= */

const qs = (sel, ctx = document) => ctx.querySelector(sel);
const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* storage() REESTRUTURADO — seguro, consistente e automático */
const storage = (key, val = undefined) => {
    if (val === undefined) {
        const raw = localStorage.getItem(key);
        if (raw !== null) return JSON.parse(raw);

        const k = key.toLowerCase();
        if (k.includes('task') || k.includes('goal') || k.includes('cal')) return [];
        if (k.includes('routine') || k.includes('week')) return {};

        return [];
    }

    localStorage.setItem(key, JSON.stringify(val));
};

/* =========================================================
   KEYS + INICIALIZAÇÃO SEGURA
   ========================================================= */

const TASK_KEY = 'tcc_tasks';
const GOAL_KEY = 'tcc_goals';
const CAL_STORAGE_KEY = 'calTasks';
const WEEK_STORAGE_KEY = 'weeklyRoutines';

if (!localStorage.getItem(TASK_KEY)) storage(TASK_KEY, []);
if (!localStorage.getItem(GOAL_KEY)) storage(GOAL_KEY, []);
if (!localStorage.getItem(CAL_STORAGE_KEY)) storage(CAL_STORAGE_KEY, {});
if (!localStorage.getItem(WEEK_STORAGE_KEY)) storage(WEEK_STORAGE_KEY, {});


/* =========================================================
   TASK LIST – DASHBOARD
   ========================================================= */

const taskForm = qs('#taskForm');
const taskList = qs('#taskList');

function renderTasks() {
    const tasks = storage(TASK_KEY);
    taskList.innerHTML = tasks
        .map(
            (t, i) => `
        <li class="task-item" data-index="${i}">
            <div class="task-info">
                <h4>${t.title}</h4>
                <small>${t.topic} • ${t.theme}</small>
            </div>
            <div class="task-actions">
                <button class="btn-edit">Editar</button>
                <button class="btn-delete">Deletar</button>
            </div>
        </li>`
        )
        .join('');
}

taskForm.addEventListener('submit', e => {
    e.preventDefault();
    const tasks = storage(TASK_KEY);

    tasks.push({
        title: qs('#taskTitle').value.trim(),
        topic: qs('#taskTopic').value.trim(),
        theme: qs('#taskTheme').value.trim()
    });

    storage(TASK_KEY, tasks);
    taskForm.reset();
    renderTasks();
});

taskList.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const index = +btn.closest('.task-item').dataset.index;

    let tasks = storage(TASK_KEY);

    if (btn.classList.contains('btn-delete')) {
        tasks.splice(index, 1);
        storage(TASK_KEY, tasks);
        renderTasks();
    }

    if (btn.classList.contains('btn-edit')) {
        const t = tasks[index];

        const nt = prompt('Novo título:', t.title);
        const np = prompt('Novo tópico:', t.topic);
        const nth = prompt('Novo tema:', t.theme);

        if (nt !== null && np !== null && nth !== null) {
            tasks[index] = {
                title: nt.trim(),
                topic: np.trim(),
                theme: nth.trim()
            };
            storage(TASK_KEY, tasks);
            renderTasks();
        }
    }
});


/* =========================================================
   METAS 30 DIAS
   ========================================================= */

const goalsContainer = qs('#goalsContainer');
const addGoalBtn = qs('#addGoalBtn');

const TODAY = new Date();
const YEAR = TODAY.getFullYear();
const MONTH = TODAY.getMonth();
const DAYS = new Date(YEAR, MONTH + 1, 0).getDate();

function buildMiniCalendar(doneDays = []) {
    let html = '';
    const firstDay = new Date(YEAR, MONTH, 1).getDay();
    const headers = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

    headers.forEach(h => (html += `<div class="d header">${h}</div>`));

    for (let i = 0; i < firstDay; i++) html += '<div class="d"></div>';

    for (let d = 1; d <= DAYS; d++) {
        html += `<div class="d ${doneDays.includes(d) ? 'done' : ''}" data-day="${d}">${d}</div>`;
    }

    return html;
}

function calcProgress(done) {
    return Math.round((done.length / DAYS) * 100);
}

function saveGoals(g) {
    storage(GOAL_KEY, g);
}

function renderGoals() {
    const goals = storage(GOAL_KEY);

    goalsContainer.innerHTML = goals
        .map((g, idx) => {
            const progress = calcProgress(g.done);
            return `
        <div class="goal-card-mini" data-goal="${idx}">
            <div class="goal-header">
                <input type="text" class="goal-title-input" value="${g.title}" maxlength="20">
                <span class="goal-actions">🗑️</span>
            </div>
            <div class="mini-calendar">${buildMiniCalendar(g.done)}</div>
            <div class="mini-progress">
                <span style="width:${progress}%"></span>
            </div>
            <small>${progress}% concluído</small>
        </div>`;
        })
        .join('');

    attachGoalEvents();
}

function attachGoalEvents() {
    qsa('.goal-card-mini').forEach(card => {
        const idx = +card.dataset.goal;
        const input = qs('.goal-title-input', card);

        input.addEventListener('change', () => {
            const goals = storage(GOAL_KEY);
            goals[idx].title = input.value.trim() || 'Meta';
            saveGoals(goals);
        });

        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') input.blur();
        });

        qsa('.d:not(.header)', card).forEach(dayEl => {
            dayEl.addEventListener('click', () => {
                const d = +dayEl.dataset.day;
                const goals = storage(GOAL_KEY);
                const done = goals[idx].done;

                if (done.includes(d)) {
                    goals[idx].done = done.filter(x => x !== d);
                } else {
                    goals[idx].done = [...done, d].sort((a, b) => a - b);
                }

                saveGoals(goals);
                renderGoals();
            });
        });

        qs('.goal-actions', card).addEventListener('click', () => {
            if (confirm('Excluir esta meta permanentemente?')) {
                const goals = storage(GOAL_KEY);
                goals.splice(idx, 1);
                saveGoals(goals);
                renderGoals();
            }
        });
    });
}

addGoalBtn.addEventListener('click', () => {
    const goals = storage(GOAL_KEY);
    goals.push({ title: `Meta ${goals.length + 1}`, done: [] });
    saveGoals(goals);
    renderGoals();
});


/* =========================================================
   TROCA DE TELAS / MENU
   ========================================================= */

const menuItems = qsa('.menu-list li[data-page]');
const dashboardArea = qs('#dashboardArea');
const calendarArea = qs('#calendarArea');
const weeklyArea = qs('#weeklyArea');
const pageTitle = qs('#pageTitle');

function switchPage(page) {
    menuItems.forEach(li => li.classList.remove('active'));
    qs(`[data-page="${page}"]`).classList.add('active');

    if (page === 'dashboard') {
        dashboardArea.classList.add('active');
        calendarArea.classList.remove('active');
        weeklyArea.classList.remove('active');
        pageTitle.textContent = 'Portal de Produtividade';

    } else if (page === 'calendar') {
        dashboardArea.classList.remove('active');
        calendarArea.classList.add('active');
        weeklyArea.classList.remove('active');
        pageTitle.textContent = 'Calendário Pessoal';
        buildCalendar(currentDate);

    } else if (page === 'weekly') {
        dashboardArea.classList.remove('active');
        calendarArea.classList.remove('active');
        weeklyArea.classList.add('active');
        pageTitle.textContent = 'Rotinas Semanais';
        renderRotinas();
    }
}

/* CORRIGIDO – faltava um PARÊNTESE */
menuItems.forEach(li => {
    li.addEventListener('click', () => switchPage(li.dataset.page));
});


/* =========================================================
   CALENDÁRIO PESSOAL
   ========================================================= */

const calendarGrid = qs('#calendarGrid');
const monthYearEl = qs('#monthYear');
const prevBtn = qs('#prevMonth');
const nextBtn = qs('#nextMonth');
const modal = qs('#taskModal');
const taskFormCal = qs('#taskFormCal');
const taskTitleCal = qs('#taskTitleCal');
const taskDescCal = qs('#taskDescCal');
const cancelModal = qs('#cancelModal');
const dayTaskList = qs('#dayTaskList');

let currentDate = new Date();
let activeDay = null;

function buildCalendar(date) {
    const y = date.getFullYear();
    const m = date.getMonth();

    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const monthName = date.toLocaleString('pt-BR', { month: 'long' });

    monthYearEl.textContent = `${monthName} / ${y}`;

    let html = '';
    const headers = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

    headers.forEach(h => (html += `<div class="d header">${h}</div>`));

    for (let i = 0; i < first; i++) html += '<div class="d"></div>';

    for (let d = 1; d <= days; d++) {
        const hasTask = hasTasks(y, m, d);
        html += `<div class="d ${hasTask ? 'has-task' : ''}" data-day="${d}">${d}</div>`;
    }

    calendarGrid.innerHTML = html;
}

function hasTasks(y, m, d) {
    const data = storage(CAL_STORAGE_KEY);
    return data[y] && data[y][m] && data[y][m][d] && data[y][m][d].length;
}

function loadDayTasks(y, m, d) {
    const data = storage(CAL_STORAGE_KEY);
    const tasks = data[y]?.[m]?.[d] || [];

    dayTaskList.innerHTML = tasks
        .map(
            (t, i) => `
        <li class="day-task-item" data-index="${i}">
            <div>
                <h5>${t.title}</h5>
                ${t.desc ? `<p>${t.desc}</p>` : ''}
            </div>
            <div class="day-task-actions">
                <button class="btn-edit-cal">Editar</button>
                <button class="btn-delete-cal">Excluir</button>
            </div>
        </li>`
        )
        .join('');
}

function saveDayTask(y, m, d, title, desc) {
    const data = storage(CAL_STORAGE_KEY);

    if (!data[y]) data[y] = {};
    if (!data[y][m]) data[y][m] = {};
    if (!data[y][m][d]) data[y][m][d] = [];

    data[y][m][d].push({ title, desc });

    storage(CAL_STORAGE_KEY, data);
}

function updateDayTask(y, m, d, index, title, desc) {
    const data = storage(CAL_STORAGE_KEY);
    data[y][m][d][index] = { title, desc };
    storage(CAL_STORAGE_KEY, data);
}

function deleteDayTask(y, m, d, index) {
    const data = storage(CAL_STORAGE_KEY);
    data[y][m][d].splice(index, 1);

    if (data[y][m][d].length === 0) delete data[y][m][d];
    storage(CAL_STORAGE_KEY, data);
}

function openModal(y, m, d) {
    activeDay = { y, m, d };
    qs('#modalTitle').textContent = `Tarefas de ${d}/${m + 1}/${y}`;
    loadDayTasks(y, m, d);
    modal.classList.remove('hidden');
}

function closeModal() {
    modal.classList.add('hidden');
    taskFormCal.reset();
}

calendarGrid.addEventListener('click', e => {
    const dayEl = e.target.closest('.d:not(.header)');
    if (!dayEl) return;

    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const d = +dayEl.dataset.day;

    openModal(y, m, d);
});

prevBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    buildCalendar(currentDate);
});

nextBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    buildCalendar(currentDate);
});

cancelModal.addEventListener('click', closeModal);
window.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
});

taskFormCal.addEventListener('submit', e => {
    e.preventDefault();

    const { y, m, d } = activeDay;
    const title = taskTitleCal.value.trim();
    const desc = taskDescCal.value.trim();

    if (!title) return;

    saveDayTask(y, m, d, title, desc);
    loadDayTasks(y, m, d);
    buildCalendar(currentDate);

    taskFormCal.reset();
});

dayTaskList.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const card = btn.closest('.day-task-item');
    const index = +card.dataset.index;
    const { y, m, d } = activeDay;

    if (btn.classList.contains('btn-delete-cal')) {
        deleteDayTask(y, m, d, index);
        loadDayTasks(y, m, d);
        buildCalendar(currentDate);
    }

    if (btn.classList.contains('btn-edit-cal')) {
        const t = storage(CAL_STORAGE_KEY)[y][m][d][index];
        const newTitle = prompt('Novo título:', t.title);
        const newDesc = prompt('Nova descrição:', t.desc);

        if (newTitle !== null) {
            updateDayTask(y, m, d, index, newTitle.trim(), newDesc?.trim() || '');
            loadDayTasks(y, m, d);
        }
    }
});


/* =========================================================
   ROTINAS SEMANAIS
   ========================================================= */

const weeklyGrid = qs('#weeklyGrid');

const weekDays = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const weekLabels = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function renderRotinas() {
    const data = storage(WEEK_STORAGE_KEY);

    weeklyGrid.innerHTML = weekDays
        .map((day, i) => {
            const routines = data[day] || [];

            return `
            <div class="day-column" data-day="${day}">
                <div class="day-title">${weekLabels[i]}</div>

                <div class="routine-input-group">
                    <input type="text" placeholder="Nova rotina" />
                    <button>+</button>
                </div>

                <ul class="routine-list">
                    ${routines
                        .map(
                            (r, idx) => `
                        <li class="routine-item" data-index="${idx}">
                            <span>${r}</span>
                            <div class="routine-actions">
                                <button class="btn-edit-routine">✏️</button>
                                <button class="btn-delete-routine">🗑️</button>
                            </div>
                        </li>`
                        )
                        .join('')}
                </ul>
            </div>`;
        })
        .join('');

    attachRoutineEvents();
}

function attachRoutineEvents() {
    qsa('.day-column').forEach(col => {
        const day = col.dataset.day;
        const input = qs('input', col);
        const btn = qs('button', col);

        btn.addEventListener('click', () => {
            const text = input.value.trim();
            if (!text) return;

            const data = storage(WEEK_STORAGE_KEY);
            if (!data[day]) data[day] = [];

            data[day].push(text);
            storage(WEEK_STORAGE_KEY, data);

            input.value = '';
            renderRotinas();
        });

        qsa('.btn-edit-routine', col).forEach((btt, i) => {
            btt.addEventListener('click', () => {
                const data = storage(WEEK_STORAGE_KEY);
                const novo = prompt('Editar rotina:', data[day][i]);

                if (novo !== null) {
                    data[day][i] = novo.trim();
                    storage(WEEK_STORAGE_KEY, data);
                    renderRotinas();
                }
            });
        });

        qsa('.btn-delete-routine', col).forEach((btt, i) => {
            btt.addEventListener('click', () => {
                if (confirm('Excluir esta rotina?')) {
                    const data = storage(WEEK_STORAGE_KEY);
                    data[day].splice(i, 1);
                    storage(WEEK_STORAGE_KEY, data);
                    renderRotinas();
                }
            });
        });
    });
}


/* =========================================================
   INIT
   ========================================================= */

renderTasks();
renderGoals();
switchPage('dashboard');
