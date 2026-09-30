const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const electronBin = path.join(__dirname, 'node_modules', '.bin', 'electron.cmd');
const electronModule = path.join(__dirname, 'node_modules', 'electron');

if (fs.existsSync(electronBin) || fs.existsSync(electronModule)) {
  console.log('\n======================================================');
  console.log('  ✨ Launching IdeaDrop Native Electron Desktop App...');
  console.log('  📌 Global Quick Capture: Ctrl + Shift + Space');
  console.log('======================================================\n');
  
  const electronExe = path.join(__dirname, 'node_modules', 'electron', 'dist', 'electron.exe');
  const targetBin = fs.existsSync(electronExe) ? electronExe : electronBin;
  const child = spawn(targetBin, ['.'], { stdio: 'inherit', shell: !fs.existsSync(electronExe) });
  child.on('close', (code) => process.exit(code));
} else {
  // Check if electron is installed globally
  exec('electron -v', (err) => {
    if (!err) {
      console.log('\n======================================================');
      console.log('  ✨ Launching IdeaDrop via Electron Desktop...');
      console.log('  📌 Global Quick Capture: Ctrl + Shift + Space');
      console.log('======================================================\n');
      const child = spawn('electron', ['.'], { stdio: 'inherit', shell: true });
      child.on('close', (code) => process.exit(code));
    } else {
      console.log('\n======================================================');
      console.log('  ✨ Launching IdeaDrop Desktop Window...');
      console.log('  💡 Run "npm install" to enable full Electron & global Ctrl+Shift+Space');
      console.log('======================================================\n');
      
      const filePath = path.resolve(__dirname, 'src', 'index.html');
      const edgeAppCmd = `start msedge --app="file:///${filePath.replace(/\\/g, '/')}" --window-size=1280,820`;
      
      exec(edgeAppCmd, (edgeErr) => {
        if (edgeErr) {
          exec(`start chrome --app="file:///${filePath.replace(/\\/g, '/')}" --window-size=1280,820`, (chromeErr) => {
            if (chromeErr) {
              exec(`start file:///${filePath.replace(/\\/g, '/')}`);
            }
          });
        }
      });
    }
  });
}
