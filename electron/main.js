const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');
const net = require('net');

let mainWindow;
let pythonProcess;

// Check if Vite dev server is running
function isViteDevRunning() {
  return new Promise((resolve) => {
    const client = new net.Socket();
    client.setTimeout(500);
    client.once('connect', () => {
      client.destroy();
      resolve(true);
    });
    client.once('error', () => resolve(false));
    client.once('timeout', () => {
      client.destroy();
      resolve(false);
    });
    client.connect(5173, '127.0.0.1');
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: true,
      contextIsolation: false // Simplifies IPC for this specific structured app
    },
    autoHideMenuBar: true
  });

  // Auto-detect: use Vite dev server if running, otherwise load built files
  const useDevServer = await isViteDevRunning();
  
  if (useDevServer) {
    console.log("Vite dev server detected — loading from localhost:5173");
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    console.log("Loading production build from dist/");
    mainWindow.loadFile(path.join(__dirname, 'renderer', 'dist', 'index.html'));
  }

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

function startBackend() {
  // Start the FastAPI backend
  console.log("Starting Python FastAPI backend...");
  pythonProcess = spawn('uvicorn', ['backend.main:socket_app', '--host', '127.0.0.1', '--port', '8000'], {
    cwd: path.join(__dirname, '..') // root dir
  });

  pythonProcess.stdout.on('data', (data) => {
    console.log(`[Backend]: ${data.toString()}`);
  });

  pythonProcess.stderr.on('data', (data) => {
    console.error(`[Backend ERR]: ${data.toString()}`);
  });

  pythonProcess.on('close', (code) => {
    console.log(`Backend process exited with code ${code}`);
  });
}

function waitForBackend(callback) {
  let attempts = 0;
  const maxAttempts = 20;

  const check = () => {
    attempts++;
    http.get('http://127.0.0.1:8000/api/health', (res) => {
      if (res.statusCode === 200) {
        console.log("Backend is ready.");
        callback();
      } else {
        retry();
      }
    }).on('error', () => {
      retry();
    });
  };

  const retry = () => {
    if (attempts >= maxAttempts) {
      console.error("Backend failed to start within the expected time.");
      // Could show an error dialog here
      callback(); // Try to start anyway or fail gracefully
    } else {
      setTimeout(check, 1000);
    }
  };

  check();
}

app.whenReady().then(() => {
  startBackend();
  waitForBackend(() => {
    createWindow();
  });

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
  // Ensure the python backend is killed when the app is closed
  if (pythonProcess) {
    pythonProcess.kill();
  }
});
