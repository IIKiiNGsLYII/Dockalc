const { app, BrowserWindow, shell, ipcMain, screen, Tray, Menu, globalShortcut, nativeImage, dialog } = require('electron');
const fs = require('fs');
const path = require('path');

// Only one copy of Dockalc may run. A second launch (taskbar, Start menu,
// keyboard calculator key) just brings the open window to the front.
if (!app.requestSingleInstanceLock()) {
    app.quit();
} else {
    let mainWindow = null;
    let boundsBeforeCompact = null;

    const NORMAL_MIN = { width: 360, height: 500 };
    const COMPACT_MIN = { width: 340, height: 480 };
    const TITLE_BAR_HEIGHT = 32;

    const backupPath = () => path.join(app.getPath('userData'), 'dockalc-backup.json');

    // ---- Remember window size and position between launches -------------
    // { normal: bounds, compact: bounds | null, maximized: bool }
    const statePath = () => path.join(app.getPath('userData'), 'window-state.json');
    let windowState = { normal: null, compact: null, maximized: false };
    let saveTimer = null;

    function isValidBounds(b) {
        if (!b || ![b.x, b.y, b.width, b.height].every(Number.isFinite)) return false;
        // Must overlap a connected screen, so a window from an unplugged monitor isn't lost off-screen.
        return screen.getAllDisplays().some(({ workArea: a }) =>
            b.x + 80 <= a.x + a.width && b.x + b.width - 80 >= a.x && b.y >= a.y - 20 && b.y + 40 <= a.y + a.height
        );
    }

    function loadWindowState() {
        try {
            const parsed = JSON.parse(fs.readFileSync(statePath(), 'utf8'));
            windowState = {
                normal: isValidBounds(parsed.normal) ? parsed.normal : null,
                compact: isValidBounds(parsed.compact) ? parsed.compact : null,
                maximized: parsed.maximized === true,
            };
        } catch {
            // first launch or unreadable file: use defaults
        }
    }

    function captureWindowState() {
        if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isMinimized()) return;
        if (boundsBeforeCompact) {
            if (!mainWindow.isMaximized()) windowState.compact = mainWindow.getBounds();
            windowState.normal = boundsBeforeCompact;
        } else {
            windowState.normal = mainWindow.getNormalBounds();
            windowState.maximized = mainWindow.isMaximized();
        }
    }

    function saveWindowStateNow() {
        captureWindowState();
        try {
            fs.writeFileSync(statePath(), JSON.stringify(windowState));
        } catch (err) {
            console.warn('Dockalc window state not saved:', err);
        }
    }

    function scheduleWindowStateSave() {
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
            saveTimer = null;
            saveWindowStateNow();
        }, 500);
    }

    function showMainWindow() {
        if (!mainWindow) return;
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
    }

    function createWindow() {
        loadWindowState();
        const startBounds = windowState.normal || { width: 1000, height: 700 };
        mainWindow = new BrowserWindow({
            ...startBounds,
            minWidth: NORMAL_MIN.width,
            minHeight: NORMAL_MIN.height,
            backgroundColor: '#222226',
            autoHideMenuBar: true,
            // Draw our own title strip (like Windows Calculator) so the theme runs edge to edge.
            // Windows/Linux keep native min/max/close buttons via the overlay; macOS keeps its traffic lights.
            titleBarStyle: 'hidden',
            ...(process.platform === 'darwin'
                ? { trafficLightPosition: { x: 12, y: 10 } }
                : { titleBarOverlay: { color: '#222226', symbolColor: '#F4F4F5', height: TITLE_BAR_HEIGHT } }),
            icon: path.join(__dirname, '../dist/Dockalc_Icon.png'),
            webPreferences: {
                preload: path.join(__dirname, 'preload.cjs'),
                contextIsolation: true,
                nodeIntegration: false,
                sandbox: true,
            },
        });

        if (windowState.maximized) mainWindow.maximize();
        for (const evt of ['resize', 'move', 'maximize', 'unmaximize']) {
            mainWindow.on(evt, scheduleWindowStateSave);
        }
        mainWindow.on('close', () => {
            if (saveTimer) clearTimeout(saveTimer);
            saveWindowStateNow();
        });

        // Dev mode: load the Vite server. Otherwise load the built files.
        const devUrl = process.env.VITE_DEV_SERVER_URL;
        if (devUrl) {
            mainWindow.loadURL(devUrl);
        } else {
            mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
        }

        // Open external links (e.g. the donate link) in the user's browser
        mainWindow.webContents.setWindowOpenHandler(({ url }) => {
            if (url.startsWith('https://')) {
                shell.openExternal(url);
            }
            return { action: 'deny' };
        });

        // Never let the window navigate away from the calculator (e.g. a dropped link).
        mainWindow.webContents.on('will-navigate', (event, url) => {
            if (url !== mainWindow.webContents.getURL()) event.preventDefault();
        });

        mainWindow.on('closed', () => {
            mainWindow = null;
            boundsBeforeCompact = null;
        });
    }

    // ---- Window controls requested by the page --------------------------

    ipcMain.on('window:set-always-on-top', (event, on) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (!win) return;
        // 'floating' keeps it above normal app windows on macOS; Windows ignores the level.
        win.setAlwaysOnTop(Boolean(on), 'floating');
        if (process.platform === 'darwin') {
            win.setVisibleOnAllWorkspaces(Boolean(on), { visibleOnFullScreen: true });
        }
    });

    ipcMain.on('window:set-opacity', (event, value) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (!win) return;
        const n = Number(value);
        win.setOpacity(Number.isFinite(n) ? Math.min(Math.max(n, 0.3), 1) : 1);
    });

    // The page tells us its theme colors so the title bar buttons match.
    const isColor = (c) => typeof c === 'string' && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(c);
    ipcMain.on('window:set-titlebar', (event, color, symbolColor) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (!win || !isColor(color) || !isColor(symbolColor)) return;
        try {
            if (process.platform !== 'darwin') {
                win.setTitleBarOverlay({ color, symbolColor, height: TITLE_BAR_HEIGHT });
            }
            win.setBackgroundColor(color);
        } catch (err) {
            console.warn('Dockalc title bar color not applied:', err);
        }
    });

    // The page reports the smallest size its layout fits in; grow the window if it's smaller.
    ipcMain.on('window:set-min-size', (event, w, h) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (!win || !Number.isFinite(w) || !Number.isFinite(h)) return;
        const minW = Math.min(Math.max(Math.round(w), 300), 2000);
        const minH = Math.min(Math.max(Math.round(h), 400), 1600);
        win.setMinimumSize(minW, minH);
        if (win.isMaximized() || win.isFullScreen()) return;
        const b = win.getBounds();
        if (b.width < minW || b.height < minH) {
            win.setSize(Math.max(b.width, minW), Math.max(b.height, minH), true);
        }
    });

    // Resize to an exact outer size (compact minimum, or the user's saved favorite size).
    ipcMain.on('window:set-size', (event, w, h) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (!win || !Number.isFinite(w) || !Number.isFinite(h)) return;
        if (win.isMaximized()) win.unmaximize();
        if (win.isFullScreen()) win.setFullScreen(false);
        const [minW, minH] = win.getMinimumSize();
        const area = screen.getDisplayMatching(win.getBounds()).workArea;
        const width = Math.min(Math.max(Math.round(w), minW), area.width);
        const height = Math.min(Math.max(Math.round(h), minH), area.height);
        win.setSize(width, height, true);
    });

    ipcMain.on('window:set-compact', (event, on) => {
        const win = BrowserWindow.fromWebContents(event.sender);
        if (!win) return;
        if (on) {
            if (boundsBeforeCompact) return; // already compact
            if (win.isMaximized()) win.unmaximize();
            if (win.isFullScreen()) win.setFullScreen(false);
            boundsBeforeCompact = win.getBounds();
            win.setMinimumSize(COMPACT_MIN.width, COMPACT_MIN.height);
            // The renderer then shrinks the window to compact mode's minimum size (window:set-size).
        } else {
            win.setMinimumSize(NORMAL_MIN.width, NORMAL_MIN.height);
            if (boundsBeforeCompact) {
                if (!win.isMaximized()) windowState.compact = win.getBounds();
                win.setBounds(boundsBeforeCompact, true);
                boundsBeforeCompact = null;
            }
        }
    });

    // ---- Backup of settings, stats and achievements ---------------------
    // Saved in the app's data folder, which installers and updates leave alone.

    ipcMain.handle('backup:read', async () => {
        try {
            return await fs.promises.readFile(backupPath(), 'utf8');
        } catch {
            return null;
        }
    });

    // Writes run one at a time so two saves never share the temp file; a burst keeps only the newest.
    let backupBusy = false;
    let backupNext = null;
    async function flushBackup() {
        if (backupBusy) return;
        backupBusy = true;
        while (backupNext !== null) {
            const json = backupNext;
            backupNext = null;
            try {
                const target = backupPath();
                const tmp = `${target}.tmp`;
                await fs.promises.writeFile(tmp, json, 'utf8');
                await fs.promises.rename(tmp, target);
            } catch (err) {
                console.warn('Dockalc backup failed:', err);
            }
        }
        backupBusy = false;
    }

    ipcMain.on('backup:write', (_event, json) => {
        if (typeof json !== 'string' || json.length > 20 * 1024 * 1024) return;
        try {
            JSON.parse(json);
        } catch {
            return;
        }
        backupNext = json;
        void flushBackup();
    });

    // ---- App lifecycle --------------------------------------------------

    app.on('second-instance', () => {
        if (mainWindow) showMainWindow();
        else if (app.isReady()) createWindow();
    });

    // ---- Auto-update from GitHub Releases ---------------------------------
    // Windows downloads new versions in the background and asks before restarting.
    // macOS can't self-install unsigned apps, so it offers the download page instead.
    const RELEASES_URL = 'https://github.com/IIKiiNGsLYII/Dockalc/releases/latest';
    let autoUpdater = null;
    let manualCheck = false;

    const box = (opts) => (mainWindow ? dialog.showMessageBox(mainWindow, opts) : dialog.showMessageBox(opts));

    function setupAutoUpdate() {
        if (!app.isPackaged) return;
        try {
            ({ autoUpdater } = require('electron-updater'));
        } catch (err) {
            console.warn('Dockalc auto-update unavailable:', err);
            return;
        }
        autoUpdater.autoDownload = process.platform === 'win32';
        autoUpdater.autoInstallOnAppQuit = true;
        autoUpdater.on('update-available', async (info) => {
            if (process.platform === 'win32') return; // downloading; we ask once it's ready
            const { response } = await box({
                type: 'info',
                buttons: ['Open download page', 'Later'],
                defaultId: 0,
                cancelId: 1,
                message: `Dockalc ${info.version} is available`,
                detail: 'Download the new version from the Releases page.',
            });
            if (response === 0) shell.openExternal(RELEASES_URL);
        });
        autoUpdater.on('update-not-available', () => {
            if (manualCheck) box({ type: 'info', message: `Dockalc ${app.getVersion()} is up to date.` });
            manualCheck = false;
        });
        autoUpdater.on('update-downloaded', async (info) => {
            const { response } = await box({
                type: 'info',
                buttons: ['Restart now', 'Later'],
                defaultId: 0,
                cancelId: 1,
                message: `Dockalc ${info.version} is ready to install`,
                detail: 'Restart now, or it installs the next time you quit Dockalc.',
            });
            if (response === 0) autoUpdater.quitAndInstall();
        });
        autoUpdater.on('error', (err) => {
            console.warn('Dockalc update check failed:', err);
            if (manualCheck) box({ type: 'warning', message: 'Could not check for updates. Try again later.' });
            manualCheck = false;
        });
        const check = () => autoUpdater.checkForUpdates().catch(() => {});
        setTimeout(check, 10 * 1000);
        setInterval(check, 6 * 60 * 60 * 1000);
    }

    function checkForUpdatesNow() {
        if (!autoUpdater) {
            shell.openExternal(RELEASES_URL);
            return;
        }
        manualCheck = true;
        autoUpdater.checkForUpdates().catch(() => {});
    }

    // ---- Tray icon and global hotkey ---------------------------------------
    // Ctrl+Alt+D (Cmd+Alt+D on Mac) shows Dockalc from any app, or hides it if it's already in front.
    const TOGGLE_HOTKEY = 'CommandOrControl+Alt+D';
    let tray = null;

    function toggleMainWindow() {
        if (!mainWindow) return createWindow();
        if (mainWindow.isVisible() && mainWindow.isFocused() && !mainWindow.isMinimized()) mainWindow.hide();
        else showMainWindow();
    }

    function createTray() {
        const icon = nativeImage.createFromPath(path.join(__dirname, '../dist/Dockalc_Icon.png')).resize({ width: 16, height: 16 });
        tray = new Tray(icon);
        tray.setToolTip('Dockalc (Ctrl+Alt+D)');
        tray.setContextMenu(
            Menu.buildFromTemplate([
                { label: 'Show / Hide Dockalc', accelerator: TOGGLE_HOTKEY, click: toggleMainWindow },
                { label: 'Check for updates…', click: checkForUpdatesNow },
                { type: 'separator' },
                { label: 'Quit Dockalc', click: () => app.quit() },
            ])
        );
        tray.on('click', toggleMainWindow);
    }

    app.whenReady().then(() => {
        createWindow();
        setupAutoUpdate();
        try {
            createTray();
        } catch (err) {
            console.warn('Dockalc tray icon not created:', err);
        }
        // Another app may already own the shortcut; Dockalc still works without it.
        if (!globalShortcut.register(TOGGLE_HOTKEY, toggleMainWindow)) {
            console.warn(`Dockalc hotkey ${TOGGLE_HOTKEY} is in use by another app`);
        }
        app.on('activate', () => {
            if (BrowserWindow.getAllWindows().length === 0) createWindow();
            else showMainWindow();
        });
    });

    app.on('will-quit', () => globalShortcut.unregisterAll());

    app.on('window-all-closed', () => {
        if (process.platform !== 'darwin') app.quit();
    });
}
