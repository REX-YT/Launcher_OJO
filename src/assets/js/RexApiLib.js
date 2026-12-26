import config from '../js/utils/config.js';
const os = require('os');
const https = require('https');

// Máximo de caracteres del log que se adjunta (se conserva el final)
const MAX_LOG_CHARS = 1000000;

// Función para verificar conectividad
const checkConnectivity = (url) => {
    return new Promise((resolve) => {
        const startTime = Date.now();

        const req = https.request(url, { method: 'HEAD', timeout: 3000 }, (res) => {
            const latency = Date.now() - startTime;
            resolve(`✅ ${url} - ${latency} ms`);
        });

        req.on('error', () => {
            const latency = Date.now() - startTime;
            resolve(`❌ ${url} - Fallo (${latency} ms)`);
        });

        req.on('timeout', () => {
            req.destroy();
            resolve(`⚠️ ${url} - Tiempo de espera (> 3000 ms)`);
        });

        req.end();
    });
};

export const sendClientReport = async (logContent) => {
    if (!logContent) return;

     // Obtener información del sistema operativo
     const systemInfo = `
     **Sistema Operativo:** ${os.type()} ${os.release()} (${os.platform()})
     **Arquitectura:** ${os.arch()}
     **CPU:** ${os.cpus()[0].model}
     **Memoria Total:** ${(os.totalmem() / (1024 ** 3)).toFixed(2)} GB
     **Host:** ${os.hostname()}
     `;
     
         // Verificar conectividad
    const urlsToCheck = [
        'https://api.comunidadojo.xyz',
        'https://github.com'
    ];
    const connectivityResults = await Promise.all(urlsToCheck.map(checkConnectivity));
    const connectivityInfo = connectivityResults.join('\n');
    
    const payload = {
        embeds: [{
            title: "📢 Nuevo Reporte",
            description: `${systemInfo}\n**Conectividad:**\n${connectivityInfo}`.slice(0, 4096),
            color: 16711680, // Rojo
            timestamp: new Date().toISOString()
        }]
    };

    // El log va como archivo adjunto porque la descripción admite solo 4096 caracteres
    const body = new FormData();
    body.append('payload_json', JSON.stringify(payload));
    body.append('files[0]', new Blob([logContent.slice(-MAX_LOG_CHARS)], { type: 'text/plain' }), 'launcher-log.txt');

    try {
        const { discord_webhook } = await config.GetConfig();
        const response = await fetch(discord_webhook, { method: "POST", body });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
    } catch (error) {
        console.error('No se pudo enviar el reporte:', error);
    }
};
