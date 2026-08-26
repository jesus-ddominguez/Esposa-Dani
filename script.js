"use strict";

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let W = 0;
let H = 0;
let DPR = 1;

let particles = [];
let matrixDrops = [];

let currentScene = 0;
let sceneStart = 0;
let initialized = false;

/* =========================================================
   CONFIGURACIÓN DE TIEMPOS Y CANTIDAD
========================================================= */

const CONFIG = {
    particleCount: 2200,   
    matrixColumns: 160,    // Adaptado para móviles y computadoras
    morphDuration: 800,
    sceneDuration: 2500,
    finalDuration: 12000,
    restartDelay: 500      // 0.5 segundos de reinicio
};

const scenes = [
    { type: "text", value: "3" },
    { type: "text", value: "2" },
    { type: "text", value: "1" },
    { type: "text", value: "You" },
    { type: "text", value: "Are" },
    { type: "text", value: "My" },
    { type: "text", value: "Love" },
    { type: "heart", text: "I Love You Dani" }
];

const matrixChars = ["0", "1", "L", "O", "V", "E", "X", "Y", "Z", "A", "B", "C", "♥", "♡", "4", "7", "9", "8", "3"];

function random(min, max) { return Math.random() * (max - min) + min; }
function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutQuad(t) { return t * (2 - t); }

/* =========================================================
   RESIZING DE ALTA DEFINICIÓN (HD PARA MÓVILES)
========================================================= */

function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    
    // Captura la resolución real del celular (evita que se vea borroso)
    DPR = Math.min(window.devicePixelRatio || 1, 3);

    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    createMatrix();
}
window.addEventListener("resize", resize);

/* =========================================================
   LLUVIA MATRIX ROJA
========================================================= */

function createMatrix() {
    matrixDrops = [];
    const columns = W < 600 ? 100 : CONFIG.matrixColumns; // Ajusta densidad en pantallas pequeñas
    const spacing = W / columns;

    for (let i = 0; i < columns; i++) {
        matrixDrops.push({
            x: i * spacing,
            y: random(-H * 1.8, 0),
            speed: random(2.0, 5.0),
            length: randomInt(12, 28),
            size: W < 600 ? 10 : 12, // Tamaño de letra ajustado a móvil
            opacity: random(0.35, 0.85)
        });
    }
}

function renderMatrix() {
    ctx.save();
    const fontSize = W < 600 ? 10 : 12;
    ctx.font = `${fontSize}px monospace`;
    ctx.textAlign = "center";

    for (let d = 0; d < matrixDrops.length; d++) {
        const drop = matrixDrops[d];

        for (let i = 0; i < drop.length; i++) {
            const y = drop.y - i * drop.size;
            if (y < -20 || y > H + 20) continue;

            const fade = 1 - (i / drop.length);
            const alpha = drop.opacity * fade;
            const char = matrixChars[randomInt(0, matrixChars.length - 1)];

            if (i === 0) {
                ctx.fillStyle = `rgba(255, 230, 235, ${alpha * 1.5})`;
            } else if (i < 5) {
                ctx.fillStyle = `rgba(255, 30, 65, ${alpha})`;
            } else {
                ctx.fillStyle = `rgba(160, 0, 30, ${alpha})`;
            }

            ctx.fillText(char, drop.x, y);
        }

        drop.y += drop.speed;
        if (drop.y - drop.length * drop.size > H) {
            drop.y = random(-120, -20);
            drop.speed = random(2.0, 5.0);
        }
    }
    ctx.restore();
}

/* =========================================================
   TEXTOS ADAPTABLES A PANTALLAS VERTICALES
========================================================= */

function getTextPoints(text) {
    const temp = document.createElement("canvas");
    temp.width = W;
    temp.height = H;
    const tctx = temp.getContext("2d");

    // Cálculo proporcional para móviles verticales
    let fontSize = Math.min(W * 0.35, H * 0.25);
    if (text.length >= 3) {
        fontSize = Math.min(W * 0.22, H * 0.15);
    }

    tctx.textAlign = "center";
    tctx.textBaseline = "middle";
    tctx.font = `900 ${fontSize}px "Segoe UI", "Arial Black", sans-serif`;
    tctx.fillStyle = "#fff";
    tctx.fillText(text, W / 2, H / 2);

    const data = tctx.getImageData(0, 0, W, H).data;
    const points = [];
    const step = W < 600 ? 2 : 3;

    for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
            const index = (y * W + x) * 4;
            if (data[index + 3] > 120) {
                points.push({ 
                    x: x + random(-0.3, 0.3), 
                    y: y + random(-0.3, 0.3) 
                });
            }
        }
    }
    return points;
}

/* =========================================================
   CORAZÓN HD ADAPTABLE
========================================================= */

function heartPoint(t, scale) {
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return { x: x * scale, y: -y * scale };
}

function getHeartPoints(insideText) {
    const points = [];
    // Escala optimizada para no cortarse en pantallas verticales de teléfonos
    const scale = Math.min(W, H) / (W < 600 ? 42 : 38);

    for (let i = 0; i < 1600; i++) {
        const t = random(0, Math.PI * 2);
        const p = heartPoint(t, scale);
        const spread = random(0.88, 1.02);

        points.push({
            x: W / 2 + p.x * spread + random(-0.4, 0.4),
            y: H / 2 + p.y * spread + random(-0.4, 0.4),
            isHeartOutline: true
        });
    }

    const temp = document.createElement("canvas");
    temp.width = W;
    temp.height = H;
    const tctx = temp.getContext("2d");
    
    // Tamaño del texto interno ajustado al celular
    const fontSize = W < 600 ? Math.min(W * 0.07, H * 0.04) : Math.min(W * 0.05, H * 0.055);

    tctx.textAlign = "center";
    tctx.textBaseline = "middle";
    tctx.font = `700 ${fontSize}px "Segoe UI", Arial, sans-serif`;
    tctx.fillStyle = "#fff";
    tctx.fillText(insideText, W / 2, H / 2);

    const data = tctx.getImageData(0, 0, W, H).data;
    const step = 2;

    for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
            const index = (y * W + x) * 4;
            if (data[index + 3] > 150) {
                points.push({ 
                    x: x, 
                    y: y, 
                    isHeartOutline: false 
                });
            }
        }
    }

    return points;
}

/* =========================================================
   DIBUJADO DE PARTÍCULAS
========================================================= */

function createParticles() {
    particles = [];
    for (let i = 0; i < CONFIG.particleCount; i++) {
        particles.push({
            x: random(0, W),
            y: random(0, H),
            startX: random(0, W),
            startY: random(0, H),
            targetX: W / 2,
            targetY: H / 2,
            radius: W < 600 ? random(0.8, 1.4) : random(1.0, 1.8),
            isHeartOutline: false
        });
    }
}

function setTargets(points) {
    for (let i = points.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [points[i], points[j]] = [points[j], points[i]];
    }

    for (let i = 0; i < particles.length; i++) {
        const target = points[i % points.length];
        const p = particles[i];

        p.startX = p.x;
        p.startY = p.y;
        p.targetX = target.x;
        p.targetY = target.y;
        p.isHeartOutline = target.isHeartOutline || false;
    }
}

function prepareScene(scene) {
    const points = scene.type === "heart" ? getHeartPoints(scene.text) : getTextPoints(scene.value);
    setTargets(points);
}

function updateParticles(progress) {
    const eased = easeOutQuad(progress);

    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x = lerp(p.startX, p.targetX, eased);
        p.y = lerp(p.startY, p.targetY, eased);
    }
}

function drawParticles() {
    ctx.save();
    
    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const isHeartScene = scenes[currentScene] && scenes[currentScene].type === "heart";

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);

        if (isHeartScene && p.isHeartOutline) {
            ctx.fillStyle = "#ff0044";
            ctx.shadowColor = "#ff1a53";
            ctx.shadowBlur = W < 600 ? 3 : 5;
        } else {
            ctx.fillStyle = "#ffffff";
            ctx.shadowColor = "rgba(255, 255, 255, 0.8)";
            ctx.shadowBlur = W < 600 ? 2 : 4;
        }

        ctx.fill();
    }
    
    ctx.restore();
}

function scatterParticles() {
    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const angle = random(0, Math.PI * 2);
        const dist = random(150, Math.max(W, H));

        p.startX = p.x;
        p.startY = p.y;
        p.targetX = p.x + Math.cos(angle) * dist;
        p.targetY = p.y + Math.sin(angle) * dist;
    }
}

/* =========================================================
   ANIMACIÓN
========================================================= */

function nextScene() {
    currentScene++;

    if (currentScene >= scenes.length) {
        setTimeout(() => {
            scatterParticles();

            setTimeout(() => {
                currentScene = 0;
                createParticles();
                prepareScene(scenes[0]);
                sceneStart = performance.now();
            }, CONFIG.restartDelay);

        }, CONFIG.finalDuration);

        sceneStart = performance.now() + 9999999;
        return;
    }

    prepareScene(scenes[currentScene]);
    sceneStart = performance.now();
}

function animate(timestamp) {
    requestAnimationFrame(animate);

    if (!initialized) {
        initialized = true;
        sceneStart = timestamp;
        prepareScene(scenes[0]);
    }

    ctx.fillStyle = "rgba(3, 1, 2, 0.42)";
    ctx.fillRect(0, 0, W, H);

    renderMatrix();

    const elapsed = timestamp - sceneStart;
    const progress = Math.min(elapsed / CONFIG.morphDuration, 1);

    updateParticles(progress);
    drawParticles();

    if (elapsed > CONFIG.sceneDuration) {
        nextScene();
    }
}

function start() {
    resize();
    createParticles();
    requestAnimationFrame(animate);
}

start();