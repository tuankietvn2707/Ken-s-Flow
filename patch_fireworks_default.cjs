const fs = require('fs');

// Patch App.tsx
let appCode = fs.readFileSync('src/App.tsx', 'utf-8');
appCode = appCode.replace(/themeSettings.enableFireworks !== false && <Fireworks/g, 'themeSettings.enableFireworks === true && <Fireworks');
fs.writeFileSync('src/App.tsx', appCode);

// Patch ThemeSettingsModal.tsx
let themeCode = fs.readFileSync('src/components/ThemeSettingsModal.tsx', 'utf-8');
themeCode = themeCode.replace(/themeSettings.enableFireworks !== false/g, 'themeSettings.enableFireworks === true');
themeCode = themeCode.replace(/const nextEnabled = prev.enableFireworks === false \? true : false;/g, 'const nextEnabled = prev.enableFireworks === true ? false : true;');
fs.writeFileSync('src/components/ThemeSettingsModal.tsx', themeCode);
