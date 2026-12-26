/**
 * @author Luuxis
 * @license CC-BY-NC 4.0 - https://creativecommons.org/licenses/by-nc/4.0
 */

const { ipcRenderer } = require('electron');
import { sanitizeHTML } from './sanitize.js';

export default class popup {
    constructor() {
        this.popup = document.querySelector('.popup');
        this.popupTitle = document.querySelector('.popup-title');
        this.popupContent = document.querySelector('.popup-content');
        this.popupOptions = document.querySelector('.popup-options');
        this.popupButton = document.querySelector('.popup-button');
        this.okButton = document.getElementById('okButton');
        this.cancelButton = document.getElementById('cancelButton');
        this.acceptButton = document.getElementById('acceptButton');
    }

    openPopup(info) {
        this.popup.style.display = 'flex';
        if (info.background == false) this.popup.style.background = 'none';
        else this.popup.style.background = '#000000b3'
        this.popupTitle.innerHTML = sanitizeHTML(info.title);
        this.popupContent.style.color = info.color ? info.color : '#e21212';
        this.popupContent.innerHTML = sanitizeHTML(info.content);

        if (info.options) {
            this.popupOptions.style.display = 'flex';
            this.okButton.style.display = 'flex';
            this.cancelButton.style.display = 'none';
            this.acceptButton.style.display = 'none';

            // onclick sustituye el manejador anterior en vez de acumularlos
            this.okButton.onclick = () => {
                if (info.exit) return ipcRenderer.send('main-window-close');
                this.closePopup();
                info.callback?.();
            };
        } else {
            this.popupOptions.style.display = 'none';
        }
    }

    openDialog(info) {
        this.popup.style.display = 'flex';
        if (info.background == false) this.popup.style.background = 'none';
        else this.popup.style.background = '#000000b3'
        this.popupTitle.innerHTML = sanitizeHTML(info.title);
        this.popupContent.style.color = info.color ? info.color : '#fc9f9f';
        this.popupContent.innerHTML = sanitizeHTML(info.content);

        if (info.options) {
            this.popupOptions.style.display = 'flex';
            this.okButton.style.display = 'none';
            this.cancelButton.style.display = 'flex';
            this.acceptButton.style.display = 'flex';
            this.cancelButton.style.order = '2';
            this.acceptButton.style.order = '1';
        }
        this.cancelButton.onclick = () => {
            this.closePopup();
            info.callback('cancel');
        };

        this.acceptButton.onclick = () => {
            this.closePopup();
            info.callback('accept');
        };
    }

    closePopup() {
        this.popup.style.display = 'none';
        this.popupTitle.innerHTML = '';
        this.popupContent.innerHTML = '';
        this.popupOptions.style.display = 'none';
    }
}