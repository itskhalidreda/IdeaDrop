const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 820,
    height: 920,
    show: false,
    webPreferences: {
      offscreen: true
    }
  });

  const svgPath = path.join(__dirname, 'design', 'user_request_complete.svg');
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { margin: 0; background: #FAF7F5; display: flex; justify-content: center; align-items: flex-start; padding: 10px; }
      </style>
    </head>
    <body>
      <img src="file://${svgPath.replace(/\\/g, '/')}" width="784" height="884" />
    </body>
    </html>
  `;
  const htmlPath = path.join(__dirname, 'design', 'render_temp.html');
  fs.writeFileSync(htmlPath, htmlContent);

  await win.loadURL(`file://${htmlPath.replace(/\\/g, '/')}`);
  // Give it a moment to render image and fonts
  setTimeout(async () => {
    const image = await win.capturePage({ x: 0, y: 0, width: 820, height: 920 });
    const outPng = path.join(__dirname, 'design', 'user_request_rendered.png');
    fs.writeFileSync(outPng, image.toPNG());
    console.log('Saved rendered SVG screenshot:', outPng);
    app.quit();
  }, 1000);
});
