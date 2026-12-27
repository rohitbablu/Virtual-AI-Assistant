
const {
    app,
    BrowserWindow,
    ipcMain,
    session,
    shell
} = require('electron')

const { spawn, execFile } = require('child_process')
const path = require('path')
const fs = require('fs')

let mainWindow

// Only these applications are allowed.
const apps = {
    whatsapp: {
        protocol: 'whatsapp://',
        process: 'WhatsApp.exe'
    },

    spotify: {
        protocol: 'spotify:',
        process: 'Spotify.exe'
    },

    vscode: {
        executable: [
            path.join(
                process.env.LOCALAPPDATA || '',
                'Programs',
                'Microsoft VS Code',
                'Code.exe'
            ),
            path.join(
                process.env.ProgramFiles || 'C:\\Program Files',
                'Microsoft VS Code',
                'Code.exe'
            )
        ],
        process: 'Code.exe'
    },

    chrome: {
        executable: [
            path.join(
                process.env.ProgramFiles || 'C:\\Program Files',
                'Google',
                'Chrome',
                'Application',
                'chrome.exe'
            ),
            path.join(
                process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
                'Google',
                'Chrome',
                'Application',
                'chrome.exe'
            ),
            path.join(
                process.env.LOCALAPPDATA || '',
                'Google',
                'Chrome',
                'Application',
                'chrome.exe'
            )
        ],
        process: 'chrome.exe'
    },

    notepad: {
        executable: 'notepad.exe',
        process: 'notepad.exe'
    },

    calculator: {
        executable: 'calc.exe',
        process: 'CalculatorApp.exe'
    }
}

// Find installed application executable.
function findExecutable(config) {
    if (typeof config.executable === 'string') {
        return config.executable
    }

    return config.executable.find(executable =>
        fs.existsSync(executable)
    )
}

// Open application.
async function openApp(appName) {
    const config = apps[appName]

    if (!config) {
        return {
            success: false,
            message: 'Application is not allowed.'
        }
    }

    try {
        if (config.protocol) {
            await shell.openExternal(config.protocol)
        } else {
            const executable = findExecutable(config)

            if (!executable) {
                return {
                    success: false,
                    message: `${appName} is not installed at the expected location.`
                }
            }

            const child = spawn(executable, [], {
                detached: true,
                stdio: 'ignore',
                windowsHide: true
            })

            child.on('error', error => {
                console.error('Application launch error:', error)
            })

            child.unref()
        }

        return {
            success: true,
            message: `${appName} opened successfully.`
        }

    } catch (error) {
        console.error('Open app error:', error)

        return {
            success: false,
            message: error.message
        }
    }
}

// Close application.
function closeApp(appName) {
    const config = apps[appName]

    if (!config) {
        return {
            success: false,
            message: 'Application is not allowed.'
        }
    }

    return new Promise(resolve => {
        execFile(
            'taskkill',
            ['/IM', config.process, '/T'],
            (error) => {
                if (error) {
                    resolve({
                        success: false,
                        message: `${appName} is not running or could not be closed.`
                    })
                } else {
                    resolve({
                        success: true,
                        message: `${appName} closed successfully.`
                    })
                }
            }
        )
    })
}

// Check that IPC requests come from the application window.
function isTrustedSender(event) {
    const senderUrl = event.senderFrame?.url || ''

    return (
        senderUrl.startsWith('http://localhost:5173/') ||
        senderUrl === 'http://localhost:5173' ||
        senderUrl.startsWith('file://')
    )
}

// Secure IPC handlers.
ipcMain.handle('apps:open', async (event, appName) => {
    if (!isTrustedSender(event)) {
        return {
            success: false,
            message: 'Unauthorized request.'
        }
    }

    return openApp(appName)
})

ipcMain.handle('apps:close', async (event, appName) => {
    if (!isTrustedSender(event)) {
        return {
            success: false,
            message: 'Unauthorized request.'
        }
    }

    return closeApp(appName)
})

// Create application window.
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,

        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false
        }
    })

    // Open DevTools only during development.
    if (!app.isPackaged) {
        mainWindow.webContents.openDevTools()
    }

    if (app.isPackaged) {
        mainWindow.loadFile(
            path.join(__dirname, '../dist/index.html')
        )
    } else {
        mainWindow.loadURL('http://localhost:5173')
    }

    mainWindow.on('closed', () => {
        mainWindow = null
    })
}

// Application ready.
app.whenReady().then(() => {

    // Allow microphone permission requests in Electron.
    session.defaultSession.setPermissionRequestHandler(
        (webContents, permission, callback) => {
            if (permission === 'media') {
                callback(true)
            } else {
                callback(false)
            }
        }
    )

    // Allow microphone permission checks.
    session.defaultSession.setPermissionCheckHandler(
        (webContents, permission) => {
            return permission === 'media'
        }
    )

    createWindow()

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow()
        }
    })
})

// Close application on all windows closed.
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})
