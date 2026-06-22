import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/** --- MATH ENGINE --- **/
const MathEngine = {
    generate() {
        const topics = ['calc', 'seq', 'log', 'prob', 'vec', 'trig'];
        const topic = topics[Math.floor(Math.random() * topics.length)];
        let q = { text: "", options: [], correct: 0, exp: "" };

        switch(topic) {
            case 'calc':
                const a = Math.floor(Math.random() * 3) + 2;
                q.text = `Find f'(x) if f(x) = ${a}x³ - 2x`;
                const ans = `${3*a}x² - 2`;
                q.options = this.shuffle([ans, `${a}x² - 2`, `${3*a}x²`, `${a}x - 2`]);
                q.correct = q.options.indexOf(ans);
                q.exp = "Using Power Rule: d/dx(axⁿ) = anxⁿ⁻¹.";
                break;
            case 'seq':
                const u1 = Math.floor(Math.random() * 5) + 1;
                q.text = `Arithmetic: u₁=${u1}, d=5. Find u₄.`;
                const val = u1 + (3 * 5);
                q.options = this.shuffle([val.toString(), (val+5).toString(), "15", "25"]);
                q.correct = q.options.indexOf(val.toString());
                q.exp = "uₙ = u₁ + (n-1)d.";
                break;
            case 'log':
                const p = Math.floor(Math.random() * 3) + 2;
                const res = Math.pow(3, p);
                q.text = `Solve: log₃(${res}) = x`;
                q.options = this.shuffle([p.toString(), (p+1).toString(), "3", "1"]);
                q.correct = q.options.indexOf(p.toString());
                q.exp = "Definition of Log: bˣ = y.";
                break;
            case 'prob':
                q.text = "P(A)=0.2, P(B)=0.6. Find P(A∪B) if mutually exclusive.";
                q.options = ["0.8", "0.12", "0.4", "1.0"];
                q.correct = 0;
                q.exp = "For M.E. events: P(A∪B) = P(A) + P(B).";
                break;
            case 'vec':
                q.text = "Magnitude of vector (3, 4)?";
                q.options = ["5", "7", "25", "√7"];
                q.correct = 0;
                q.exp = "|v| = √(x² + y²).";
                break;
            case 'trig':
                q.text = "Value of tan(π/4)?";
                q.options = ["1", "0", "√3", "√2/2"];
                q.correct = 0;
                q.exp = "At 45°, tan = 1.";
                break;
        }
        return q;
    },
    shuffle(arr) { return arr.sort(() => Math.random() - 0.5); }
};

/** --- DATA & STORAGE --- **/
const GameData = {
    wins: 0, totalCorrect: 0, selectedSkin: 'default', unlocked: ['default'], unlockedAchievements: [],
    load() { 
        const s = localStorage.getItem('mvz_v4_data'); 
        if(s) Object.assign(this, JSON.parse(s)); 
    },
    save() { localStorage.setItem('mvz_v4_data', JSON.stringify(this)); }
};

const ACHIEVEMENTS = [
    { id: 'first', name: 'First Clearance', desc: 'Exit the facility once.' },
    { id: 'perfect', name: 'Field Master', desc: 'Complete a run with 0 hits.' },
    { id: 'math', name: 'Math Genius', desc: 'Correctly solve 50 equations.' }
];

const SKINS = {
    default: { name: 'Recruit', color: 0x2563eb, req: 0 },
    stealth: { name: 'Shadow', color: 0x334155, req: 2 },
    elite: { name: 'Vanguard', color: 0x10b981, req: 5 },
    gold: { name: 'Champion', color: 0xffcc00, req: 10 }
};

/** --- 3D ENGINE --- **/
let scene, camera, renderer, playerGroup, ambientLight, dirLight;
let doors = [], zombies = [];
let keys = { w: false, s: false, a: false, d: false };
let gameState = { active: false, paused: false, lives: 3, doorIdx: 0, startTime: 0, hits: 0, correct: 0, door9Ans: null, qTimer: 20, timerInt: null };

function initThree() {
    const canvas = document.getElementById('game-canvas');
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);

    ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);
    dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
    dirLight.position.set(5, 10, 5);
    scene.add(dirLight);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 500), new THREE.MeshStandardMaterial({ color: 0xeeeeee }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = 200;
    scene.add(floor);

    const grid = new THREE.GridHelper(500, 50, 0xcccccc, 0xdddddd);
    grid.rotation.x = Math.PI/2;
    floor.add(grid);

    applyTheme();
    spawnPlayer();
    buildDoors();
    animate();
}

function applyTheme() {
    const isDark = document.body.classList.contains('dark-theme');
    scene.background = new THREE.Color(isDark ? 0x0f172a : 0xf8fafc);
    ambientLight.intensity = isDark ? 0.4 : 1.0;
    dirLight.intensity = isDark ? 0.3 : 0.6;
}

function spawnPlayer() {
    if(playerGroup) scene.remove(playerGroup);
    playerGroup = new THREE.Group();
    const color = SKINS[GameData.selectedSkin].color;
    const mat = new THREE.MeshStandardMaterial({ color });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.3), mat);
    torso.position.y = 1.2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25), mat);
    head.position.y = 1.8;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), mat);
    armL.position.set(-0.45, 1.2, 0);
    const armR = armL.clone();
    armR.position.x = 0.45;

    playerGroup.add(torso, head, armL, armR);
    scene.add(playerGroup);
}

function buildDoors() {
    doors.forEach(d => scene.remove(d.group));
    doors = [];
    for(let i=0; i<10; i++) {
        const group = new THREE.Group();
        const z = 40 + (i * 35);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(8, 9, 1), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        frame.position.set(0, 4.5, z);
        const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 9), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        p1.position.set(-3.5, 4.5, z);
        const p2 = p1.clone(); p2.position.x = 3.5;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(6.5, 8.5, 0.2), new THREE.MeshStandardMaterial({ color: i === 9 ? 0xef4444 : 0x3b82f6, transparent: true, opacity: 0.6 }));
        panel.position.set(0, 4.25, z);
        group.add(frame, p1, p2, panel);
        scene.add(group);
        doors.push({ group, panel, z, solved: false });
    }
}

function updateHUD() {
    const hearts = document.querySelectorAll('.heart');
    hearts.forEach((h, i) => h.style.opacity = i < gameState.lives ? "1" : "0.1");
    document.getElementById('door-indicator').innerText = `DOOR ${String(gameState.doorIdx + 1).padStart(2, '0')} / 10`;
    const elapsed = Math.floor((Date.now() - gameState.startTime) / 1000);
    document.getElementById('game-timer').innerText = `${Math.floor(elapsed/60)}:${(elapsed%60).toString().padStart(2, '0')}`;
}

function animate() {
    requestAnimationFrame(animate);
    
    // RENDER loop must always run, but LOGIC loop depends on active state
    if(!gameState.active || gameState.paused) {
        renderer.render(scene, camera);
        return;
    }

    // Movement
    let mx = 0, mz = 0;
    if(keys.w) mz = 1; if(keys.s) mz = -1; if(keys.a) mx = 1; if(keys.d) mx = -1;
    playerGroup.position.z += mz * 0.22;
    playerGroup.position.x = THREE.MathUtils.clamp(playerGroup.position.x + mx * 0.16, -8, 8);

    camera.position.set(playerGroup.position.x, 6, playerGroup.position.z - 10);
    camera.lookAt(playerGroup.position.x, 2, playerGroup.position.z + 20);

    // Collision
    const d = doors[gameState.doorIdx];
    if(d && !d.solved && playerGroup.position.z > d.z - 3) {
        playerGroup.position.z = d.z - 3;
        if(gameState.doorIdx === 9) { 
            gameState.paused = true; 
            document.getElementById('password-modal').classList.remove('hidden'); 
        } else openQuestion();
    }

    // Zombies Logic
    zombies.forEach((z, i) => {
        z.position.z -= 0.14;
        if(z.position.distanceTo(playerGroup.position) < 1.3) { handleHit(); scene.remove(z); zombies.splice(i, 1); }
        if(z.position.z < playerGroup.position.z - 25) { scene.remove(z); zombies.splice(i, 1); }
    });
    if(Math.random() < 0.02) spawnZombie();

    updateHUD();
    renderer.render(scene, camera);
}

function spawnZombie() {
    if(zombies.length > 8) return;
    const z = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    z.position.set((Math.random()-0.5)*16, 1, playerGroup.position.z + 45 + Math.random()*20);
    scene.add(z);
    zombies.push(z);
}

function handleHit() {
    gameState.hits++; gameState.lives--;
    document.getElementById('damage-vignette').classList.add('active');
    setTimeout(() => document.getElementById('damage-vignette').classList.remove('active'), 400);
    if(gameState.lives <= 0) endGame(false);
}

function openQuestion() {
    gameState.paused = true;
    const q = MathEngine.generate();
    document.getElementById('math-modal').classList.remove('hidden');
    document.getElementById('gate-label').innerText = `GATE ${gameState.doorIdx + 1}`;
    document.getElementById('question-text').innerText = q.text;
    document.getElementById('explanation-box').classList.add('hidden');
    const grid = document.getElementById('options-grid');
    grid.innerHTML = ""; grid.classList.remove('hidden');
    q.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn'; btn.innerText = opt;
        btn.onclick = () => {
            if(i === q.correct) {
                btn.classList.add('correct'); gameState.correct++; GameData.totalCorrect++;
                if(gameState.doorIdx === 8) gameState.door9Ans = opt;
                grid.classList.add('hidden');
                document.getElementById('explanation-text').innerText = q.exp;
                document.getElementById('explanation-box').classList.remove('hidden');
                clearInterval(gameState.timerInt);
            } else { 
                btn.classList.add('wrong'); 
                gameState.lives--; 
                updateHUD(); 
                if(gameState.lives <= 0) endGame(false); 
            }
        };
        grid.appendChild(btn);
    });
    
    gameState.qTimer = 20;
    const fill = document.getElementById('timer-fill');
    clearInterval(gameState.timerInt);
    gameState.timerInt = setInterval(() => {
        gameState.qTimer -= 0.1; fill.style.width = (gameState.qTimer/20*100) + "%";
        if(gameState.qTimer <= 0) { 
            clearInterval(gameState.timerInt); 
            gameState.lives--; updateHUD(); 
            if(gameState.lives <= 0) endGame(false); 
            else document.getElementById('next-door-btn').click(); 
        }
    }, 100);
}

function endGame(won) {
    gameState.active = false;
    gameState.paused = false;
    clearInterval(gameState.timerInt);
    document.getElementById('viewport').classList.add('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('math-modal').classList.add('hidden');
    document.getElementById('password-modal').classList.add('hidden');
    document.getElementById('pause-screen').classList.add('hidden');
    document.getElementById('end-screen').classList.remove('hidden');
    
    const elapsed = Math.floor((Date.now() - gameState.startTime) / 1000);
    document.getElementById('stat-time').innerText = `${Math.floor(elapsed/60)}:${(elapsed%60).toString().padStart(2, '0')}`;
    document.getElementById('stat-correct').innerText = gameState.correct;
    document.getElementById('stat-hits').innerText = gameState.hits;
    const acc = Math.round((gameState.correct / (gameState.correct + (gameState.correct === 0 ? 1 : 0) || 1)) * 100);
    document.getElementById('stat-acc').innerText = acc + "%";

    if(won) {
        GameData.wins++;
        if(!GameData.unlockedAchievements.includes('first')) GameData.unlockedAchievements.push('first');
        if(gameState.hits === 0 && !GameData.unlockedAchievements.includes('perfect')) GameData.unlockedAchievements.push('perfect');
        if(GameData.totalCorrect >= 50 && !GameData.unlockedAchievements.includes('math')) GameData.unlockedAchievements.push('math');
    }
    GameData.save();
}

/** --- BINDINGS --- **/
function togglePause() {
    if(!gameState.active) return;
    // Don't allow manual pause if a mandatory modal (math/password) is open
    const modalOpen = !document.getElementById('math-modal').classList.contains('hidden') || 
                      !document.getElementById('password-modal').classList.contains('hidden');
    if(modalOpen) return;

    gameState.paused = !gameState.paused;
    document.getElementById('pause-screen').classList.toggle('hidden', !gameState.paused);
}

document.getElementById('play-btn').onclick = () => {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('viewport').classList.remove('hidden');
    document.getElementById('hud').classList.remove('hidden');
    
    // Clear everything from old runs
    zombies.forEach(z => scene.remove(z));
    zombies = [];
    
    gameState = { active: true, paused: false, lives: 3, doorIdx: 0, startTime: Date.now(), hits: 0, correct: 0, door9Ans: null };
    playerGroup.position.set(0, 0, 0); 
    buildDoors(); 
    spawnPlayer();
};

document.getElementById('resume-btn').onclick = () => togglePause();
document.getElementById('quit-btn').onclick = () => {
    gameState.active = false;
    gameState.paused = false;
    document.getElementById('pause-screen').classList.add('hidden');
    document.getElementById('viewport').classList.add('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
    zombies.forEach(z => scene.remove(z));
    zombies = [];
};

document.getElementById('achieve-btn').onclick = () => {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('achieve-screen').classList.remove('hidden');
    const list = document.getElementById('achievements-list');
    list.innerHTML = ACHIEVEMENTS.map(a => `
        <div class="card" style="opacity: ${GameData.unlockedAchievements.includes(a.id) ? 1 : 0.3}">
            <b>${a.name}</b><small>${a.desc}</small>
        </div>
    `).join('');
};

document.getElementById('settings-btn').onclick = () => {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('settings-screen').classList.remove('hidden');
};

document.getElementById('bright-range').oninput = (e) => { if(ambientLight) ambientLight.intensity = e.target.value; };
document.getElementById('dark-mode-toggle').onchange = (e) => { document.body.classList.toggle('dark-theme', e.target.checked); applyTheme(); };

document.getElementById('next-door-btn').onclick = () => {
    document.getElementById('math-modal').classList.add('hidden');
    doors[gameState.doorIdx].solved = true;
    doors[gameState.doorIdx].panel.position.y += 15;
    gameState.doorIdx++; gameState.paused = false;
};

document.getElementById('pass-submit').onclick = () => {
    if(document.getElementById('pass-input').value == gameState.door9Ans) {
        document.getElementById('password-modal').classList.add('hidden');
        doors[9].panel.position.y += 15; setTimeout(() => endGame(true), 1500);
    } else {
        document.getElementById('pass-feedback').innerText = "DENIED";
    }
};

document.querySelectorAll('.btn-back').forEach(b => b.onclick = () => {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    document.getElementById('main-menu').classList.remove('hidden');
});

document.getElementById('custom-btn').onclick = () => {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('custom-screen').classList.remove('hidden');
    const list = document.getElementById('skin-list'); list.innerHTML = "";
    Object.keys(SKINS).forEach(id => {
        const s = SKINS[id]; const locked = GameData.wins < s.req;
        const card = document.createElement('div'); card.className = `card ${locked?'locked':''} ${GameData.selectedSkin===id?'selected':''}`;
        card.innerHTML = `<b>${s.name}</b><small>${locked?'Wins Req: '+s.req:'Available'}</small>`;
        if(!locked) card.onclick = () => { GameData.selectedSkin = id; GameData.save(); spawnPlayer(); document.querySelectorAll('.card').forEach(c=>c.classList.remove('selected')); card.classList.add('selected'); };
        list.appendChild(card);
    });
};

document.getElementById('retry-btn').onclick = () => { document.getElementById('end-screen').classList.add('hidden'); document.getElementById('play-btn').click(); };

window.onkeydown = (e) => { 
    if(e.key === "Escape") togglePause();
    if(keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true; 
};
window.onkeyup = (e) => { if(keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false; };

GameData.load();
initThree();