const fs = require('fs');
const path = require('path');

function extractImages(svgPath, prefix) {
  if (!fs.existsSync(svgPath)) return;
  const content = fs.readFileSync(svgPath, 'utf8');
  const regex = /<image\s+id="([^"]+)"[^>]*xlink:href="data:image\/png;base64,([^"]+)"/g;
  let match;
  let count = 0;
  while ((match = regex.exec(content)) !== null) {
    const id = match[1];
    const b64 = match[2];
    const buf = Buffer.from(b64, 'base64');
    const outPath = path.join(__dirname, 'assets', 'mascot', `${prefix}_${id}.png`);
    fs.writeFileSync(outPath, buf);
    console.log(`Saved image: ${outPath} (${buf.length} bytes)`);
    count++;
  }
  console.log(`Total images extracted from ${path.basename(svgPath)}: ${count}`);
}

extractImages(path.join(__dirname, 'design', 'figma_export_quickcapture.svg'), 'qc');
extractImages(path.join(__dirname, 'design', 'figma_export_ideadrop.svg'), 'idea');
