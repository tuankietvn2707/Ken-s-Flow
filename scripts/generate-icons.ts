import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Background Gradients -->
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="35%" stop-color="#1e1b4b"/>
      <stop offset="70%" stop-color="#3730a3"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>

    <linearGradient id="glowGrad" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
    </linearGradient>

    <!-- Top Specular Highlight -->
    <linearGradient id="specularGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35"/>
      <stop offset="30%" stop-color="#ffffff" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>

    <!-- Flow Ribbon Left Gradient -->
    <linearGradient id="flowLeftGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="50%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#1d4ed8"/>
    </linearGradient>

    <!-- Flow Ribbon Right Gradient -->
    <linearGradient id="flowRightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#818cf8"/>
      <stop offset="50%" stop-color="#4f46e5"/>
      <stop offset="100%" stop-color="#312e81"/>
    </linearGradient>

    <!-- Book Page Gradient -->
    <linearGradient id="pageGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="70%" stop-color="#f1f5f9"/>
      <stop offset="100%" stop-color="#cbd5e1"/>
    </linearGradient>

    <!-- Gold Accent Gradient -->
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="40%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>

    <!-- Cap Gradient -->
    <linearGradient id="capGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#93c5fd"/>
    </linearGradient>

    <!-- Soft 3D Drop Shadows -->
    <filter id="elevatedShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#000000" flood-opacity="0.45"/>
    </filter>

    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#38bdf8" flood-opacity="0.35"/>
    </filter>

    <filter id="starGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#fde047" flood-opacity="0.8"/>
    </filter>
  </defs>

  <!-- Base App Icon Background (Apple Standard Squircle rx=115 for 512px) -->
  <rect width="512" height="512" rx="115" fill="url(#bgGrad)"/>
  
  <!-- Subtle Ambient Glow -->
  <circle cx="256" cy="180" r="170" fill="url(#glowGrad)" />

  <!-- Inner Top Highlight Rim -->
  <rect x="2" y="2" width="508" height="240" rx="113" fill="url(#specularGrad)" />
  <rect x="4" y="4" width="504" height="504" rx="112" fill="none" stroke="#ffffff" stroke-width="2" stroke-opacity="0.25"/>

  <!-- Main Symbol Group with 3D Elevation -->
  <g filter="url(#elevatedShadow)">
    
    <!-- Central Energetic Flow / Monogram Motif -->
    <!-- Stylized Open Book Wings that merge into a dynamic "T" & "F" Flow Crest -->
    
    <!-- Left Book Wing / Flow Curve -->
    <path d="M 256,365 C 220,345 160,335 105,350 C 95,353 85,344 85,332 L 85,188 C 85,178 95,170 105,168 C 160,154 220,165 256,192 Z" 
          fill="url(#flowLeftGrad)" />
          
    <path d="M 256,355 C 222,338 168,330 115,342 L 115,198 C 168,186 222,194 256,212 Z" 
          fill="url(#pageGrad)" opacity="0.95" />

    <!-- Right Book Wing / Flow Curve -->
    <path d="M 256,365 C 292,345 352,335 407,350 C 417,353 427,344 427,332 L 427,188 C 427,178 417,170 407,168 C 352,154 292,165 256,192 Z" 
          fill="url(#flowRightGrad)" />
          
    <path d="M 256,355 C 290,338 344,330 397,342 L 397,198 C 344,186 290,194 256,212 Z" 
          fill="url(#pageGrad)" opacity="0.95" />

    <!-- Book Spine / Energy Pillar (Forms the vertical stem of "T") -->
    <path d="M 248,185 L 264,185 L 264,395 C 264,402 258,406 256,406 C 254,406 248,402 248,395 Z" 
          fill="#38bdf8" filter="url(#softGlow)" />
    <path d="M 251,190 L 261,190 L 261,390 C 261,394 258,397 256,397 C 254,397 251,394 251,390 Z" 
          fill="#ffffff" />

    <!-- Modern Stylized Graduation Cap (Forms the iconic horizontal top of "T") -->
    <!-- Diamond Cap Base -->
    <polygon points="256,92 388,142 256,192 124,142" fill="url(#capGrad)" filter="url(#softGlow)" />
    
    <!-- Cap Under-Bevel / 3D Edge -->
    <polygon points="256,192 388,142 388,154 256,204" fill="#0284c7" />
    <polygon points="256,192 124,142 124,154 256,204" fill="#0369a1" />

    <!-- Skull Cap Base underneath diamond -->
    <path d="M 194,168 Q 256,190 318,168 L 318,198 C 318,226 194,226 194,198 Z" fill="#0f172a" opacity="0.6"/>

    <!-- Tassel Ribbon & Ring -->
    <circle cx="256" cy="142" r="7" fill="url(#goldGrad)" filter="url(#starGlow)" />
    <path d="M 256,142 Q 330,150 350,195 L 350,225" fill="none" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" />
    <polygon points="345,225 355,225 358,245 342,245" fill="url(#goldGrad)" />

    <!-- Shining 4-Point Golden Excellence Sparkle at Top-Right -->
    <g transform="translate(382, 88)" filter="url(#starGlow)">
      <!-- 4-point star -->
      <path d="M 0,-28 Q 0,0 28,0 Q 0,0 0,28 Q 0,0 -28,0 Q 0,0 0,-28 Z" fill="url(#goldGrad)" />
      <circle cx="0" cy="0" r="5" fill="#ffffff" />
    </g>

    <!-- Subtle Secondary Micro Sparkle -->
    <g transform="translate(118, 120)" opacity="0.85">
      <path d="M 0,-14 Q 0,0 14,0 Q 0,0 0,14 Q 0,0 -14,0 Q 0,0 0,-14 Z" fill="#38bdf8" />
      <circle cx="0" cy="0" r="2.5" fill="#ffffff" />
    </g>

  </g>
</svg>
`;

async function main() {
  const publicDir = path.resolve(process.cwd(), 'public');
  
  // 1. Write icon.svg
  fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent, 'utf-8');
  console.log('Created public/icon.svg');

  // 2. Generate PNGs using sharp
  const buffer = Buffer.from(svgContent);

  // 512x512 Master Logo / PWA Icon
  await sharp(buffer)
    .resize(512, 512)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'icon-512.png'));
  console.log('Created public/icon-512.png');

  // 512x512 logo.png
  await sharp(buffer)
    .resize(512, 512)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'logo.png'));
  console.log('Created public/logo.png');

  // 192x192 PWA Icon
  await sharp(buffer)
    .resize(192, 192)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'icon-192.png'));
  console.log('Created public/icon-192.png');

  // 180x180 Apple Touch Icon (used by iOS and macOS Safari / Chrome PWA install & Spotlight)
  await sharp(buffer)
    .resize(180, 180)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));
  console.log('Created public/apple-touch-icon.png');

  // Favicons
  await sharp(buffer)
    .resize(64, 64)
    .png()
    .toFile(path.join(publicDir, 'favicon.png'));
  console.log('Created public/favicon.png');

  await sharp(buffer)
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, 'favicon-32x32.png'));
  console.log('Created public/favicon-32x32.png');

  // Maskable Icon with safe margin (for Android adaptive icons)
  const safePaddedSvg = svgContent.replace(
    '<g filter="url(#elevatedShadow)">',
    '<g filter="url(#elevatedShadow)" transform="translate(51, 51) scale(0.8)">'
  );
  await sharp(Buffer.from(safePaddedSvg))
    .resize(512, 512)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'icon-maskable.png'));
  console.log('Created public/icon-maskable.png');

  console.log('All icons generated successfully!');
}

main().catch(err => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
