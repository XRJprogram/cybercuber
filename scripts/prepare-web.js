const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist-web');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

fs.copyFileSync(path.join(root, 'index.html'), path.join(out, 'index.html'));
for (const dir of ['css', 'js', 'fonts']) {
  fs.cpSync(path.join(root, dir), path.join(out, dir), { recursive: true });
}
console.log('Prepared clean static bundle at dist-web/');
