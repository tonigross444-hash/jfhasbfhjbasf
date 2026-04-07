document.addEventListener('DOMContentLoaded', () => {
    const navButtons = Array.from(document.querySelectorAll('.nav-item'));
    const panels = Array.from(document.querySelectorAll('.panel'));
    const fileInput = document.getElementById('fileInput');
    const uploadButton = document.getElementById('uploadButton');
    const fileListElement = document.getElementById('fileList');
    const todoInput = document.getElementById('todoInput');
    const addTodoBtn = document.getElementById('addTodoBtn');
    const todoListElement = document.getElementById('todoList');
    const monthYearElement = document.getElementById('monthYear');
    const calendarGrid = document.getElementById('calendarGrid');
    const prevMonthBtn = document.getElementById('prevMonth');
    const nextMonthBtn = document.getElementById('nextMonth');
    const clockElement = document.getElementById('clock');
    const dateElement = document.getElementById('date');
    const timerDisplay = document.getElementById('timerDisplay');
    const startTimerBtn = document.getElementById('startTimer');
    const pauseTimerBtn = document.getElementById('pauseTimer');
    const resetTimerBtn = document.getElementById('resetTimer');
    const focusTimerBtn = document.getElementById('focusTimer');
    const startGameBtn = document.getElementById('startGameBtn');
    const gameCanvas = document.getElementById('gameCanvas');
    const gameStatus = document.getElementById('gameStatus');
    const gameScore = document.getElementById('gameScore');
    const gameInfo = document.getElementById('gameInfo');
    const brandButton = document.getElementById('brandButton');

    const STORAGE_KEYS = {
        todos: 'learning-dashboard-todos',
        files: 'learning-dashboard-files',
        events: 'learning-dashboard-events',
    };

    let todos = JSON.parse(localStorage.getItem(STORAGE_KEYS.todos)) || [];
    let files = JSON.parse(localStorage.getItem(STORAGE_KEYS.files)) || [];
    let events = JSON.parse(localStorage.getItem(STORAGE_KEYS.events)) || {};
    let fileObjects = new Map();
    let currentDate = new Date();
    let timerSeconds = 0;
    let timerInterval = null;
    let gameAnimationId = null;

    const gameState = {
        running: false,
        score: 0,
        speed: 4,
        lastSpawn: 0,
        obstacles: [],
        player: { x: 80, y: 0, w: 42, h: 30, vy: 0, gravity: 0.9, jump: -16, ground: 0 },
        width: 0,
        height: 0,
    };

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function showTab(tabName) {
        panels.forEach(panel => panel.classList.toggle('active', panel.id === tabName));
        navButtons.forEach(button => button.classList.toggle('active', button.dataset.tab === tabName));
        if (tabName === 'game') {
            requestAnimationFrame(() => {
                resizeCanvas();
                if (gameCanvas) {
                    const ctx = gameCanvas.getContext('2d');
                    if (ctx) renderGame(ctx);
                }
            });
        }
    }

    function updateClock() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        if (clockElement) clockElement.textContent = `${hours}:${minutes}:${seconds}`;
        if (dateElement) dateElement.textContent = now.toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
    }

    function saveTodos() {
        localStorage.setItem(STORAGE_KEYS.todos, JSON.stringify(todos));
    }

    function renderTodos() {
        if (!todoListElement) return;
        todoListElement.innerHTML = todos.map(todo => {
            return `
                <li class="todo-item ${todo.completed ? 'completed' : ''}">
                    <label>
                        <input type="checkbox" data-id="${todo.id}" ${todo.completed ? 'checked' : ''}>
                        <span class="task-text">${escapeHtml(todo.text)}</span>
                    </label>
                    <button type="button" data-delete-id="${todo.id}">Löschen</button>
                </li>`;
        }).join('');
    }

    function addTodo(text) {
        if (!text) return;
        todos.unshift({ id: Date.now(), text: text.trim(), completed: false });
        saveTodos();
        renderTodos();
    }

    function toggleTodo(id) {
        const todo = todos.find(item => item.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            saveTodos();
            renderTodos();
        }
    }

    function deleteTodo(id) {
        todos = todos.filter(item => item.id !== id);
        saveTodos();
        renderTodos();
    }

    function saveFiles() {
        localStorage.setItem(STORAGE_KEYS.files, JSON.stringify(files));
    }

    function renderFiles() {
        if (!fileListElement) return;
        fileListElement.innerHTML = files.map(file => {
            return `
                <li class="file-item">
                    <span class="file-name">${escapeHtml(file.name)}</span>
                    <div class="file-actions">
                        <button type="button" class="secondary-button" data-open-id="${file.id}">Öffnen</button>
                        <button type="button" class="secondary-button" data-delete-id="${file.id}">Löschen</button>
                    </div>
                </li>`;
        }).join('');
    }

    function addFile(file) {
        if (!file) return;
        const entry = { id: Date.now(), name: file.name };
        files.unshift(entry);
        fileObjects.set(entry.id, file);
        saveFiles();
        renderFiles();
    }

    function deleteFile(id) {
        files = files.filter(item => item.id !== id);
        fileObjects.delete(id);
        saveFiles();
        renderFiles();
    }

    function openFile(id) {
        const file = fileObjects.get(id);
        const stored = files.find(item => item.id === id);
        if (file) {
            const url = URL.createObjectURL(file);
            window.open(url, '_blank');
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        } else if (stored) {
            alert(`Datei '${stored.name}' ist nur als Name gespeichert.`);
        }
    }

    function renderCalendar() {
        if (!monthYearElement || !calendarGrid) return;
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const blanks = (firstDay + 6) % 7;
        const days = new Date(year, month + 1, 0).getDate();
        const formatter = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });

        monthYearElement.textContent = formatter.format(currentDate);
        calendarGrid.innerHTML = '';

        for (let i = 0; i < blanks; i++) {
            const filler = document.createElement('div');
            filler.className = 'calendar-day';
            filler.style.visibility = 'hidden';
            calendarGrid.appendChild(filler);
        }

        for (let day = 1; day <= days; day++) {
            const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const tile = document.createElement('button');
            tile.type = 'button';
            tile.className = 'calendar-day';
            tile.innerHTML = `<span>${day}</span><p>${events[key] ? escapeHtml(events[key]) : ''}</p>`;
            if (events[key]) tile.classList.add('has-event');
            tile.addEventListener('click', () => {
                const note = prompt(`Termin für ${day}.${month + 1}.${year}:`, events[key] || '');
                if (note === null) return;
                if (note.trim() === '') {
                    delete events[key];
                } else {
                    events[key] = note.trim();
                }
                localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
                renderCalendar();
            });
            calendarGrid.appendChild(tile);
        }
    }

    function updateTimerDisplay() {
        if (!timerDisplay) return;
        const hours = Math.floor(timerSeconds / 3600);
        const minutes = Math.floor((timerSeconds % 3600) / 60);
        const seconds = timerSeconds % 60;
        timerDisplay.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    function startTimer() {
        if (timerInterval) return;
        timerInterval = setInterval(() => {
            timerSeconds += 1;
            updateTimerDisplay();
        }, 1000);
    }

    function pauseTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    function resetTimer() {
        pauseTimer();
        timerSeconds = 0;
        updateTimerDisplay();
    }

    function startFocusTimer() {
        timerSeconds = 25 * 60;
        updateTimerDisplay();
        if (!timerInterval) {
            timerInterval = setInterval(() => {
                if (timerSeconds > 0) {
                    timerSeconds -= 1;
                    updateTimerDisplay();
                } else {
                    pauseTimer();
                }
            }, 1000);
        }
    }

    function resizeCanvas() {
        if (!gameCanvas) return;
        const rect = gameCanvas.getBoundingClientRect();
        const width = rect.width || 900;
        const height = rect.height || 260;
        const dpr = window.devicePixelRatio || 1;
        gameState.width = Math.max(1, Math.floor(width));
        gameState.height = Math.max(1, Math.floor(height));
        gameCanvas.width = gameState.width * dpr;
        gameCanvas.height = gameState.height * dpr;
        gameCanvas.style.width = `${gameState.width}px`;
        gameCanvas.style.height = `${gameState.height}px`;
        const ctx = gameCanvas.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        gameState.player.ground = gameState.height - gameState.player.h - 16;
        if (!gameState.running) {
            gameState.player.y = gameState.player.ground;
        }
    }

    function resetGame() {
        stopGame();
        gameState.running = false;
        gameState.score = 0;
        gameState.speed = 4;
        gameState.lastSpawn = 0;
        gameState.obstacles = [];
        gameState.player.vy = 0;
        gameState.player.y = gameState.player.ground;
        if (gameScore) gameScore.textContent = '0';
        if (gameStatus) gameStatus.textContent = 'Drücke Start oder Space, um zu beginnen';
        if (gameInfo) gameInfo.textContent = 'Tippe auf Start oder drücke die Leertaste, um loszulegen.';
        if (gameCanvas) {
            const ctx = gameCanvas.getContext('2d');
            if (ctx) renderGame(ctx);
        }
    }

    function spawnObstacle() {
        const width = 24 + Math.random() * 22;
        const height = 40 + Math.random() * 18;
        gameState.obstacles.push({
            x: gameState.width + 20,
            w: width,
            h: height,
            y: gameState.player.ground + gameState.player.h - height,
        });
    }

    function drawCactus(ctx, obstacle) {
        const x = obstacle.x;
        const y = obstacle.y;
        const w = obstacle.w;
        const h = obstacle.h;
        ctx.fillStyle = '#3f8a4a';
        ctx.fillRect(x + w * 0.12, y + h * 0.35, w * 0.76, h * 0.65);
        ctx.fillRect(x, y + h * 0.45, w * 0.22, h * 0.35);
        ctx.fillRect(x + w * 0.78, y + h * 0.45, w * 0.22, h * 0.35);
        ctx.fillStyle = '#2d6f38';
        ctx.fillRect(x + w * 0.35, y + h * 0.15, w * 0.3, h * 0.2);
    }

    function renderGame(ctx) {
        ctx.clearRect(0, 0, gameState.width, gameState.height);
        const sky = ctx.createLinearGradient(0, 0, 0, gameState.height);
        sky.addColorStop(0, '#dfefff');
        sky.addColorStop(0.55, '#f5f9ff');
        sky.addColorStop(1, '#ffffff');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, gameState.width, gameState.height);

        ctx.fillStyle = '#dbe8f4';
        ctx.fillRect(0, gameState.player.ground + gameState.player.h + 4, gameState.width, 16);

        ctx.strokeStyle = 'rgba(75, 125, 187, 0.3)';
        ctx.lineWidth = 4;
        ctx.setLineDash([18, 14]);
        ctx.beginPath();
        ctx.moveTo(0, gameState.player.ground + gameState.player.h + 12);
        ctx.lineTo(gameState.width, gameState.player.ground + gameState.player.h + 12);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#4f83b3';
        ctx.fillRect(gameState.player.x, gameState.player.y, gameState.player.w, gameState.player.h);
        ctx.fillStyle = '#d8e4f2';
        ctx.fillRect(gameState.player.x + 8, gameState.player.y + 8, 14, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(gameState.player.x + 10, gameState.player.y + 10, 8, 8);
        ctx.fillStyle = '#1f2a41';
        ctx.fillRect(gameState.player.x - 10, gameState.player.ground + gameState.player.h - 8, 18, 10);
        ctx.fillRect(gameState.player.x + gameState.player.w - 8, gameState.player.ground + gameState.player.h - 8, 18, 10);

        gameState.obstacles.forEach(obstacle => drawCactus(ctx, obstacle));
    }

    function updateGame() {
        if (!gameState.running || !gameCanvas) return;
        const ctx = gameCanvas.getContext('2d');
        if (!ctx) return;

        const previousBottom = gameState.player.y + gameState.player.h;
        gameState.player.vy += gameState.player.gravity;
        gameState.player.y = Math.min(gameState.player.y + gameState.player.vy, gameState.player.ground);

        const now = performance.now();
        if (now - gameState.lastSpawn > 1200) {
            spawnObstacle();
            gameState.lastSpawn = now;
        }

        gameState.obstacles = gameState.obstacles.filter(obstacle => obstacle.x + obstacle.w > -40);
        gameState.obstacles.forEach(obstacle => { obstacle.x -= gameState.speed; });

        const playerRect = { x: gameState.player.x, y: gameState.player.y, w: gameState.player.w, h: gameState.player.h };
        const playerBottom = playerRect.y + playerRect.h;
        const landedOnObstacle = gameState.obstacles.some(obstacle => {
            const horizontalOverlap = playerRect.x + playerRect.w > obstacle.x + 4 && playerRect.x < obstacle.x + obstacle.w - 4;
            const landed = horizontalOverlap && previousBottom <= obstacle.y && playerBottom >= obstacle.y;
            if (landed) {
                gameState.player.y = obstacle.y - gameState.player.h;
                gameState.player.vy = 0;
                return true;
            }
            return false;
        });

        const crashed = gameState.obstacles.some(obstacle => {
            const horizontalOverlap = playerRect.x < obstacle.x + obstacle.w && playerRect.x + playerRect.w > obstacle.x;
            const verticalOverlap = playerRect.y < obstacle.y + obstacle.h && playerBottom > obstacle.y;
            if (!horizontalOverlap || !verticalOverlap) return false;
            const hitTop = playerBottom <= obstacle.y + 6;
            return !hitTop;
        });

        if (crashed) {
            stopGame();
            if (gameStatus) gameStatus.textContent = 'Game over! Drücke Start oder Space zum Neustart.';
            return;
        }

        gameState.score += 1;
        if (gameScore) gameScore.textContent = String(gameState.score);
        if (gameState.score % 300 === 0) {
            gameState.speed += 0.4;
        }

        renderGame(ctx);
        gameAnimationId = requestAnimationFrame(updateGame);
    }

    function jumpGame() {
        if (gameState.player.y >= gameState.player.ground) {
            gameState.player.vy = gameState.player.jump;
        }
    }

    function startGame() {
        if (!gameCanvas) return;
        if (gameState.width === 0 || gameState.height === 0) resizeCanvas();
        if (!gameState.running) {
            resetGame();
            gameState.running = true;
            gameState.lastSpawn = performance.now();
            if (gameStatus) gameStatus.textContent = 'Läuft... Spring mit Space';
            updateGame();
        }
    }

    function stopGame() {
        gameState.running = false;
        if (gameAnimationId) {
            cancelAnimationFrame(gameAnimationId);
            gameAnimationId = null;
        }
    }

    document.addEventListener('keydown', event => {
        if (event.code !== 'Space') return;
        if (document.activeElement === todoInput) return;
        event.preventDefault();
        if (document.querySelector('.nav-item.active')?.dataset.tab !== 'game') return;
        if (!gameState.running) startGame();
        jumpGame();
    });

    navButtons.forEach(button => {
        button.addEventListener('click', () => {
            showTab(button.dataset.tab);
            if (button.dataset.tab !== 'game') {
                stopGame();
            } else {
                requestAnimationFrame(() => {
                    resizeCanvas();
                    const ctx = gameCanvas.getContext('2d');
                    if (ctx) renderGame(ctx);
                });
            }
        });
    });

    if (brandButton) {
        brandButton.addEventListener('click', () => {
            stopGame();
            showTab('dashboard');
        });
    }

    if (uploadButton && fileInput) {
        uploadButton.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', event => {
            const file = event.target.files[0];
            if (file) addFile(file);
            fileInput.value = '';
        });
    }

    if (addTodoBtn && todoInput) {
        addTodoBtn.addEventListener('click', () => {
            const text = todoInput.value.trim();
            if (!text) return;
            addTodo(text);
            todoInput.value = '';
            todoInput.focus();
        });
        todoInput.addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                addTodoBtn.click();
            }
        });
    }

    if (todoListElement) {
        todoListElement.addEventListener('click', event => {
            const checkbox = event.target.closest('input[type="checkbox"]');
            const deleteButton = event.target.closest('button[data-delete-id]');
            if (checkbox) toggleTodo(Number(checkbox.dataset.id));
            if (deleteButton) deleteTodo(Number(deleteButton.dataset.deleteId));
        });
    }

    if (fileListElement) {
        fileListElement.addEventListener('click', event => {
            const deleteButton = event.target.closest('button[data-delete-id]');
            const openButton = event.target.closest('button[data-open-id]');
            if (deleteButton) deleteFile(Number(deleteButton.dataset.deleteId));
            if (openButton) openFile(Number(openButton.dataset.openId));
        });
    }

    if (prevMonthBtn) prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });
    if (nextMonthBtn) nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });
    if (startTimerBtn) startTimerBtn.addEventListener('click', startTimer);
    if (pauseTimerBtn) pauseTimerBtn.addEventListener('click', pauseTimer);
    if (resetTimerBtn) resetTimerBtn.addEventListener('click', resetTimer);
    if (focusTimerBtn) focusTimerBtn.addEventListener('click', startFocusTimer);
    if (startGameBtn) startGameBtn.addEventListener('click', startGame);

    updateClock();
    setInterval(updateClock, 1000);
    updateTimerDisplay();
    renderTodos();
    renderFiles();
    renderCalendar();
    resizeCanvas();
    resetGame();
    showTab('dashboard');
    window.addEventListener('resize', () => {
        resizeCanvas();
        if (document.querySelector('.nav-item.active')?.dataset.tab === 'game') {
            const ctx = gameCanvas.getContext('2d');
            if (ctx) renderGame(ctx);
        }
    });
});
