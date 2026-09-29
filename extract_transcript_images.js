const fs = require('fs');
const readline = require('readline');
const path = require('path');

const transcriptPath = 'C:\\Users\\itskh\\.gemini\\antigravity\\brain\\318ebff8-5fa2-4201-9f0d-8b18a8bfa112\\.system_generated\\logs\\transcript_full.jsonl';

const rl = readline.createInterface({
  input: fs.createReadStream(transcriptPath),
  crlfDelay: Infinity
});

let imageIndex = 0;

rl.on('line', (line) => {
  if (!line || !line.includes('data:image/')) return;
  
  // Find all data:image/png;base64,...
  const regex = /data:image\/([a-zA-Z]+);base64,([A-Za-z0-9+/=]+)/g;
  let m;
  while ((m = regex.exec(line)) !== null) {
    const ext = m[1];
    const b64 = m[2];
    if (b64.length > 500) { // only actual images
      imageIndex++;
      const buf = Buffer.from(b64, 'base64');
      const outPath = path.join(__dirname, 'assets', 'mascot', `figma_embedded_${imageIndex}.${ext}`);
      fs.writeFileSync(outPath, buf);
      console.log(`Extracted image ${imageIndex}: ${outPath} (${buf.length} bytes)`);
    }
  }
});

rl.on('close', () => {
  console.log(`Finished extraction. Total images: ${imageIndex}`);
});
