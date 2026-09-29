const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    webPreferences: { offscreen: true }
  });

  const imgPath = path.join(__dirname, 'assets', 'mascot', 'figma_embedded_3.png');
  const b64 = fs.readFileSync(imgPath).toString('base64');

  const html = `
    <!DOCTYPE html>
    <html>
    <body>
      <img id="src" src="data:image/png;base64,${b64}" />
      <canvas id="c0" width="275" height="216"></canvas>
      <canvas id="c2" width="234" height="315"></canvas>
    </body>
    </html>
  `;
  const htmlPath = path.join(__dirname, 'design', 'crop_temp.html');
  fs.writeFileSync(htmlPath, html);

  await win.loadURL(`file://${htmlPath.replace(/\\/g, '/')}`);

  const results = await win.webContents.executeJavaScript(`
    new Promise((resolve) => {
      const img = document.getElementById('src');
      img.onload = () => {
        // Crop 1: pattern0 / pattern1 (peeking mascot)
        const c0 = document.getElementById('c0');
        const ctx0 = c0.getContext('2d');
        ctx0.drawImage(img, 401.37, 623.3, 275.2, 215.8, 0, 0, 275, 216);
        const data0 = c0.toDataURL('image/png');

        // Crop 2: pattern2 (saved mascot)
        const c2 = document.getElementById('c2');
        const ctx2 = c2.getContext('2d');
        ctx2.drawImage(img, 765.9, 579.0, 233.7, 315.1, 0, 0, 234, 315);
        const data2 = c2.toDataURL('image/png');

        resolve({ data0, data2 });
      };
      if (img.complete) img.onload();
    });
  `);

  const saveBase64 = (dataUrl, filename) => {
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(path.join(__dirname, 'assets', 'mascot', filename), Buffer.from(base64Data, 'base64'));
    console.log('Saved', filename);
  };

  saveBase64(results.data0, 'spotlight_mascot_peeking.png');
  saveBase64(results.data2, 'spotlight_mascot_saved.png');

  app.quit();
});
