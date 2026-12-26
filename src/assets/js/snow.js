const FLAKE_COUNT = 150;
const FRAME_MS = 1000 / 30; // 30 fotogramas por segundo bastan para la nieve
const SPRITE_SIZE = 32;

class Snowfall {
    constructor(canvasId) {
        this.canvasId = canvasId;
        this.canvas = null;
        this.snowflakes = [];
        this.enabled = false;
        this.gameRunning = false;
        this.frame = null;
        this.lastTime = 0;
    }

    // La nieve se apaga en modo rendimiento
    setEnabled(enabled) {
        this.enabled = enabled;
        this.update();
    }

    // Y también mientras el juego está abierto
    setGameRunning(running) {
        this.gameRunning = running;
        this.update();
    }

    update() {
        const shouldRun = this.enabled && !this.gameRunning && !document.hidden;

        if (shouldRun && this.frame === null) {
            if (!this.canvas) this.init();
            this.lastTime = 0;
            this.frame = requestAnimationFrame(time => this.animate(time));
        } else if (!shouldRun && this.frame !== null) {
            cancelAnimationFrame(this.frame);
            this.frame = null;
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    init() {
        this.canvas = document.getElementById(this.canvasId);
        this.ctx = this.canvas.getContext("2d");
        this.resizeCanvas();
        this.sprite = this.createSprite();
        for (let i = 0; i < FLAKE_COUNT; i++) {
            this.snowflakes.push(this.createSnowflake());
        }

        window.addEventListener("resize", () => this.resizeCanvas());
        document.addEventListener("visibilitychange", () => this.update());
    }

    // El copo se dibuja una sola vez y después se copia
    createSprite() {
        const sprite = document.createElement("canvas");
        sprite.width = sprite.height = SPRITE_SIZE;
        const ctx = sprite.getContext("2d");
        const center = SPRITE_SIZE / 2;

        const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
        gradient.addColorStop(0, "rgba(255, 255, 255, 0.9)");
        gradient.addColorStop(0.5, "rgba(255, 255, 255, 0.5)");
        gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
        return sprite;
    }

    createSnowflake() {
        return {
            x: Math.random() * this.canvas.width,
            y: Math.random() * this.canvas.height,
            radius: Math.random() * 3 + 1, // Tamaños más variados
            speed: Math.random() * 0.5 + 0.2, // Velocidad más lenta
            wind: Math.random() * 0.3 - 0.15, // Movimiento horizontal leve
            opacity: Math.random() * 0.8 + 0.2, // Transparencia
        };
    }

    animate(time) {
        this.frame = requestAnimationFrame(next => this.animate(next));

        const elapsed = this.lastTime ? time - this.lastTime : FRAME_MS;
        if (elapsed < FRAME_MS - 1) return;
        this.lastTime = time;

        // Las velocidades están pensadas para 60 fps; se escalan según el tiempo real
        const step = Math.min(elapsed, 100) / (1000 / 60);
        const { width, height } = this.canvas;
        this.ctx.clearRect(0, 0, width, height);

        for (const flake of this.snowflakes) {
            flake.y += flake.speed * step;
            flake.x += flake.wind * step;

            // Reaparece arriba si baja demasiado
            if (flake.y > height) {
                flake.y = -flake.radius;
                flake.x = Math.random() * width;
            }

            // Reaparece en el lado contrario si se va por los lados
            if (flake.x > width) flake.x = 0;
            else if (flake.x < 0) flake.x = width;

            this.ctx.globalAlpha = flake.opacity;
            this.ctx.drawImage(this.sprite, flake.x - flake.radius, flake.y - flake.radius, flake.radius * 2, flake.radius * 2);
        }

        this.ctx.globalAlpha = 1;
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }
}

export default new Snowfall("snowCanvas");
