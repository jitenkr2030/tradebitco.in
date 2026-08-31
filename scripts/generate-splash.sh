#!/bin/bash

# Splash screen sizes for different devices
declare -a SPLASH_SIZES=(
    "640x1136"  # iPhone 5/SE
    "750x1334"  # iPhone 6/7/8
    "828x1792"  # iPhone 11 Pro
    "1125x2436" # iPhone X/XS/11 Pro
    "1242x2208" # iPhone 6/7/8 Plus
    "1536x2048" # iPad Mini/Air
    "1668x2388" # iPad Pro 11"
    "2048x2732" # iPad Pro 12.9"
)

# Create splash directory if it doesn't exist
mkdir -p public/splash

# Generate splash screens for each size
for size in "${SPLASH_SIZES[@]}"; do
    width=$(echo $size | cut -d'x' -f1)
    height=$(echo $size | cut -d'x' -f2)
    
    echo "Generating ${size} splash screen..."
    
    # Create splash screen SVG
    cat > public/splash/splash-${size}.svg << EOF
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="#000000"/>
  
  <!-- Background gradient -->
  <defs>
    <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e293b;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0f172a;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bgGradient)"/>
  
  <!-- Logo in center -->
  <g transform="translate(${width/2}, ${height/2})">
    <circle r="60" fill="#2563eb" opacity="0.1"/>
    <g transform="scale(2.5)">
      <path d="M24 4L12 20l6-8v12l6-8V4z" fill="#2563eb"/>
      <circle cx="24" cy="32" r="4" fill="#2563eb"/>
    </g>
  </g>
  
  <!-- App name at bottom -->
  <text x="${width/2}" y="${height - 80}" text-anchor="middle" fill="#ffffff" font-size="24" font-weight="bold" font-family="Arial, sans-serif">TradeBitcoin</text>
  
  <!-- Loading indicator -->
  <g transform="translate(${width/2}, ${height - 40})">
    <circle r="4" fill="#2563eb">
      <animate attributeName="opacity" values="0.3;1;0.3" dur="1.5s" repeatCount="indefinite"/>
    </circle>
    <circle cx="20" r="4" fill="#2563eb">
      <animate attributeName="opacity" values="0.3;1;0.3" dur="1.5s" begin="0.3s" repeatCount="indefinite"/>
    </circle>
    <circle cx="40" r="4" fill="#2563eb">
      <animate attributeName="opacity" values="0.3;1;0.3" dur="1.5s" begin="0.6s" repeatCount="indefinite"/>
    </circle>
  </g>
</svg>
EOF
    
    # Create placeholder PNG file
    touch public/splash/splash-${size}.png
done

echo "Splash screens generated successfully!"