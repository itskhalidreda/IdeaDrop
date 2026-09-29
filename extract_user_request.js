const fs = require('fs');
const readline = require('readline');
const path = require('path');

const transcriptPath = 'C:\\Users\\itskh\\.gemini\\antigravity\\brain\\303f235e-3382-4d94-8d46-f4563fe3a5fe\\.system_generated\\logs\\transcript_full.jsonl';

const rl = readline.createInterface({
  input: fs.createReadStream(transcriptPath),
  crlfDelay: Infinity
});

let lineIndex = 0;
rl.on('line', (line) => {
  if (lineIndex === 0) {
    try {
      const obj = JSON.parse(line);
      const content = obj.content;
      console.log('Line 0 content length:', content.length);
      const startTag = '<svg';
      const idx = content.indexOf(startTag);
      const endTag = '</svg>';
      const endIdx = content.indexOf(endTag, idx);
      if (idx !== -1 && endIdx !== -1) {
        const svg = content.substring(idx, endIdx + endTag.length);
        const outSvg = path.join(__dirname, 'design', 'user_request.svg');
        fs.writeFileSync(outSvg, svg);
        console.log(`Saved user_request.svg successfully (${svg.length} bytes) to ${outSvg}`);

        // Extract embedded images
        const imgRegex = /<image\s+id="([^"]+)"[^>]*xlink:href="data:image\/png;base64,([^"]+)"/g;
        let m;
        let imgCount = 0;
        while ((m = imgRegex.exec(svg)) !== null) {
          const id = m[1];
          const b64 = m[2];
          const buf = Buffer.from(b64, 'base64');
          const outImg = path.join(__dirname, 'design', `user_request_${id}.png`);
          fs.writeFileSync(outImg, buf);
          console.log(`Saved embedded image ${id} (${buf.length} bytes) to ${outImg}`);
          imgCount++;
        }
        console.log(`Extracted ${imgCount} images.`);
      } else {
        console.log('SVG tags not found in Line 0');
      }
    } catch (e) {
      console.error('Error parsing line 0:', e);
    }
    rl.close();
  }
  lineIndex++;
});
