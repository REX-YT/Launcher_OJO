/**
 * @author Luuxis
 * @license CC-BY-NC 4.0 - https://creativecommons.org/licenses/by-nc/4.0
 */
import { config, database, logger, changePanel, appdata, setStatus, pkg, popup, 
    discordAccount, toggleMusic, fadeOutAudio, setBackgroundMusic, getUsername } from '../utils.js'
import { escapeHTML, sanitizeHTML } from '../utils/sanitize.js'
import snow from '../snow.js'
import { gameState, removeFilesSince, describeDownload } from '../utils/gameFiles.js'

const { Launch } = require('minecraft-java-core')
const { shell, ipcRenderer } = require('electron')
let playing = false;

class Home {
    static id = "home";
    async init(config) {
        this.config = config;
        this.db = new database();
        this.cleanCancelledDownload()
        this.news()
        this.socialLick()
        this.startrandomNotis()
        this.instancesSelect()
        this.startButtonManager()
        document.querySelector('.settings-btn').addEventListener('click', e => discordAccount() && changePanel('settings'));
        this.jugadorTooltip();
        this.GuiElementsTooltip();
    }

    async news() {
        let newsElement = document.querySelector('.news-list');
        let news = await config.getNews().then(res => res).catch(err => false);
        if (news) {
            if (!news.length) {
                let blockNews = document.createElement('div');
                blockNews.classList.add('news-block');
                blockNews.innerHTML = `
                    <div class="news-header">
                        <img class="server-status-icon" src="assets/images/icon.png">
                        <div class="header-text">
                            <div class="title">Actualmente no hay noticias disponibles.</div>
                        </div>
                        <div class="date">
                            <div class="day">1</div>
                            <div class="month">Enero</div>
                        </div>
                    </div>
                    <div class="news-content">
                        <div class="bbWrapper">
                            <p>Puedes seguir todas las novedades relativas al servidor aquí.</p>
                        </div>
                    </div>`
                newsElement.appendChild(blockNews);
            } else {
                for (let News of news) {
                    let date = this.getdate(News.publish_date)
                    let blockNews = document.createElement('div');
                    blockNews.classList.add('news-block');
                    blockNews.innerHTML = `
                        <div class="news-header">
                            <img class="server-status-icon" src="assets/images/icon.png">
                            <div class="header-text">
                                <div class="title">${escapeHTML(News.title)}</div>
                            </div>
                            <div class="date">
                                <div class="day">${date.day}</div>
                                <div class="month">${date.month}</div>
                            </div>
                        </div>
                        <div class="news-content">
                            <div class="bbWrapper">
                                <p>${sanitizeHTML(String(News.content ?? '').replace(/\n/g, '<br>'))}</p>
                                <p class="news-author">Autor - <span>${escapeHTML(News.author)}</span></p>
                            </div>
                        </div>`
                    newsElement.appendChild(blockNews);
                }
            }
        } else {
            let blockNews = document.createElement('div');
            blockNews.classList.add('news-block');
            blockNews.innerHTML = `
                <div class="news-header">
                        <img class="server-status-icon" src="assets/images/icon.png">
                        <div class="header-text">
                            <div class="title">Error.</div>
                        </div>
                        <div class="date">
                            <div class="day">1</div>
                            <div class="month">Enero</div>
                        </div>
                    </div>
                    <div class="news-content">
                        <div class="bbWrapper">
                            <p>No se puede contactar con el servidor de noticias</p>
                        </div>
                    </div>`
            newsElement.appendChild(blockNews);
        }
    }

    socialLick() {
        let socials = document.querySelectorAll('.social-block')

        socials.forEach(social => {
            social.addEventListener('click', e => {
                shell.openExternal(e.target.dataset.url)
            })
        });
    }
    

    async notification() { 

        const tips = [
            {
                title: '¡Atencion!',
                message: 'Usa /sethome para guardar tu ubicación favorita.',
                color: '--notification-green',
                icon: 'assets/images/notification/info.png'
            },
            {
                title: 'Consejo de seguridad',
                message: 'No compartas tu contraseña con nadie. El staff nunca la pedirá.',
                color: '--notification-red',
                icon: 'assets/images/notification/exclamation.png'
            },
            {
                title: 'Evita sanciones',
                message: 'Lee las reglas del servidor en el Discord.',
                color: '--notification-red',
                icon: 'assets/images/notification/exclamation.png'
            },
            {
                title: 'Eventos activos',
                message: 'Revisa el Discord para enterarte de los próximos eventos del servidor.',
                color: '--notification-blue',
                icon: 'assets/images/notification/bell.png'
            },
            {
                title: 'Protege tu base',
                message: 'Recuerda usar /flanmenu o una azada de oro para proteger tu zona.',
                color: '--notification-yellow',
                icon: 'assets/images/notification/exclamation2.png'
            }
        ];        

        const randomIndex = Math.floor(Math.random() * tips.length);
        const tip = tips[randomIndex];
    
        const notification = document.querySelector('.message-container');
        const notificationIcon = document.querySelector('.message-icon');
        const notificationTitle = document.querySelector('.message-title');
        const notificationContent = document.querySelector('.message-content');
    
        const color = getComputedStyle(document.documentElement).getPropertyValue(tip.color);
    
        notificationTitle.innerHTML = tip.title;
        notificationContent.innerHTML = tip.message;
        notification.style.background = color;
        notificationIcon.src = tip.icon;
    
        await this.showNotification();
    }

    startrandomNotis() {
        this.notification(); // Muestra uno al inicio
        setInterval(() => {
            this.notification();
        }, 30000); // cada 30 segundos, cambia según tu gusto
    }
    

    async showNotification() {
        let notification = document.querySelector('.message-container');
        notification.style.display = 'flex';
        notification.style.visibility = 'visible';
        requestAnimationFrame(function() {
            requestAnimationFrame(function() {
                notification.style.opacity = '1';
            });
        });

    }
    
    async hideNotification() {
        let notification = document.querySelector('.message-container');
        notification.style.opacity = '0';
        await new Promise(resolve => setTimeout(resolve, 1000));
        notification.style.visibility = 'hidden';
        notification.style.display = 'none';
    }

    async startButtonManager() {
        this.startMusicButton()
    }

    async startMusicButton() {
            const db = new database();
            let configClient = await this.db.readData('configClient')
            document.querySelector('.music-btn').style.display = 'block';
            document.querySelector('.music-btn').addEventListener('click', function() {if (!playing) toggleMusic();});
            if (configClient.launcher_config.music_muted) {
                document.querySelector('.music-btn').classList.remove('icon-speaker-on');
                document.querySelector('.music-btn').classList.add('icon-speaker-off');
            } else {
                document.querySelector('.music-btn').classList.remove('icon-speaker-off');
                document.querySelector('.music-btn').classList.add('icon-speaker-on');
            }
    }

    async instancesSelect() {
        let configClient = await this.db.readData('configClient')
        let auth = await this.db.readData('accounts', configClient.account_selected)
        let instancesList = await config.getInstanceList()
        let instanceSelect = instancesList.find(i => i.name == configClient?.instance_selct) ? configClient?.instance_selct : null

        let instanceBTN = document.querySelector('.play-instance')
        let instanteBTNInstance = document.querySelector('.instance-select')
        let instancePopup = document.querySelector('.instance-popup')
        let instancesListPopup = document.querySelector('.instances-List')
        let instanceCloseBTN = document.querySelector('.close-popup')

        if (instancesList.length === 1) {
            document.querySelector('.instance-select').style.display = 'none'
        }

        if (!instanceSelect) {
            let newInstanceSelect = instancesList.find(i => i.whitelistActive == false)
            let configClient = await this.db.readData('configClient')
            configClient.instance_selct = newInstanceSelect.name
            instanceSelect = newInstanceSelect.name
            await this.db.updateData('configClient', configClient)
        }

        for (let instance of instancesList) {
            if (instance.whitelistActive) {
                let whitelist = instance.whitelist.find(whitelist => whitelist == auth?.name)
                if (whitelist !== auth?.name) {
                    if (instance.name == instanceSelect) {
                        let newInstanceSelect = instancesList.find(i => i.whitelistActive == false)
                        let configClient = await this.db.readData('configClient')
                        configClient.instance_selct = newInstanceSelect.name
                        instanceSelect = newInstanceSelect.name
                        setStatus(newInstanceSelect.status)
                        await this.db.updateData('configClient', configClient)
                    }
                }
            } else console.log(`Initializing instance ${instance.name}...`)
            if (instance.name == instanceSelect) setStatus(instance.status)
        }

        instancePopup.addEventListener('click', async e => {
            let configClient = await this.db.readData('configClient')

            if (e.target.classList.contains('instance-elements')) {
                let newInstanceSelect = e.target.id
                let activeInstanceSelect = document.querySelector('.active-instance')

                if (activeInstanceSelect) activeInstanceSelect.classList.toggle('active-instance');
                e.target.classList.add('active-instance');

                configClient.instance_selct = newInstanceSelect
                await this.db.updateData('configClient', configClient)
                instanceSelect = instancesList.filter(i => i.name == newInstanceSelect)
               instancePopup.classList.remove('show')
                let instance = await config.getInstanceList()
                let options = instance.find(i => i.name == configClient.instance_selct)
                await setStatus(options.status)
            }
        })

        instanteBTNInstance.addEventListener('click', async e => {
            let configClient = await this.db.readData('configClient')
            let instanceSelect = configClient.instance_selct
            let auth = await this.db.readData('accounts', configClient.account_selected)

            if (e.target.classList.contains('instance-select') || e.target.classList.contains('grid-icon')) {
                instancesListPopup.innerHTML = ''
                for (let instance of instancesList) {
                    if (instance.whitelistActive) {
                        instance.whitelist.map(whitelist => {
                            if (whitelist == auth?.name) {
                                if (instance.name == instanceSelect) {
                                    instancesListPopup.innerHTML += `<div id="${escapeHTML(instance.name)}" class="instance-elements active-instance">${escapeHTML(instance.name)}</div>`
                                } else {
                                    instancesListPopup.innerHTML += `<div id="${escapeHTML(instance.name)}" class="instance-elements">${escapeHTML(instance.name)}</div>`
                                }
                            }
                        })
                    } else {
                        if (instance.name == instanceSelect) {
                            instancesListPopup.innerHTML += `<div id="${escapeHTML(instance.name)}" class="instance-elements active-instance">${escapeHTML(instance.name)}</div>`
                        } else {
                            instancesListPopup.innerHTML += `<div id="${escapeHTML(instance.name)}" class="instance-elements">${escapeHTML(instance.name)}</div>`
                        }
                    }
                }

                instancePopup.classList.add('show')
            }
        })

        instanceBTN.addEventListener('click', () => {
          this.startGame()
        });

        instanceCloseBTN.addEventListener('click', () => instancePopup.classList.remove('show'));
    }

    addTooltipToElement(element, text) {
        if (!window.tooltipManager) {
            this.initializeTooltipManager();
        }
        
        element.addEventListener('mouseenter', (e) => {
            window.tooltipManager.showTooltip(element, text);
        });

        element.addEventListener('mouseleave', (e) => {
            window.tooltipManager.hideTooltip(element);
        });
        
        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.type === 'childList' && 
                    Array.from(mutation.removedNodes).some(node => 
                        node === element || (node.contains && node.contains(element))
                    )) {
                    window.tooltipManager.hideTooltip(element);
                    observer.disconnect();
                }
            }
        });
        
        if (element.parentNode) {
            observer.observe(element.parentNode, { childList: true, subtree: true });
        }
    }

    jugadorTooltip() {
        const playerOptions = document.querySelector('.player-options');
        
        if (!window.tooltipManager) {
            this.initializeTooltipManager();
        }
        
        if (playerOptions) {
            let tooltipActive = false;
            
            playerOptions.addEventListener('mouseenter', async (e) => {
                if (tooltipActive) return;
                tooltipActive = true;
                
                try {
                    const username = await getUsername();
                    if (username) {
                        window.tooltipManager.showTooltip(playerOptions, username);
                    }
                } catch (error) {
                    console.error('Error al obtener el nombre de usuario:', error);
                }
            });
            
            playerOptions.addEventListener('mouseleave', (e) => {
                tooltipActive = false;
                window.tooltipManager.hideTooltip(playerOptions);
            });
            
            playerOptions.style.pointerEvents = 'auto';
        }
    }

    initializeTooltipManager() {
        if (window.tooltipManager) return;

        window.tooltipManager = {
            activeTooltips: new Map(),
            
            showTooltip(element, text) {
                this.hideTooltip(element);
                
                const tooltip = document.createElement('div');
                tooltip.classList.add('tooltip');
                tooltip.textContent = text;
                document.body.appendChild(tooltip);
                
                const rect = element.getBoundingClientRect();
                tooltip.style.left = `${rect.right + window.scrollX + 10}px`;
                tooltip.style.top = `${rect.top + window.scrollY + rect.height / 2 - tooltip.offsetHeight / 2}px`;
                
                tooltip.style.zIndex = '10000';
                
                this.activeTooltips.set(element, tooltip);
                
                tooltip.style.opacity = '1';
            },
            
            hideTooltip(element) {
                const tooltip = this.activeTooltips.get(element);
                if (tooltip) {
                    tooltip.style.opacity = '0';
                    this.activeTooltips.delete(element);
                    
                    setTimeout(() => {
                        if (document.body.contains(tooltip)) {
                            document.body.removeChild(tooltip);
                        }
                    }, 200);
                }
            },
            
            hideAllTooltips() {
                this.activeTooltips.forEach((tooltip, element) => {
                    this.hideTooltip(element);
                });
            },
            
            cleanupOrphanedTooltips() {
                document.querySelectorAll('.tooltip').forEach(tooltip => {
                    if (!Array.from(this.activeTooltips.values()).includes(tooltip)) {
                        if (document.body.contains(tooltip)) {
                            document.body.removeChild(tooltip);
                        }
                    }
                });
            }
        };
        
        document.addEventListener('mouseleave', () => {
            window.tooltipManager.hideAllTooltips();
        });
        
        window.addEventListener('blur', () => {
            window.tooltipManager.hideAllTooltips();
        });
        
        setInterval(() => {
            window.tooltipManager.cleanupOrphanedTooltips();
        }, 5000);
        
        document.addEventListener('click', () => {
            window.tooltipManager.hideAllTooltips();
        });
        
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                window.tooltipManager.hideAllTooltips();
            }
        });
    }

    GuiElementsTooltip() {
        if (!window.tooltipManager) {
            this.initializeTooltipManager();
        }
        
        const instanceSelectButton = document.querySelector('.instance-select');
        if (instanceSelectButton) {
            this.addTooltipToElement(instanceSelectButton, "Seleccionar instancia");
        }
        
        const musicButton = document.querySelector('.music-btn');
        if (musicButton) {
            this.addDynamicTooltipToElement(musicButton, () => 
                musicButton.classList.contains('icon-speaker-on') ? 
                    "Silenciar música" : "Activar música"
            );
        }
        
        const settingsButton = document.querySelector('.settings-btn');
        if (settingsButton) {
            this.addTooltipToElement(settingsButton, "Configuración");
        }
    }

    addDynamicTooltipToElement(element, textCallback) {
        if (!window.tooltipManager) {
            this.initializeTooltipManager();
        }
        
        element.addEventListener('mouseenter', (e) => {
            const text = typeof textCallback === 'function' ? textCallback() : textCallback;
            window.tooltipManager.showTooltip(element, text);
        });

        element.addEventListener('mouseleave', (e) => {
            window.tooltipManager.hideTooltip(element);
        });
        
        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.type === 'childList' && 
                    Array.from(mutation.removedNodes).some(node => 
                        node === element || (node.contains && node.contains(element))
                    )) {
                    window.tooltipManager.hideTooltip(element);
                    observer.disconnect();
                }
            }
        });
        
        if (element.parentNode) {
            observer.observe(element.parentNode, { childList: true, subtree: true });
        }
    }

async dataPath() {
    const directory = this.config.dataDirectory;
    return `${await appdata()}/${process.platform == 'darwin' ? directory : `.${directory}`}`;
}

// Al cancelar se recarga la ventana; aquí se borra lo que quedó a medias
async cleanCancelledDownload() {
    const since = Number(localStorage.getItem('cancelledDownload'));
    if (!since) return;
    gameState.busy = true;
    try {
        removeFilesSince(await this.dataPath(), since);
        localStorage.removeItem('cancelledDownload');
    } catch (error) {
        console.error('No se pudo limpiar la descarga cancelada:', error);
    } finally {
        gameState.busy = false;
    }
}

async startGame() {
    if (gameState.busy) return;
    gameState.busy = true;
    const startedAt = Date.now();
    let launch = new Launch();
    const configClient = await this.db.readData('configClient');
    const instance = await config.getInstanceList(true); // al jugar, datos recientes
    const authenticator = await this.db.readData('accounts', configClient.account_selected);
    const options = instance.find(i => i.name == configClient.instance_selct);

    const playInstanceBTN = document.querySelector('.play-instance');
    const infoStartingBOX = document.querySelector('.info-starting-game');
    const infoStarting = document.querySelector('.info-starting-game-text');
    const progressBar = document.querySelector('.progress-bar');

    let lastProgress = { progress: 0, size: 0 };

    const opt = {
        url: options.url,
        authenticator,
        timeout: 15000,
        path: await this.dataPath(),
        instance: options.name,
        version: options.loadder.minecraft_version,
        detached: configClient.launcher_config.closeLauncher !== "close-all",
        downloadFileMultiple: configClient.launcher_config.download_multi,
        intelEnabledMac: configClient.launcher_config.intelEnabledMac,

        loader: {
            type: options.loadder.loadder_type,
            build: options.loadder.loadder_version,
            enable: options.loadder.loadder_type !== 'none'
        },

        verify: options.verify,
        ignored: [...options.ignored],
        java: { path: configClient.java_config.java_path },
        JVM_ARGS: options.jvm_args || [],
        GAME_ARGS: options.game_args || [],
        screen: {
            width: configClient.game_config.screen_size.width,
            height: configClient.game_config.screen_size.height
        },
        memory: {
            min: `${configClient.java_config.java_memory.min * 1024}M`,
            max: `${configClient.java_config.java_memory.max * 1024}M`
        }
    };

    // --- Mostrar pantalla de progreso ---
    playInstanceBTN.style.display = "none";
    infoStartingBOX.style.display = "block";
    progressBar.style.display = "";
    progressBar.value = 0;
    ipcRenderer.send('main-window-progress-load');

    const detail = document.querySelector('.info-starting-game-detail');
    const cancelButton = document.querySelector('.cancel-download-btn');
    let speed = 0;
    detail.textContent = '';
    cancelButton.style.display = '';
    cancelButton.disabled = false;
    cancelButton.onclick = () => {
        cancelButton.disabled = true;
        infoStarting.textContent = 'Cancelando...';
        // La librería no permite detener la descarga: recargar la ventana es lo que la corta
        localStorage.setItem('cancelledDownload', startedAt);
        ipcRenderer.send('main-window-progress-reset');
        ipcRenderer.send('main-window-reload');
    };

    // Terminada la descarga ya no se puede cancelar
    const endDownload = () => {
        cancelButton.style.display = 'none';
        detail.textContent = '';
    };

    // --- VINCULAR EVENTOS ---

    launch.on('speed', (bytesPerSecond) => speed = bytesPerSecond);
    launch.on('estimated', (seconds) => detail.textContent = describeDownload(speed, seconds));

    // El parcheado del cargador lanza otro proceso que no se puede cortar
    launch.on('patch', endDownload);

    launch.on('progress', (progress, size) => {
        if (!size || size <= 0) return;
        const percent = Math.min(((progress / size) * 100).toFixed(0), 100);
        lastProgress = { progress, size };
        infoStarting.innerHTML = `Descargando ${percent}%`;
        ipcRenderer.send('main-window-progress', { progress, size });
        progressBar.value = progress;
        progressBar.max = size;
    });

    launch.on('check', (progress, size) => {
        if (!size || size <= 0) return;
        const percent = Math.min(((progress / size) * 100).toFixed(0), 100);
        detail.textContent = '';
        infoStarting.innerHTML = `Verificación ${percent}%`;
        ipcRenderer.send('main-window-progress', { progress, size });
        progressBar.value = progress;
        progressBar.max = size;
    });

    let launched = false;

    launch.on('data', (e) => {
        launched = true;
        snow.setGameRunning(true);
        endDownload();
        progressBar.style.display = "none";
        if (configClient.launcher_config.closeLauncher === 'close-launcher') {
            ipcRenderer.send("main-window-hide");
        }
        new logger('Minecraft', '#36b030');
        infoStarting.innerHTML = `Empezando...`;
        console.log(e);
    });

    launch.on('close', (code) => {
        snow.setGameRunning(false);
        gameState.busy = false;
        if (configClient.launcher_config.closeLauncher === 'close-launcher') {
            ipcRenderer.send("main-window-show");
        }
        ipcRenderer.send('main-window-progress-reset');
        infoStartingBOX.style.display = "none";
        playInstanceBTN.style.display = "flex";
        infoStarting.innerHTML = `Verificación`;
        new logger(pkg.name, '#7289da');
        console.log('Close');
    });

    // --- MANEJO DE ERRORES ---
    // La librería avisa de cada archivo que falla y sigue descargando los demás:
    // aquí solo se anota, y se decide qué mostrar cuando ha terminado
    let firstError = null;
    launch.on('error', (err) => {
        firstError ??= err;
        console.warn(err);
    });

    const showFailure = (err) => {
        const msg = String(err?.message || err?.error || '');
        const isNetworkError =
            msg.includes('ERR_CONNECTION_RESET') ||
            msg.includes('network error') ||
            msg.includes('The user aborted a request') ||
            msg.includes('ECONNRESET');

        snow.setGameRunning(false);
        gameState.busy = false;
        endDownload();
        ipcRenderer.send('main-window-progress-reset');

        if (isNetworkError) {
            console.warn('[OJOLAND-Launcher]: Descarga interrumpida por red.');
            infoStarting.innerHTML = `Descarga interrumpida. Pulsa "Jugar" para reanudar.`;

            // 🔹 Detener y limpiar UI
            infoStartingBOX.style.display = "block";
            playInstanceBTN.style.display = "flex";
            progressBar.style.display = "none";

            // No relanzamos automáticamente — dejamos que el usuario pulse "Iniciar"
            return;
        }

        // 🔸 Otros errores críticos
        let popupError = new popup();
        popupError.openPopup({
            title: 'Error al iniciar el juego',
            content: msg || 'Error desconocido',
            color: 'red',
            options: true
        });

        if (configClient.launcher_config.closeLauncher === 'close-launcher') {
            ipcRenderer.send("main-window-show");
        }

        infoStartingBOX.style.display = "none";
        playInstanceBTN.style.display = "flex";
        infoStarting.innerHTML = `Verificación`;
        new logger(pkg.name, '#7289da');
        console.error(err);
    };

    // --- LANZAR EL PROCESO ---
    // Launch() no espera a start(), que es quien descarga y abre el juego: hay que engancharse a él
    let started = false;
    const start = launch.start.bind(launch);
    launch.start = () => {
        started = true;
        return start().then(
            () => { if (!launched) showFailure(firstError); },
            (error) => showFailure(firstError ?? error)
        );
    };

    // Si Launch() rechaza las opciones, start() no llega a ejecutarse
    launch.Launch(opt).then(
        () => { if (!started) showFailure(firstError); },
        showFailure
    );
}


    getdate(e) {
        let date = new Date(e)
        let year = date.getFullYear()
        let month = date.getMonth() + 1
        let day = date.getDate()
        let allMonth = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
        return { year: year, month: allMonth[month - 1], day: day }
    }

}
export default Home;