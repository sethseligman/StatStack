// analyzeQBNameLengths.cjs
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/data/qbData.ts');
const file = fs.readFileSync(filePath, 'utf8');

// Extract the qbDatabase object as a JS object
const qbDbMatch = file.match(/export const qbDatabase: Record<string, QBData> = ({[\s\S]*?^};)/m);
const qbDbText = qbDbMatch ? qbDbMatch[0] : '';

// Fallback: extract all QB names as strings
const qbNameRegex = /"([A-Za-z .'-]+)": {\s*name: "/g;
const qbNames = [];
let match;
while ((match = qbNameRegex.exec(qbDbText)) !== null) {
  qbNames.push(match[1]);
}

const CHAR_THRESHOLD = 12;
const results = [];
let maxLen = 0;
let maxNames = [];
const lengthCounts = {};

qbNames.forEach(fullName => {
  if (fullName.length > CHAR_THRESHOLD) {
    const parts = fullName.trim().split(' ');
    if (parts.length >= 2) {
      const formatted = `${parts[0][0]}. ${parts[parts.length - 1]}`;
      results.push({ fullName, formatted, length: formatted.length });
      if (formatted.length > maxLen) {
        maxLen = formatted.length;
        maxNames = [{ fullName, formatted }];
      } else if (formatted.length === maxLen) {
        maxNames.push({ fullName, formatted });
      }
      lengthCounts[formatted.length] = (lengthCounts[formatted.length] || 0) + 1;
    }
  }
});

console.log('QB "F. Lastname" Length Analysis:');
console.log('---------------------------------');
console.log('Total QBs with full name >', CHAR_THRESHOLD, ':', results.length);
console.log('Max "F. Lastname" length:', maxLen);
console.log('QBs with max length:');
maxNames.forEach(qb => console.log(`  ${qb.fullName} -> ${qb.formatted}`));
console.log('\nCount by "F. Lastname" length:');
Object.keys(lengthCounts).sort((a,b)=>a-b).forEach(len => {
  console.log(`  ${len}: ${lengthCounts[len]}`);
});
console.log('\nAll QBs with "F. Lastname" > 13:');
results.filter(qb => qb.length > 13).forEach(qb => {
  console.log(`  ${qb.fullName} -> ${qb.formatted} (${qb.length})`);
}); 