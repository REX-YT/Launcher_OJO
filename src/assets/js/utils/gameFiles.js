/**
 * Archivos del juego: reparación, limpieza tras cancelar y textos de la descarga.
 */
const fs = require('fs');
const path = require('path');

// Carpetas compartidas que se pueden volver a descargar. "instances" (mundos, mods, ajustes) no se toca
const REPAIR_FOLDERS = ['libraries', 'versions', 'runtime', 'loader', 'assets/indexes'];

// Aquí la librería da por bueno un archivo solo con que exista, aunque esté a medias
const PARTIAL_FOLDERS = ['libraries', 'versions', 'loader', 'assets/indexes'];

// Indica si hay una descarga o el juego en marcha
export const gameState = { busy: false };

export async function repairInstallation(dataPath) {
    for (const folder of REPAIR_FOLDERS) {
        await fs.promises.rm(path.join(dataPath, folder), { recursive: true, force: true });
    }
}

/** Borra lo escrito desde que empezó una descarga cancelada. */
export function removeFilesSince(dataPath, since) {
    const walk = folder => {
        if (!fs.existsSync(folder)) return;
        for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
            const file = path.join(folder, entry.name);
            if (entry.isDirectory()) walk(file);
            else if (fs.statSync(file).mtimeMs >= since) fs.rmSync(file, { force: true });
        }
    };
    PARTIAL_FOLDERS.forEach(folder => walk(path.join(dataPath, folder)));
}

function formatTime(seconds) {
    if (seconds < 60) return `${Math.ceil(seconds)} s`;
    const minutes = Math.ceil(seconds / 60);
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** Ejemplo: "4.2 MB/s · quedan 3 min". Vacío si todavía no hay datos. */
export function describeDownload(bytesPerSecond, secondsLeft) {
    if (!(bytesPerSecond > 0)) return '';
    const speed = bytesPerSecond >= 1048576
        ? `${(bytesPerSecond / 1048576).toFixed(1)} MB/s`
        : `${Math.round(bytesPerSecond / 1024)} KB/s`;
    if (!Number.isFinite(secondsLeft) || secondsLeft <= 0) return speed;
    return `${speed} · quedan ${formatTime(secondsLeft)}`;
}
