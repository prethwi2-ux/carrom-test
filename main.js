const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 1000,
        height: 800,
        backgroundColor: '#0d0f14',
        frame: false, // Custom frameless window
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false // Simplifies IPC for this educational demo
        },
        show: false,
        alwaysOnTop: false
    });

    mainWindow.loadFile('index.html');

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // IPC Handlers for window control
    ipcMain.on('window-close', () => app.quit());
    ipcMain.on('window-minimize', () => mainWindow.minimize());
    ipcMain.on('set-always-on-top', (event, flag) => {
        mainWindow.setAlwaysOnTop(flag);
    });
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});
