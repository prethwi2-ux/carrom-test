import { Vector, PhysicsEngine } from './physics.js';

const canvas = document.getElementById('boardCanvas');
const ctx = canvas.getContext('2d');
const bounceRange = document.getElementById('bounceRange');
const bounceValue = document.getElementById('bounceValue');
const intensityRange = document.getElementById('intensityRange');
const showTargetPath = document.getElementById('showTargetPath');
const resetBtn = document.getElementById('resetBoard');

// Board constants
const BOARD_SIZE = 600;
const STRIKER_RADIUS = 20;
const COIN_RADIUS = 15;
const POCKET_RADIUS = 35;

canvas.width = BOARD_SIZE;
canvas.height = BOARD_SIZE;

const physics = new PhysicsEngine({ width: BOARD_SIZE, height: BOARD_SIZE });
physics.strikerRadius = STRIKER_RADIUS;
physics.coinRadius = COIN_RADIUS;

// Game State
let striker = { pos: new Vector(300, 500), color: '#fff', isStriker: true };
let coins = [
    { pos: new Vector(300, 300), color: '#ffcc00' },
    { pos: new Vector(270, 270), color: '#fff' },
    { pos: new Vector(330, 270), color: '#fff' },
    { pos: new Vector(270, 330), color: '#333' },
    { pos: new Vector(330, 330), color: '#333' }
];

let draggedItem = null;
let mousePos = new Vector(0, 0);
let isHoveringStriker = false;

// Event Listeners
canvas.addEventListener('mousedown', handleMouseDown);
window.addEventListener('mousemove', handleMouseMove);
window.addEventListener('mouseup', handleMouseUp);
bounceRange.addEventListener('input', () => {
    bounceValue.textContent = bounceRange.value;
    render();
});
intensityRange.addEventListener('input', render);
showTargetPath.addEventListener('change', render);
resetBtn.addEventListener('click', resetPositions);

function resetPositions() {
    striker.pos = new Vector(300, 500);
    coins[0].pos = new Vector(300, 300);
    coins[1].pos = new Vector(270, 270);
    coins[2].pos = new Vector(330, 270);
    coins[3].pos = new Vector(270, 330);
    coins[4].pos = new Vector(330, 330);
    render();
}

function handleMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const clickPos = new Vector(x, y);

    if (clickPos.dist(striker.pos) < STRIKER_RADIUS) {
        draggedItem = striker;
    } else {
        for (const coin of coins) {
            if (clickPos.dist(coin.pos) < COIN_RADIUS) {
                draggedItem = coin;
                break;
            }
        }
    }
}

function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mousePos = new Vector(e.clientX - rect.left, e.clientY - rect.top);

    if (draggedItem) {
        draggedItem.pos = mousePos;
    }

    isHoveringStriker = mousePos.dist(striker.pos) < 100;
    render();
}

function handleMouseUp() {
    draggedItem = null;
    render();
}

// Drawing Functions
function drawBoard() {
    // Board Background
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    // Board Border
    ctx.strokeStyle = '#3d352d';
    ctx.lineWidth = 15;
    ctx.strokeRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    // Pockets
    ctx.fillStyle = '#080808';
    [
        [0, 0], [BOARD_SIZE, 0], [0, BOARD_SIZE], [BOARD_SIZE, BOARD_SIZE]
    ].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, POCKET_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // Baselines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 2;
    ctx.strokeRect(50, 50, BOARD_SIZE - 100, BOARD_SIZE - 100);
}

function drawCircle(pos, radius, color, glow = false) {
    ctx.save();
    if (glow) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
    }
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
}

function drawLaser(trajectory, color, intensity) {
    if (!trajectory || trajectory.length < 2) return;

    ctx.save();

    // Outer glow layer
    ctx.beginPath();
    ctx.moveTo(trajectory[0].pos.x, trajectory[0].pos.y);
    for (let i = 1; i < trajectory.length; i++) {
        ctx.lineTo(trajectory[i].pos.x, trajectory[i].pos.y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = intensity * 2;
    ctx.shadowBlur = 20;
    ctx.shadowColor = color;
    ctx.globalAlpha = 0.2;
    ctx.stroke();

    // Medium glow layer
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = intensity;
    ctx.stroke();

    // Core white line for "laser" effect
    ctx.beginPath();
    ctx.moveTo(trajectory[0].pos.x, trajectory[0].pos.y);
    for (let i = 1; i < trajectory.length; i++) {
        ctx.lineTo(trajectory[i].pos.x, trajectory[i].pos.y);
    }
    ctx.lineWidth = intensity / 3;
    ctx.strokeStyle = '#fff';
    ctx.globalAlpha = 0.9;
    ctx.shadowBlur = 5;
    ctx.shadowColor = '#fff';
    ctx.stroke();

    ctx.restore();
}

function render() {
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    drawBoard();

    // Draw Coins
    for (const coin of coins) {
        drawCircle(coin.pos, COIN_RADIUS, coin.color);
    }

    // Draw Striker
    drawCircle(striker.pos, STRIKER_RADIUS, striker.color, true);

    // Calculate and draw trajectory
    const dirVec = striker.pos.sub(mousePos);
    if ((isHoveringStriker || draggedItem === striker) && dirVec.mag() > 5) {
        const dir = dirVec.normalize();
        const maxBounces = parseInt(bounceRange.value);
        const intensity = parseInt(intensityRange.value);
        const result = physics.calculateTrajectory(striker.pos, dir, coins, maxBounces);

        // Main path
        drawLaser(result.main, '#00f2ff', intensity);

        // Coin target path
        if (showTargetPath.checked && result.coin) {
            drawLaser(result.coin, '#ff0055', intensity * 0.8);
        }
    }
}

// Initial Render
render();

// Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('SW Registered', reg))
            .catch(err => console.log('SW Failed', err));
    });
}
