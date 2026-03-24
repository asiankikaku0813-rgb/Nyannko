// ===== TETRIS =====

const COLS = 10;
const ROWS = 20;
const CELL = 30; // px per cell

// Tetromino definitions [rotations][row][col]
const PIECES = {
    I: {
        color: '#00f0f0',
        shadow: '#00a0a0',
        rotations: [
            [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
            [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
            [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],
            [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]]
        ]
    },
    O: {
        color: '#f0f000',
        shadow: '#a0a000',
        rotations: [
            [[1,1],[1,1]]
        ]
    },
    T: {
        color: '#a000f0',
        shadow: '#6000a0',
        rotations: [
            [[0,1,0],[1,1,1],[0,0,0]],
            [[0,1,0],[0,1,1],[0,1,0]],
            [[0,0,0],[1,1,1],[0,1,0]],
            [[0,1,0],[1,1,0],[0,1,0]]
        ]
    },
    S: {
        color: '#00f000',
        shadow: '#008000',
        rotations: [
            [[0,1,1],[1,1,0],[0,0,0]],
            [[0,1,0],[0,1,1],[0,0,1]],
            [[0,0,0],[0,1,1],[1,1,0]],
            [[1,0,0],[1,1,0],[0,1,0]]
        ]
    },
    Z: {
        color: '#f00000',
        shadow: '#a00000',
        rotations: [
            [[1,1,0],[0,1,1],[0,0,0]],
            [[0,0,1],[0,1,1],[0,1,0]],
            [[0,0,0],[1,1,0],[0,1,1]],
            [[0,1,0],[1,1,0],[1,0,0]]
        ]
    },
    J: {
        color: '#0000f0',
        shadow: '#0000a0',
        rotations: [
            [[1,0,0],[1,1,1],[0,0,0]],
            [[0,1,1],[0,1,0],[0,1,0]],
            [[0,0,0],[1,1,1],[0,0,1]],
            [[0,1,0],[0,1,0],[1,1,0]]
        ]
    },
    L: {
        color: '#f0a000',
        shadow: '#a06000',
        rotations: [
            [[0,0,1],[1,1,1],[0,0,0]],
            [[0,1,0],[0,1,0],[0,1,1]],
            [[0,0,0],[1,1,1],[1,0,0]],
            [[1,1,0],[0,1,0],[0,1,0]]
        ]
    }
};

const PIECE_KEYS = Object.keys(PIECES);

// Scoring table
const LINE_SCORES = [0, 100, 300, 500, 800]; // 0-4 lines

// Level speed (ms per drop)
function getLevelSpeed(level) {
    return Math.max(50, 800 - (level - 1) * 75);
}

// ===== Game State =====
let board = [];
let current = null;
let next = [];
let held = null;
let canHold = true;
let score = 0;
let level = 1;
let lines = 0;
let combo = 0;
let gameRunning = false;
let paused = false;
let dropTimer = null;

// Bag randomizer
let bag = [];

// Canvas contexts
let boardCtx, holdCtx, nextCtx;

// ===== Init =====
function init() {
    boardCtx = document.getElementById('board-canvas').getContext('2d');
    holdCtx  = document.getElementById('hold-canvas').getContext('2d');
    nextCtx  = document.getElementById('next-canvas').getContext('2d');
}

function startGame() {
    document.getElementById('title-screen').style.display = 'none';
    document.getElementById('game-screen').style.display = 'flex';
    document.getElementById('gameover-overlay').style.display = 'none';
    document.getElementById('pause-overlay').style.display = 'none';

    // Reset state
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    score = 0;
    level = 1;
    lines = 0;
    combo = 0;
    held = null;
    canHold = true;
    paused = false;
    bag = [];
    next = [];

    updateStats();

    // Fill next queue
    for (let i = 0; i < 3; i++) next.push(newPiece());

    spawnPiece();
    gameRunning = true;

    if (dropTimer) clearInterval(dropTimer);
    dropTimer = setInterval(dropTick, getLevelSpeed(level));

    renderAll();
}

function backToTitle() {
    gameRunning = false;
    if (dropTimer) clearInterval(dropTimer);
    document.getElementById('game-screen').style.display = 'none';
    document.getElementById('title-screen').style.display = 'flex';
}

// ===== Bag Randomizer =====
function refillBag() {
    bag = [...PIECE_KEYS];
    for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
    }
}

function nextFromBag() {
    if (bag.length === 0) refillBag();
    return bag.pop();
}

function newPiece() {
    const key = nextFromBag();
    return { key, rot: 0 };
}

// ===== Spawn =====
function spawnPiece() {
    current = next.shift();
    next.push(newPiece());

    const shape = getShape(current);
    current.x = Math.floor((COLS - shape[0].length) / 2);
    current.y = 0;

    // Game over check
    if (collides(current)) {
        gameOver();
    }
}

// ===== Shape Helpers =====
function getShape(piece) {
    return PIECES[piece.key].rotations[piece.rot % PIECES[piece.key].rotations.length];
}

function getColor(key) {
    return PIECES[key].color;
}

function getShadow(key) {
    return PIECES[key].shadow;
}

// ===== Collision =====
function collides(piece, dx = 0, dy = 0, rot = null) {
    const shape = rot !== null
        ? PIECES[piece.key].rotations[rot % PIECES[piece.key].rotations.length]
        : getShape(piece);
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (!shape[r][c]) continue;
            const nx = piece.x + c + dx;
            const ny = piece.y + r + dy;
            if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
            if (ny >= 0 && board[ny][nx]) return true;
        }
    }
    return false;
}

// ===== Movement =====
function moveLeft()  { if (!collides(current, -1, 0)) current.x--; renderAll(); }
function moveRight() { if (!collides(current,  1, 0)) current.x++; renderAll(); }

function softDrop() {
    if (!collides(current, 0, 1)) {
        current.y++;
        score += 1;
    } else {
        lock();
    }
    renderAll();
}

function hardDrop() {
    let dropped = 0;
    while (!collides(current, 0, 1)) {
        current.y++;
        dropped++;
    }
    score += dropped * 2;
    lock();
    renderAll();
}

function rotate(dir) {
    const rotCount = PIECES[current.key].rotations.length;
    const newRot = ((current.rot + dir) % rotCount + rotCount) % rotCount;

    // Wall kick tests (SRS simplified)
    const kicks = [0, 1, -1, 2, -2];
    for (const kick of kicks) {
        if (!collides(current, kick, 0, newRot)) {
            current.x += kick;
            current.rot = newRot;
            renderAll();
            return;
        }
    }
    // Try floor kick
    if (!collides(current, 0, -1, newRot)) {
        current.y -= 1;
        current.rot = newRot;
        renderAll();
    }
}

function hold() {
    if (!canHold) return;
    canHold = false;
    if (held) {
        const tmp = held;
        held = { key: current.key, rot: 0 };
        current = tmp;
        const shape = getShape(current);
        current.x = Math.floor((COLS - shape[0].length) / 2);
        current.y = 0;
    } else {
        held = { key: current.key, rot: 0 };
        spawnPiece();
    }
    renderAll();
}

// ===== Ghost Piece =====
function getGhostY() {
    let gy = current.y;
    while (!collides(current, 0, gy - current.y + 1)) gy++;
    return gy;
}

// ===== Locking =====
function lock() {
    const shape = getShape(current);
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (!shape[r][c]) continue;
            const ny = current.y + r;
            const nx = current.x + c;
            if (ny < 0) { gameOver(); return; }
            board[ny][nx] = current.key;
        }
    }
    canHold = true;
    clearLines();
    spawnPiece();
}

function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r].every(cell => cell !== null)) {
            board.splice(r, 1);
            board.unshift(Array(COLS).fill(null));
            cleared++;
            r++; // recheck same row
        }
    }

    if (cleared > 0) {
        combo++;
        const base = LINE_SCORES[cleared] * level;
        const comboBonus = combo > 1 ? (combo - 1) * 50 * level : 0;
        score += base + comboBonus;
        lines += cleared;
        level = Math.floor(lines / 10) + 1;

        // Show combo
        if (combo > 1) {
            const comboBox = document.getElementById('combo-box');
            comboBox.style.display = 'block';
            document.getElementById('combo').textContent = combo;
            comboBox.style.animation = 'none';
            setTimeout(() => { comboBox.style.animation = ''; }, 10);
        }

        // Restart drop timer with new level speed
        clearInterval(dropTimer);
        dropTimer = setInterval(dropTick, getLevelSpeed(level));
    } else {
        combo = 0;
        document.getElementById('combo-box').style.display = 'none';
    }

    updateStats();
}

function gameOver() {
    gameRunning = false;
    clearInterval(dropTimer);
    document.getElementById('gameover-overlay').style.display = 'flex';
    document.getElementById('final-score').textContent = `スコア: ${score.toLocaleString()}`;
}

// ===== Auto Drop =====
function dropTick() {
    if (!gameRunning || paused) return;
    if (!collides(current, 0, 1)) {
        current.y++;
    } else {
        lock();
    }
    renderAll();
}

// ===== Pause =====
function togglePause() {
    if (!gameRunning) return;
    paused = !paused;
    document.getElementById('pause-overlay').style.display = paused ? 'flex' : 'none';
}

// ===== Stats =====
function updateStats() {
    document.getElementById('score').textContent = score.toLocaleString();
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// ===== Rendering =====
function drawCell(ctx, x, y, key, alpha = 1) {
    const color = getColor(key);
    const shadow = getShadow(key);
    ctx.globalAlpha = alpha;

    // Fill
    ctx.fillStyle = color;
    ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);

    // Highlight top/left
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, 4);
    ctx.fillRect(x * CELL + 1, y * CELL + 1, 4, CELL - 2);

    // Shadow bottom/right
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x * CELL + 1, y * CELL + CELL - 5, CELL - 2, 4);
    ctx.fillRect(x * CELL + CELL - 5, y * CELL + 1, 4, CELL - 2);

    ctx.globalAlpha = 1;
}

function renderBoard() {
    const ctx = boardCtx;
    ctx.clearRect(0, 0, COLS * CELL, ROWS * CELL);

    // Background grid
    ctx.fillStyle = '#0e0e1e';
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            ctx.strokeRect(c * CELL, r * CELL, CELL, CELL);
        }
    }

    // Locked cells
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (board[r][c]) drawCell(ctx, c, r, board[r][c]);
        }
    }

    if (!current) return;

    // Ghost piece
    const ghostY = getGhostY();
    if (ghostY !== current.y) {
        const shape = getShape(current);
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (!shape[r][c]) continue;
                const gx = current.x + c;
                const gy = ghostY + r;
                if (gy >= 0 && gy < ROWS) {
                    ctx.globalAlpha = 0.22;
                    ctx.fillStyle = getColor(current.key);
                    ctx.fillRect(gx * CELL + 1, gy * CELL + 1, CELL - 2, CELL - 2);
                    ctx.strokeStyle = getColor(current.key);
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(gx * CELL + 1, gy * CELL + 1, CELL - 2, CELL - 2);
                    ctx.globalAlpha = 1;
                }
            }
        }
    }

    // Current piece
    const shape = getShape(current);
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (!shape[r][c]) continue;
            const px = current.x + c;
            const py = current.y + r;
            if (py >= 0) drawCell(ctx, px, py, current.key);
        }
    }
}

function renderMiniPiece(ctx, piece, canvasW, canvasH) {
    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = '#0e0e1e';
    ctx.fillRect(0, 0, canvasW, canvasH);

    if (!piece) return;

    const shape = getShape(piece);
    const rows = shape.length;
    const cols = shape[0].length;
    const miniCell = 22;
    const ox = Math.floor((canvasW - cols * miniCell) / 2);
    const oy = Math.floor((canvasH - rows * miniCell) / 2);

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (!shape[r][c]) continue;
            const px = ox / miniCell + c;
            const py = oy / miniCell + r;
            // draw directly
            const dx = ox + c * miniCell;
            const dy = oy + r * miniCell;
            ctx.fillStyle = getColor(piece.key);
            ctx.fillRect(dx + 1, dy + 1, miniCell - 2, miniCell - 2);
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(dx + 1, dy + 1, miniCell - 2, 3);
            ctx.fillRect(dx + 1, dy + 1, 3, miniCell - 2);
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.fillRect(dx + 1, dy + miniCell - 4, miniCell - 2, 3);
            ctx.fillRect(dx + miniCell - 4, dy + 1, 3, miniCell - 2);
        }
    }
}

function renderNext() {
    const ctx = nextCtx;
    const W = 120, H = 100;
    ctx.clearRect(0, 0, W, 300);
    ctx.fillStyle = '#0e0e1e';
    ctx.fillRect(0, 0, W, 300);

    next.forEach((piece, i) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, i * H, W, H);
        ctx.clip();
        ctx.translate(0, i * H);

        const shape = getShape(piece);
        const rows = shape.length;
        const cols = shape[0].length;
        const miniCell = 20;
        const ox = Math.floor((W - cols * miniCell) / 2);
        const oy = Math.floor((H - rows * miniCell) / 2);

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (!shape[r][c]) continue;
                const dx = ox + c * miniCell;
                const dy = oy + r * miniCell;
                ctx.fillStyle = getColor(piece.key);
                ctx.fillRect(dx + 1, dy + 1, miniCell - 2, miniCell - 2);
                ctx.fillStyle = 'rgba(255,255,255,0.35)';
                ctx.fillRect(dx + 1, dy + 1, miniCell - 2, 3);
                ctx.fillRect(dx + 1, dy + 1, 3, miniCell - 2);
                ctx.fillStyle = 'rgba(0,0,0,0.25)';
                ctx.fillRect(dx + 1, dy + miniCell - 4, miniCell - 2, 3);
                ctx.fillRect(dx + miniCell - 4, dy + 1, 3, miniCell - 2);
            }
        }

        // Divider
        if (i < next.length - 1) {
            ctx.strokeStyle = 'rgba(255,255,255,0.07)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(10, H);
            ctx.lineTo(W - 10, H);
            ctx.stroke();
        }

        ctx.restore();
    });
}

function renderAll() {
    renderBoard();
    renderMiniPiece(holdCtx, held, 120, 90);
    renderNext();
}

// ===== Keyboard =====
document.addEventListener('keydown', e => {
    if (!gameRunning) return;

    switch (e.code) {
        case 'ArrowLeft':
            e.preventDefault();
            if (!paused) moveLeft();
            break;
        case 'ArrowRight':
            e.preventDefault();
            if (!paused) moveRight();
            break;
        case 'ArrowDown':
            e.preventDefault();
            if (!paused) softDrop();
            break;
        case 'ArrowUp':
        case 'KeyX':
            e.preventDefault();
            if (!paused) rotate(1);
            break;
        case 'KeyZ':
            e.preventDefault();
            if (!paused) rotate(-1);
            break;
        case 'Space':
            e.preventDefault();
            if (!paused) hardDrop();
            break;
        case 'KeyC':
        case 'ShiftLeft':
        case 'ShiftRight':
            e.preventDefault();
            if (!paused) hold();
            break;
        case 'Escape':
        case 'KeyP':
            e.preventDefault();
            togglePause();
            break;
    }
});

// ===== Start =====
window.addEventListener('load', init);
