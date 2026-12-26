"use strict";
const { shell } = require("electron");

// Impide que una ventana con acceso a Node cargue una web externa
function blockNavigation(window) {
    const openOutside = url => {
        if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    };

    window.webContents.on('will-navigate', (event, url) => {
        event.preventDefault();
        openOutside(url);
    });

    window.webContents.setWindowOpenHandler(({ url }) => {
        openOutside(url);
        return { action: 'deny' };
    });
}

module.exports = blockNavigation;
