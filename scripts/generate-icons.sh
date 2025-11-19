#!/bin/bash

# Icon sizes for PWA
declare -a SIZES=(72 96 128 144 152 192 384 512)

# Create icons directory if it doesn't exist
mkdir -p public/icons

# Generate icons for each size
for size in "${SIZES[@]}"; do
    echo "Generating ${size}x${size} icon..."
    
    # Create SVG with specific size
    cat > public/icons/icon-${size}x${size}.svg << EOF
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${size/5}" fill="#2563eb"/>
  <g transform="scale(${size/48})">
    <path d="M24 4L12 20l6-8v12l6-8V4z" fill="white"/>
    <circle cx="24" cy="32" r="4" fill="white"/>
  </g>
</svg>
EOF
    
    # Also create PNG version (would require ImageMagick in real implementation)
    # For now, we'll just create placeholder files
    touch public/icons/icon-${size}x${size}.png
done

# Create shortcut icons
cat > public/icons/shortcut-trade.svg << EOF
<svg width="96" height="96" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
  <rect width="96" height="96" rx="20" fill="#10b981"/>
  <path d="M48 20l-24 32l12-16v24l12-16V20z" fill="white"/>
  <circle cx="48" cy="72" r="8" fill="white"/>
</svg>
EOF

cat > public/icons/shortcut-portfolio.svg << EOF
<svg width="96" height="96" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
  <rect width="96" height="96" rx="20" fill="#8b5cf6"/>
  <rect x="20" y="30" width="56" height="36" rx="4" fill="white"/>
  <rect x="28" y="38" width="40" height="4" fill="#8b5cf6"/>
  <rect x="28" y="46" width="32" height="4" fill="#8b5cf6"/>
  <rect x="28" y="54" width="24" height="4" fill="#8b5cf6"/>
</svg>
EOF

cat > public/icons/shortcut-markets.svg << EOF
<svg width="96" height="96" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
  <rect width="96" height="96" rx="20" fill="#f59e0b"/>
  <polyline points="20,70 35,50 50,60 65,30 80,40" stroke="white" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="20" cy="70" r="4" fill="white"/>
  <circle cx="35" cy="50" r="4" fill="white"/>
  <circle cx="50" cy="60" r="4" fill="white"/>
  <circle cx="65" cy="30" r="4" fill="white"/>
  <circle cx="80" cy="40" r="4" fill="white"/>
</svg>
EOF

cat > public/icons/shortcut-bots.svg << EOF
<svg width="96" height="96" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
  <rect width="96" height="96" rx="20" fill="#ef4444"/>
  <rect x="24" y="24" width="48" height="48" rx="8" fill="white"/>
  <circle cx="40" cy="40" r="6" fill="#ef4444"/>
  <circle cx="56" cy="40" r="6" fill="#ef4444"/>
  <rect x="36" y="52" width="24" height="8" rx="4" fill="#ef4444"/>
</svg>
EOF

# Create badge icon
cat > public/icons/badge-72x72.svg << EOF
<svg width="72" height="72" viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg">
  <circle cx="36" cy="36" r="36" fill="#2563eb"/>
  <text x="36" y="42" text-anchor="middle" fill="white" font-size="32" font-weight="bold">TB</text>
</svg>
EOF

echo "PWA icons generated successfully!"