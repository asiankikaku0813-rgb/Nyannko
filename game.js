// ===== にゃんこ大戦争 =====

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// ----- Game State -----
let gameRunning = false;
let money = 0;
let moneyRate = 50; // per second base
let workerLevel = 1;
let workerMaxLevel = 8;
let frame = 0;
let catBaseHP = 1000;
let catBaseMaxHP = 1000;
let enemyBaseHP = 2000;
let enemyBaseMaxHP = 2000;
let units = [];       // player cats
let enemies = [];     // enemy units
let projectiles = [];
let effects = [];
let enemySpawnTimer = 0;
let currentStage = 0;
let bossSpawned = false;

// Canvas dimensions
const CANVAS_W = 900;
const CANVAS_H = 430;
const GROUND_Y = 340;

// Base positions
const CAT_BASE_X = 60;
const ENEMY_BASE_X = 840;

// ----- Cat Unit Definitions -----
const CAT_UNITS = [
    {
        name: 'ネコ',
        icon: '🐱',
        cost: 50,
        cooldown: 60, // frames
        hp: 100,
        atk: 20,
        speed: 1.5,
        range: 30,
        attackSpeed: 30, // frames between attacks
        color: '#f5f5dc',
        size: 22,
        description: '基本のネコ。安くて量産向き'
    },
    {
        name: 'タンクネコ',
        icon: '😺',
        cost: 100,
        cooldown: 90,
        hp: 300,
        atk: 15,
        speed: 0.8,
        range: 25,
        attackSpeed: 40,
        color: '#8B4513',
        size: 28,
        description: 'HPが高い壁役'
    },
    {
        name: '勇者ネコ',
        icon: '😼',
        cost: 150,
        cooldown: 80,
        hp: 150,
        atk: 50,
        speed: 1.2,
        range: 35,
        attackSpeed: 35,
        color: '#DAA520',
        size: 24,
        description: '攻撃力が高い戦士'
    },
    {
        name: 'キモネコ',
        icon: '🙀',
        cost: 200,
        cooldown: 120,
        hp: 80,
        atk: 60,
        speed: 0.6,
        range: 200,
        attackSpeed: 60,
        color: '#9370DB',
        size: 20,
        description: '遠距離攻撃ネコ'
    },
    {
        name: 'ウシネコ',
        icon: '😸',
        cost: 250,
        cooldown: 70,
        hp: 120,
        atk: 40,
        speed: 3.0,
        range: 30,
        attackSpeed: 25,
        color: '#FF6347',
        size: 22,
        description: '足が速い突撃ネコ'
    },
    {
        name: 'ネコドラゴン',
        icon: '😻',
        cost: 500,
        cooldown: 180,
        hp: 200,
        atk: 100,
        speed: 0.5,
        range: 250,
        attackSpeed: 80,
        color: '#FF4500',
        size: 30,
        description: '超遠距離の強力ネコ'
    },
    {
        name: 'ネコ巨人',
        icon: '😾',
        cost: 750,
        cooldown: 240,
        hp: 600,
        atk: 120,
        speed: 0.4,
        range: 30,
        attackSpeed: 50,
        color: '#2F4F4F',
        size: 36,
        description: 'HP・攻撃力ともに高い'
    },
    {
        name: 'ネコムート',
        icon: '👑',
        cost: 1500,
        cooldown: 600,
        hp: 500,
        atk: 300,
        speed: 0.7,
        range: 40,
        attackSpeed: 60,
        color: '#FFD700',
        size: 38,
        description: '最強の切り札ユニット'
    }
];

// ----- Enemy Definitions -----
const ENEMY_TYPES = [
    {
        name: 'わんこ',
        hp: 80,
        atk: 15,
        speed: 1.0,
        range: 25,
        attackSpeed: 30,
        color: '#A0522D',
        size: 20,
        money: 20,
        icon: '🐶'
    },
    {
        name: 'タンクわんこ',
        hp: 200,
        atk: 20,
        speed: 0.5,
        range: 25,
        attackSpeed: 40,
        color: '#696969',
        size: 28,
        money: 40,
        icon: '🐕'
    },
    {
        name: 'カバちゃん',
        hp: 400,
        atk: 40,
        speed: 0.4,
        range: 30,
        attackSpeed: 50,
        color: '#FF69B4',
        size: 32,
        money: 60,
        icon: '🦛'
    },
    {
        name: 'カンガルー',
        hp: 150,
        atk: 60,
        speed: 2.0,
        range: 30,
        attackSpeed: 25,
        color: '#CD853F',
        size: 24,
        money: 50,
        icon: '🦘'
    },
    {
        name: 'ゴリラ',
        hp: 600,
        atk: 80,
        speed: 0.3,
        range: 35,
        attackSpeed: 60,
        color: '#4B0082',
        size: 36,
        money: 100,
        icon: '🦍'
    }
];

// Boss
const BOSS_TYPE = {
    name: 'ブンブン先生',
    hp: 5000,
    atk: 200,
    speed: 0.3,
    range: 50,
    attackSpeed: 70,
    color: '#8B0000',
    size: 50,
    money: 500,
    icon: '👹',
    isBoss: true
};

// ----- Stage Definition -----
const STAGES = [
    {
        name: '日本編 第1章',
        enemyBaseHP: 2000,
        waves: [
            { time: 120, type: 0, count: 3 },
            { time: 300, type: 0, count: 5 },
            { time: 500, type: 1, count: 2 },
            { time: 700, type: 0, count: 5 },
            { time: 700, type: 2, count: 1 },
            { time: 1000, type: 3, count: 2 },
            { time: 1200, type: 0, count: 8 },
            { time: 1200, type: 1, count: 3 },
            { time: 1500, type: 2, count: 2 },
            { time: 1500, type: 4, count: 1 },
        ],
        bossTime: 2000,
        bossHP: 5000
    }
];

// Cooldown tracking
let unitCooldowns = CAT_UNITS.map(() => 0);

// ----- Init -----
function resizeCanvas() {
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
}

function initGame() {
    money = 200;
    moneyRate = 50;
    workerLevel = 1;
    frame = 0;
    units = [];
    enemies = [];
    projectiles = [];
    effects = [];
    enemySpawnTimer = 0;
    bossSpawned = false;
    unitCooldowns = CAT_UNITS.map(() => 0);

    const stage = STAGES[currentStage];
    catBaseHP = catBaseMaxHP = 1000;
    enemyBaseHP = stage.enemyBaseHP;
    enemyBaseMaxHP = stage.enemyBaseHP;

    resizeCanvas();
    createUnitButtons();
    updateHUD();
}

// ----- UI -----
function createUnitButtons() {
    const container = document.getElementById('unit-buttons');
    container.innerHTML = '';
    CAT_UNITS.forEach((cat, i) => {
        const btn = document.createElement('div');
        btn.className = 'unit-btn';
        btn.id = `unit-btn-${i}`;
        btn.onclick = () => spawnCat(i);
        btn.title = cat.description;
        btn.innerHTML = `
            <span class="unit-icon">${cat.icon}</span>
            <span class="unit-name">${cat.name}</span>
            <span class="unit-cost">💰${cat.cost}</span>
        `;
        container.appendChild(btn);
    });
}

function updateHUD() {
    document.getElementById('money-display').textContent = `💰 ${Math.floor(money)}`;
    document.getElementById('money-value').textContent = Math.floor(money);

    const catPct = Math.max(0, catBaseHP / catBaseMaxHP * 100);
    const enemyPct = Math.max(0, enemyBaseHP / enemyBaseMaxHP * 100);

    document.getElementById('cat-base-hp-fill').style.width = catPct + '%';
    document.getElementById('cat-base-hp-text').textContent = `ネコ城: ${Math.ceil(catPct)}%`;
    document.getElementById('enemy-base-hp-fill').style.width = enemyPct + '%';
    document.getElementById('enemy-base-hp-text').textContent = `敵城: ${Math.ceil(enemyPct)}%`;

    document.getElementById('worker-level').textContent = workerLevel;
    document.getElementById('worker-cost').textContent = getWorkerCost();

    const workerBtn = document.getElementById('worker-btn');
    workerBtn.disabled = workerLevel >= workerMaxLevel || money < getWorkerCost();

    // Update unit button states
    CAT_UNITS.forEach((cat, i) => {
        const btn = document.getElementById(`unit-btn-${i}`);
        if (!btn) return;
        const onCooldown = unitCooldowns[i] > 0;
        const cantAfford = money < cat.cost;
        btn.classList.toggle('cooldown', onCooldown || cantAfford);
        if (onCooldown) {
            const progress = unitCooldowns[i] / cat.cooldown * 100;
            btn.style.setProperty('--cooldown-progress', progress + '%');
        } else {
            btn.style.setProperty('--cooldown-progress', '0%');
        }
    });
}

function getWorkerCost() {
    return 100 + (workerLevel - 1) * 100;
}

function upgradeWorker() {
    const cost = getWorkerCost();
    if (money >= cost && workerLevel < workerMaxLevel) {
        money -= cost;
        workerLevel++;
        moneyRate = 50 + (workerLevel - 1) * 30;
    }
}

// ----- Spawning -----
function spawnCat(index) {
    const cat = CAT_UNITS[index];
    if (money < cat.cost || unitCooldowns[index] > 0) return;

    money -= cat.cost;
    unitCooldowns[index] = cat.cooldown;

    const unit = {
        x: CAT_BASE_X + 50,
        y: GROUND_Y + (Math.random() * 10 - 5),
        hp: cat.hp,
        maxHP: cat.hp,
        atk: cat.atk,
        speed: cat.speed,
        range: cat.range,
        attackSpeed: cat.attackSpeed,
        attackTimer: 0,
        color: cat.color,
        size: cat.size,
        name: cat.name,
        icon: cat.icon,
        isPlayer: true,
        animFrame: 0,
        knockback: 0,
        alive: true
    };
    units.push(unit);

    // Spawn effect
    effects.push({
        x: unit.x,
        y: unit.y - 30,
        text: cat.icon,
        life: 30,
        type: 'spawn'
    });
}

function spawnEnemy(typeIndex) {
    const type = ENEMY_TYPES[typeIndex];
    const enemy = {
        x: ENEMY_BASE_X - 50,
        y: GROUND_Y + (Math.random() * 10 - 5),
        hp: type.hp,
        maxHP: type.hp,
        atk: type.atk,
        speed: type.speed,
        range: type.range,
        attackSpeed: type.attackSpeed,
        attackTimer: 0,
        color: type.color,
        size: type.size,
        name: type.name,
        icon: type.icon,
        money: type.money,
        isPlayer: false,
        animFrame: 0,
        knockback: 0,
        alive: true,
        isBoss: false
    };
    enemies.push(enemy);
}

function spawnBoss() {
    const b = BOSS_TYPE;
    const stage = STAGES[currentStage];
    const enemy = {
        x: ENEMY_BASE_X - 50,
        y: GROUND_Y,
        hp: stage.bossHP,
        maxHP: stage.bossHP,
        atk: b.atk,
        speed: b.speed,
        range: b.range,
        attackSpeed: b.attackSpeed,
        attackTimer: 0,
        color: b.color,
        size: b.size,
        name: b.name,
        icon: b.icon,
        money: b.money,
        isPlayer: false,
        animFrame: 0,
        knockback: 0,
        alive: true,
        isBoss: true
    };
    enemies.push(enemy);
    bossSpawned = true;

    effects.push({
        x: CANVAS_W / 2,
        y: CANVAS_H / 2 - 60,
        text: '⚠ ボス出現！ ⚠',
        life: 120,
        type: 'boss_warning'
    });
}

// ----- Game Logic -----
function findTarget(unit, targetList) {
    let closest = null;
    let closestDist = Infinity;
    for (const target of targetList) {
        if (!target.alive) continue;
        const dist = Math.abs(unit.x - target.x);
        if (dist < closestDist) {
            closestDist = dist;
            closest = target;
        }
    }
    return { target: closest, dist: closestDist };
}

function updateUnit(unit) {
    if (!unit.alive) return;

    unit.animFrame++;

    // Knockback
    if (unit.knockback > 0) {
        const dir = unit.isPlayer ? -1 : 1;
        unit.x += dir * 3;
        unit.knockback--;
        return;
    }

    const targetList = unit.isPlayer ? enemies : units;

    // Check distance to enemy base (for player) or cat base (for enemy)
    const baseX = unit.isPlayer ? ENEMY_BASE_X : CAT_BASE_X;
    const baseDist = Math.abs(unit.x - baseX);

    const { target, dist } = findTarget(unit, targetList);

    let inRange = false;
    if (target && dist <= unit.range) {
        inRange = true;
    } else if (baseDist <= unit.range + 20) {
        inRange = true;
    }

    if (inRange) {
        // Attack
        unit.attackTimer++;
        if (unit.attackTimer >= unit.attackSpeed) {
            unit.attackTimer = 0;

            if (target && dist <= unit.range) {
                // Attack unit
                target.hp -= unit.atk;
                // Hit effect
                effects.push({
                    x: target.x,
                    y: target.y - target.size,
                    text: `-${unit.atk}`,
                    life: 25,
                    type: 'damage'
                });

                if (target.hp <= 0) {
                    target.alive = false;
                    if (!target.isPlayer && target.money) {
                        money += target.money;
                        effects.push({
                            x: target.x,
                            y: target.y - target.size - 15,
                            text: `+${target.money}💰`,
                            life: 40,
                            type: 'money'
                        });
                    }
                    // Death effect
                    effects.push({
                        x: target.x,
                        y: target.y,
                        life: 20,
                        type: 'death',
                        size: target.size
                    });
                } else if (unit.atk > 30) {
                    target.knockback = 5;
                }
            } else if (baseDist <= unit.range + 20) {
                // Attack base
                if (unit.isPlayer) {
                    enemyBaseHP -= unit.atk;
                    effects.push({
                        x: ENEMY_BASE_X,
                        y: GROUND_Y - 40,
                        text: `-${unit.atk}`,
                        life: 25,
                        type: 'damage'
                    });
                } else {
                    catBaseHP -= unit.atk;
                    effects.push({
                        x: CAT_BASE_X,
                        y: GROUND_Y - 40,
                        text: `-${unit.atk}`,
                        life: 25,
                        type: 'damage'
                    });
                }
            }
        }
    } else {
        // Move
        const dir = unit.isPlayer ? 1 : -1;
        unit.x += unit.speed * dir;
    }
}

function updateEffects() {
    effects = effects.filter(e => {
        e.life--;
        return e.life > 0;
    });
}

function handleEnemyWaves() {
    const stage = STAGES[currentStage];
    for (const wave of stage.waves) {
        if (frame === wave.time) {
            for (let i = 0; i < wave.count; i++) {
                setTimeout(() => spawnEnemy(wave.type), i * 300);
            }
        }
    }

    if (!bossSpawned && frame >= stage.bossTime) {
        spawnBoss();
    }

    // Continuous spawns after a while
    if (frame > 500 && frame % 180 === 0) {
        const typeIdx = Math.floor(Math.random() * Math.min(3, ENEMY_TYPES.length));
        spawnEnemy(typeIdx);
    }
}

function update() {
    frame++;

    // Money generation
    money += moneyRate / 60;

    // Cooldowns
    for (let i = 0; i < unitCooldowns.length; i++) {
        if (unitCooldowns[i] > 0) unitCooldowns[i]--;
    }

    // Enemy waves
    handleEnemyWaves();

    // Update all units
    for (const unit of units) updateUnit(unit);
    for (const enemy of enemies) updateUnit(enemy);

    // Remove dead
    units = units.filter(u => u.alive);
    enemies = enemies.filter(e => e.alive);

    // Update effects
    updateEffects();

    // Update HUD
    updateHUD();

    // Check win/loss
    if (enemyBaseHP <= 0) {
        gameRunning = false;
        showResult(true);
        return;
    }
    if (catBaseHP <= 0) {
        gameRunning = false;
        showResult(false);
        return;
    }
}

// ----- Drawing -----
function drawBackground() {
    // Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, '#87CEEB');
    skyGrad.addColorStop(1, '#E0F7FA');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CANVAS_W, GROUND_Y);

    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    const cloudOffset = (frame * 0.2) % CANVAS_W;
    for (let i = 0; i < 5; i++) {
        const cx = ((i * 200 + cloudOffset) % (CANVAS_W + 100)) - 50;
        const cy = 30 + i * 25;
        drawCloud(cx, cy, 30 + i * 5);
    }

    // Ground
    const groundGrad = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H);
    groundGrad.addColorStop(0, '#4CAF50');
    groundGrad.addColorStop(0.3, '#388E3C');
    groundGrad.addColorStop(1, '#2E7D32');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);

    // Ground line
    ctx.strokeStyle = '#33691E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(CANVAS_W, GROUND_Y);
    ctx.stroke();
}

function drawCloud(x, y, size) {
    ctx.beginPath();
    ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
    ctx.arc(x + size * 0.4, y - size * 0.2, size * 0.4, 0, Math.PI * 2);
    ctx.arc(x + size * 0.8, y, size * 0.45, 0, Math.PI * 2);
    ctx.fill();
}

function drawBase(x, isPlayer) {
    const y = GROUND_Y;

    // Castle base
    ctx.fillStyle = isPlayer ? '#4a90d9' : '#d94a4a';
    ctx.fillRect(x - 30, y - 70, 60, 70);

    // Tower
    ctx.fillStyle = isPlayer ? '#5ba3ec' : '#ec5b5b';
    ctx.fillRect(x - 20, y - 95, 40, 30);

    // Tower top
    ctx.fillStyle = isPlayer ? '#6bb6ff' : '#ff6b6b';
    ctx.beginPath();
    ctx.moveTo(x - 25, y - 95);
    ctx.lineTo(x, y - 115);
    ctx.lineTo(x + 25, y - 95);
    ctx.fill();

    // Flag
    ctx.fillStyle = isPlayer ? '#fff' : '#300';
    ctx.fillRect(x - 1, y - 115, 2, -20);
    ctx.fillStyle = isPlayer ? '#ff6b6b' : '#fff';
    ctx.beginPath();
    ctx.moveTo(x + 1, y - 135);
    ctx.lineTo(x + 18, y - 128);
    ctx.lineTo(x + 1, y - 121);
    ctx.fill();

    // Door
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x - 8, y - 25, 16, 25);

    // Icon on castle
    ctx.font = '20px serif';
    ctx.textAlign = 'center';
    ctx.fillText(isPlayer ? '🏰' : '🏯', x, y - 42);

    // Windows
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(x - 18, y - 55, 8, 8);
    ctx.fillRect(x + 10, y - 55, 8, 8);
}

function drawUnit(unit) {
    const { x, y, size, color, icon, hp, maxHP, isPlayer, animFrame, isBoss } = unit;

    // Walking animation
    const bobY = Math.sin(animFrame * 0.15) * 3;
    const drawY = y + bobY;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(x, y + 5, size * 0.6, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, drawY - size * 0.5, size * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Icon
    const fontSize = isBoss ? size * 0.9 : size * 0.7;
    ctx.font = `${fontSize}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, x, drawY - size * 0.5);

    // HP bar
    if (hp < maxHP) {
        const barWidth = size * 1.2;
        const barHeight = 4;
        const barX = x - barWidth / 2;
        const barY = drawY - size - 8;

        ctx.fillStyle = '#333';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        const hpPct = hp / maxHP;
        const hpColor = hpPct > 0.5 ? '#2ecc71' : hpPct > 0.25 ? '#f39c12' : '#e74c3c';
        ctx.fillStyle = hpColor;
        ctx.fillRect(barX, barY, barWidth * hpPct, barHeight);
    }

    // Boss indicator
    if (isBoss) {
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#FFD700';
        ctx.textAlign = 'center';
        ctx.fillText('★ BOSS ★', x, drawY - size - 15);
    }
}

function drawEffects() {
    for (const e of effects) {
        const alpha = e.life / 40;

        if (e.type === 'damage') {
            ctx.font = 'bold 14px sans-serif';
            ctx.fillStyle = `rgba(255, 50, 50, ${alpha})`;
            ctx.textAlign = 'center';
            ctx.fillText(e.text, e.x, e.y - (30 - e.life) * 0.8);
        } else if (e.type === 'money') {
            ctx.font = 'bold 13px sans-serif';
            ctx.fillStyle = `rgba(241, 196, 15, ${alpha})`;
            ctx.textAlign = 'center';
            ctx.fillText(e.text, e.x, e.y - (40 - e.life) * 0.6);
        } else if (e.type === 'spawn') {
            ctx.font = `${20 + (30 - e.life)}px serif`;
            ctx.globalAlpha = alpha;
            ctx.textAlign = 'center';
            ctx.fillText(e.text, e.x, e.y - (30 - e.life) * 2);
            ctx.globalAlpha = 1;
        } else if (e.type === 'death') {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#fff';
            const particles = 6;
            for (let i = 0; i < particles; i++) {
                const angle = (i / particles) * Math.PI * 2;
                const dist = (20 - e.life) * 2;
                const px = e.x + Math.cos(angle) * dist;
                const py = e.y + Math.sin(angle) * dist - e.size * 0.5;
                ctx.beginPath();
                ctx.arc(px, py, 3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        } else if (e.type === 'boss_warning') {
            ctx.font = 'bold 36px sans-serif';
            ctx.fillStyle = `rgba(255, 0, 0, ${Math.sin(e.life * 0.3) * 0.5 + 0.5})`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(e.text, e.x, e.y);
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 2;
            ctx.strokeText(e.text, e.x, e.y);
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    drawBackground();

    // Draw bases
    drawBase(CAT_BASE_X, true);
    drawBase(ENEMY_BASE_X, false);

    // Draw units (sorted by y for depth)
    const allUnits = [...units, ...enemies].sort((a, b) => a.y - b.y);
    for (const unit of allUnits) {
        if (unit.alive) drawUnit(unit);
    }

    // Draw effects
    drawEffects();

    // Draw frame/time info
    ctx.font = '10px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.textAlign = 'right';
    const seconds = Math.floor(frame / 60);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    ctx.fillText(`${mins}:${secs.toString().padStart(2, '0')}`, CANVAS_W - 10, 15);
}

// ----- Game Loop -----
function gameLoop() {
    if (!gameRunning) return;
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// ----- Screen Management -----
function startGame() {
    document.getElementById('title-screen').style.display = 'none';
    document.getElementById('game-screen').style.display = 'flex';
    document.getElementById('result-screen').style.display = 'none';

    initGame();
    gameRunning = true;
    gameLoop();
}

function showResult(victory) {
    document.getElementById('game-screen').style.display = 'none';
    const resultScreen = document.getElementById('result-screen');
    resultScreen.style.display = 'flex';
    resultScreen.className = victory ? 'victory' : 'defeat';

    document.getElementById('result-title').textContent = victory
        ? '🎉 勝利！ 🎉'
        : '💀 敗北... 💀';
    document.getElementById('result-message').textContent = victory
        ? 'ネコたちが見事に敵の城を制圧しました！'
        : 'ネコ城が破壊されてしまいました...';
}

function backToTitle() {
    document.getElementById('result-screen').style.display = 'none';
    document.getElementById('title-screen').style.display = 'flex';
}

// ----- Keyboard shortcuts -----
document.addEventListener('keydown', (e) => {
    if (!gameRunning) return;
    const key = e.key;
    // 1-8 keys spawn units
    const num = parseInt(key);
    if (num >= 1 && num <= 8) {
        spawnCat(num - 1);
    }
    // Q upgrades worker
    if (key === 'q' || key === 'Q') {
        upgradeWorker();
    }
});
