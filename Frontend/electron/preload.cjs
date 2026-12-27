
const { contextBridge, ipcRenderer } = require('electron')

const allowedApps = [
    'whatsapp',
    'spotify',
    'vscode',
    'chrome',
    'notepad',
    'calculator'
]

contextBridge.exposeInMainWorld('jarvisApps', {
    open: async (appName) => {
        try {
            if (!allowedApps.includes(appName)) {
                throw new Error('Application is not allowed.')
            }

            return await ipcRenderer.invoke('apps:open', appName)

        } catch (error) {
            console.error('Open application error:', error.message)

            return {
                success: false,
                message: error.message
            }
        }
    },

    close: async (appName) => {
        try {
            if (!allowedApps.includes(appName)) {
                throw new Error('Application is not allowed.')
            }

            return await ipcRenderer.invoke('apps:close', appName)

        } catch (error) {
            console.error('Close application error:', error.message)

            return {
                success: false,
                message: error.message
            }
        }
    }
})
