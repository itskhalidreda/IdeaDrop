const fs = require('fs');
const readline = require('readline');

const p = 'C:\\Users\\itskh\\.gemini\\antigravity\\brain\\303f235e-3382-4d94-8d46-f4563fe3a5fe\\.system_generated\\logs\\transcript.jsonl';
const lines = fs.readFileSync(p, 'utf8').split('\n');
console.log('Total lines in transcript.jsonl:', lines.length);
lines.forEach((l, i) => {
  if (l.trim()) {
    try {
      const obj = JSON.parse(l);
      console.log(`Line ${i}: type=${obj.type}, source=${obj.source}, content len=${obj.content ? obj.content.length : 0}`);
      if (obj.content && obj.content.includes('<svg')) {
        console.log(`  Found <svg in line ${i}! Index: ${obj.content.indexOf('<svg')}`);
      }
    } catch(e) {
      console.log(`Line ${i} parse err`);
    }
  }
});
