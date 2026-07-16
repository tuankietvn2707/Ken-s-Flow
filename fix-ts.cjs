const fs = require('fs');
try {
  let content = fs.readFileSync('tsconfig.json', 'utf8');
  let config = JSON.parse(content);
  if (!config.exclude) {
    config.exclude = [];
  }
  if (!config.exclude.includes('dist')) {
    config.exclude.push('dist');
  }
  fs.writeFileSync('tsconfig.json', JSON.stringify(config, null, 2));
  console.log('Fixed tsconfig.json');
} catch (e) {
  console.error(e);
}
