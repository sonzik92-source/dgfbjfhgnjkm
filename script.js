const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 500; canvas.height = 350;

let day = 1, inventory = { food: 0, water: 0, med: 0, boots: 0 }, pocket = []; 
let gameState = 'menu', historyLog = ["День 1: Хрущевка заперта."], journalRead = false;

let group = {
    "Коля": { active: true, hunger: 0, thirst: 0, sickDays: -1, imgId: "char-main" },
    "Леончик": { active: false, hunger: 0, thirst: 0, sickDays: -1, imgId: "char-leon" },
    "Адир": { active: false, hunger: 0, thirst: 0, sickDays: -1, imgId: "char-adir" }
};

const journalNotes = [
    "Коля пытался поймать Wi-Fi вилкой. Теперь она ловит только радио 'Дача'.",
    "Адир нашел старый носок и утверждает, что это артефакт древних.",
    "Леончик проспорил и теперь обращается к банке тушенки на 'Вы'.",
    "Видели крысу. Она посмотрела на нашу еду, вздохнула и ушла.",
    "Коля нашел зеркало. Говорит, что новый персонаж выглядит усталым.",
    "Адир нашел газету за 2010 год. Оказывается, люди переживали из-за пробок.",
    "Кто-то съел последний сухарь. Подозрение пало даже на дверь.",
    "Леончик утверждает, что слышит голос тушенки из банки.",
    "Адир нарисовал на стене окно. Стало светлее, но только морально.",
    "Сегодня день высокой моды: Леончик надел кастрюлю на голову.",
    "Коля изобрел вечный двигатель из кота, но кот отказался сотрудничать.",
    "В бункере так тихо, что слышно, как растут долги по ипотеке.",
    "Нашли старую жвачку. Теперь это наше семейное наследие.",
    "Адир уверен, что за нами следит плесень. У нее подозрительно умный вид.",
    "Коля пытается перевести 'Мурку' на язык морзе ложкой по кастрюле.",
    "Леончик нашел свои ключи. От квартиры, которой больше нет.",
    "Обсуждали план захвата мира. На чистых носках всё сорвалось.",
    "Слышали стук. Оказалось — это наше сердце от голода.",
    "Коля решил, что он — растение, и стоял в углу, пытаясь фотосинтезировать.",
    "Адир уверен, что снаружи всё еще 19-й век.",
    "Нашли флешку. Теперь используем её как амулет.",
    "Леончик считает, что мы в реалити-шоу. Машет в пустой угол.",
    "Обнаружили залежи пыли. Адир назвал это 'эко-ковром'.",
    "Вчера спорили, кто главнее. Победил тот, у кого была ложка.",
    "Коля нашел пульт от ТВ. Переключает воображаемые каналы."
];

const foodEvents = [
    { n: "Грузовик", m: "Фура перевернулась у люка!", r: {f:8, w:4, m:0} },
    { n: "Склад", m: "Нашли тайник с едой.", r: {f:7, w:1, m:0} },
    { n: "Труба", m: "Прорвало трубу с водой!", r: {f:0, w:8, m:0} },
    { n: "Заначка", m: "Нашли ящик тушняка в стене.", r: {f:6, w:2, m:0} },
    { n: "Аптека", m: "Нашли чемоданчик медика.", r: {f:0, w:0, m:5} },
    { n: "Посылка", m: "Дрон почты упал у нас.", r: {f:4, w:4, m:2} },
    { n: "Грибы", m: "В подвале выросли грибы!", r: {f:5, w:0, m:0} },
    { n: "Ящик", m: "С неба упал ящик на парашюте.", r: {f:3, w:3, m:3} },
    { n: "Колонка", m: "Накачали чистой воды.", r: {f:0, w:7, m:0} },
    { n: "Рюкзак", m: "Нашли рюкзак туриста.", r: {f:4, w:2, m:1} }
];

const player = { x: 250, y: 150, size: 18, speed: 3.5 };
const hatch = { x: 220, y: 10, w: 60, h: 60 };
let roomItems = [], keys = {};

// МОБИЛЬНОЕ УПРАВЛЕНИЕ
const joystickZone = document.getElementById('joystick-zone'), joystickStick = document.getElementById('joystick-stick');
let jActive = false;

function handleJoystick(e) {
    if(!jActive) return;
    const t = e.touches ? e.touches[0] : e;
    const r = joystickZone.getBoundingClientRect();
    const dx = t.clientX - (r.left + r.width/2), dy = t.clientY - (r.top + r.height/2);
    const dist = Math.min(30, Math.hypot(dx, dy)), angle = Math.atan2(dy, dx);
    joystickStick.style.left = (r.width/2 - 18 + Math.cos(angle) * dist) + 'px';
    joystickStick.style.top = (r.height/2 - 18 + Math.sin(angle) * dist) + 'px';
    keys['KeyW'] = dy < -10; keys['KeyS'] = dy > 10; keys['KeyA'] = dx < -10; keys['KeyD'] = dx > 10;
}

joystickZone.addEventListener('touchstart', (e) => { jActive = true; handleJoystick(e); });
joystickZone.addEventListener('touchmove', (e) => { e.preventDefault(); handleJoystick(e); });
joystickZone.addEventListener('touchend', () => { 
    jActive = false; joystickStick.style.left = '27px'; joystickStick.style.top = '27px';
    keys['KeyW'] = keys['KeyS'] = keys['KeyA'] = keys['KeyD'] = false;
});

function handleHatchAction() {
    const distToHatch = Math.hypot(player.x - (hatch.x + 30), player.y - (hatch.y + 30));
    if (distToHatch < 50) {
        if (pocket.length > 0) {
            pocket.forEach(t => inventory[t]++);
            pocket = [];
        } else {
            finishScavenge();
        }
    }
}

document.getElementById('mobile-action-btn').addEventListener('touchstart', (e) => { 
    e.preventDefault(); 
    keys['Space'] = true; 
    handleHatchAction(); 
});
document.getElementById('mobile-action-btn').addEventListener('touchend', () => { keys['Space'] = false; });
document.getElementById('btn-escape').addEventListener('touchstart', (e) => { 
    e.preventDefault(); 
    handleHatchAction(); 
});

function startGame() {
    gameState = 'scavenge';
    document.getElementById('ui-menu').classList.add('hidden');
    document.getElementById('ui-scavenge').classList.remove('hidden');
    spawnItems();
    let timeLeft = 60;
    const tId = setInterval(() => {
        timeLeft--;
        document.getElementById('timer').innerText = timeLeft;
        if(timeLeft <= 0) { clearInterval(tId); finishScavenge(); }
    }, 1000);
    requestAnimationFrame(gameLoop);
}

function spawnItems() {
    roomItems = [];
    for(let i=0; i<35; i++) {
        let r = Math.random(), type = r < 0.4 ? 'food' : r < 0.8 ? 'water' : 'med';
        roomItems.push({ x: 20+Math.random()*460, y: 70+Math.random()*260, type, collected: false });
    }
}

function gameLoop() {
    if(gameState !== 'scavenge') return;
    let nx = player.x, ny = player.y;
    if(keys['KeyW']) ny -= player.speed; if(keys['KeyS']) ny += player.speed;
    if(keys['KeyA']) nx -= player.speed; if(keys['KeyD']) nx += player.speed;
    if(nx > 0 && nx < 480 && ny > 0 && ny < 330) { player.x = nx; player.y = ny; }
    
    ctx.clearRect(0,0,500,350);
    ctx.fillStyle = '#1a252f'; ctx.fillRect(0,0,500,350);
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(hatch.x, hatch.y, hatch.w, hatch.h);

    roomItems.forEach(i => {
        if(!i.collected) {
            ctx.fillStyle = i.type==='food'?'#f1c40f':i.type==='water'?'#3498db':'#e74c3c';
            ctx.fillRect(i.x, i.y, 14, 14);
            if(Math.hypot(player.x-i.x, player.y-i.y) < 30 && keys['Space'] && pocket.length < 4) { 
                i.collected = true; pocket.push(i.type); keys['Space'] = false;
            }
        }
    });

    ctx.fillStyle = '#e67e22'; ctx.fillRect(player.x, player.y, player.size, player.size);
    document.getElementById('items-in-hand').innerText = pocket.length;
    requestAnimationFrame(gameLoop);
}

function finishScavenge() {
    if (Math.hypot(player.x - (hatch.x + 30), player.y - (hatch.y + 30)) > 65) {
        alert("Вы не успели до люка!");
        location.reload(); return;
    }
    pocket.forEach(t => inventory[t]++);
    gameState = 'bunker';
    document.getElementById('ui-scavenge').classList.add('hidden');
    document.getElementById('ui-bunker').classList.remove('hidden');
    updateBunkerUI();
}

function getStatusHTML(p) {
    if (!p.active) return "<p>ПОГИБ</p>";
    let html = "";
    if (p.sickDays >= 0) html += "<p>БОЛЕН</p>";
    if (p.hunger === 1) html += "<p>ГОЛОДЕН</p>";
    if (p.hunger >= 2) html += "<p style='color:black; background:red;'>ГОЛОДАНИЕ!</p>";
    if (p.thirst === 1) html += "<p>ЖАЖДА</p>";
    if (p.thirst >= 2) html += "<p style='color:black; background:red;'>ОБЕЗВОЖИВАНИЕ!</p>";
    return html || "<p style='color:green'>В ПОРЯДКЕ</p>";
}

function updateBunkerUI() {
    document.getElementById('inv-food').innerText = inventory.food;
    document.getElementById('inv-water').innerText = inventory.water;
    document.getElementById('inv-med').innerText = inventory.med;
    document.getElementById('inv-boots').innerText = inventory.boots;
    document.getElementById('day-num').innerText = day;
    document.getElementById('next-day-btn').innerText = "ЗАКОНЧИТЬ ДЕНЬ " + day;
    for(let n in group) {
        let p = group[n], img = document.getElementById(p.imgId);
        if (p.active) img.classList.remove('hidden'); else img.classList.add('hidden');
    }
}

function nextDay() {
    day++; journalRead = false;
    document.getElementById('next-day-btn').disabled = true;
    document.getElementById('next-day-btn').classList.add('locked');
    let report = [`--- День ${day} ---`];

    for(let n in group) {
        let p = group[n]; if(!p.active) continue;
        if (p.hunger >= 3 || p.thirst >= 3) { p.active = false; report.push(`${n} погиб от истощения.`); continue; }
        if (p.sickDays >= 0) {
            p.sickDays++;
            if (p.sickDays >= 5) { p.active = false; report.push(`${n} погиб от болезни.`); continue; }
        }
        p.hunger++; p.thirst++;
    }

    if (day === 5) triggerArrival("Леончик", "Дарова! Это Леончик.");
    else if (day === 7) triggerArrival("Адир", "Салам, я Адир.");
    else if (day >= 6) {
        if (Math.random() < 0.35) {
            let ev = foodEvents[Math.floor(Math.random() * foodEvents.length)];
            showEvent(ev.n, ev.m, [{text: "Взять", cb: () => { 
                inventory.food += ev.r.f; inventory.water += ev.r.w; inventory.med += ev.r.m; 
                hideEvent(); 
            }}]);
        } else report.push(journalNotes[Math.floor(Math.random() * journalNotes.length)]);
    }
    
    historyLog.push(...report);
    updateBunkerUI();
    if(!Object.values(group).some(p => p.active)) { alert("Все погибли."); location.reload(); }
}

function triggerArrival(n, m) {
    showEvent(n, m, [{text: "Впустить", cb: () => { group[n].active=true; inventory.food+=2; group[n].sickDays=0; hideEvent(); }}, {text: "Нет", cb: hideEvent}]);
}

function renderJournal() {
    let html = "";
    for(let n in group) {
        let p = group[n];
        html += `<div class="char-card"><b>${n}</b>${getStatusHTML(p)}`;
        if (p.active) {
            html += `<button onclick="useItem('food','${n}')" ontouchstart="useItem('food','${n}')">🥫</button>
                     <button onclick="useItem('water','${n}')" ontouchstart="useItem('water','${n}')">💧</button>
                     <button onclick="useItem('med','${n}')" ontouchstart="useItem('med','${n}')">💊</button>`;
        }
        html += `</div>`;
    }
    document.getElementById('journal-stats').innerHTML = html;
    document.getElementById('journal-log').innerHTML = historyLog.slice(-3).map(l => `<p>${l}</p>`).join("");
}

function useItem(t, n) {
    let p = group[n];
    if(inventory[t] > 0) {
        if(t==='food' && p.hunger > 0) { inventory.food--; p.hunger = 0; }
        else if(t==='water' && p.thirst > 0) { inventory.water--; p.thirst = 0; }
        else if(t==='med' && p.sickDays >= 0) { inventory.med--; p.sickDays = -1; }
        updateBunkerUI(); renderJournal();
    }
}

function showEvent(n, m, acts) {
    document.getElementById('event-name').innerText = n;
    document.getElementById('event-msg').innerText = m;
    const box = document.getElementById('event-actions'); box.innerHTML = '';
    acts.forEach(a => {
        let b = document.createElement('button'); b.innerText = a.text;
        b.onclick = a.cb; b.ontouchstart = a.cb; box.appendChild(b);
    });
    document.getElementById('event-window').classList.remove('hidden');
}

function hideEvent() { document.getElementById('event-window').classList.add('hidden'); updateBunkerUI(); }

function attach(id, fn) {
    const el = document.getElementById(id);
    el.addEventListener('click', (e) => { e.preventDefault(); fn(); });
    el.addEventListener('touchstart', (e) => { e.preventDefault(); fn(); });
}

window.onload = () => {
    attach('btn-open-journal', () => { journalRead = true; document.getElementById('next-day-btn').disabled = false; document.getElementById('next-day-btn').classList.remove('locked'); document.getElementById('journal-overlay').classList.toggle('hidden'); renderJournal(); });
    attach('btn-close-journal', () => { document.getElementById('journal-overlay').classList.add('hidden'); });
    attach('next-day-btn', () => { if(journalRead) nextDay(); });
};