#!/bin/bash

# Script to convert an image to .icns format for macOS
# Usage: ./convert-icon.sh <input_image> <output_name>

if [ "$#" -ne 2 ]; then
    echo "Usage: $0 <input_image> <output_name>"
    echo "Example: $0 logo.png clad"
    exit 1
fi

INPUT_IMAGE="$1"
OUTPUT_NAME="$2"
ICONSET_DIR="${OUTPUT_NAME}.iconset"

# Check if input file exists
if [ ! -f "$INPUT_IMAGE" ]; then
    echo "Error: Input file '$INPUT_IMAGE' not found"
    exit 1
fi

echo "Creating iconset directory..."
mkdir -p "$ICONSET_DIR"

# Generate all required icon sizes
echo "Generating icon sizes..."
sips -z 16 16     "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_16x16.png"      > /dev/null 2>&1
sips -z 32 32     "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_16x16@2x.png"   > /dev/null 2>&1
sips -z 32 32     "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_32x32.png"      > /dev/null 2>&1
sips -z 64 64     "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_32x32@2x.png"   > /dev/null 2>&1
sips -z 128 128   "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_128x128.png"    > /dev/null 2>&1
sips -z 256 256   "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_128x128@2x.png" > /dev/null 2>&1
sips -z 256 256   "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_256x256.png"    > /dev/null 2>&1
sips -z 512 512   "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_256x256@2x.png" > /dev/null 2>&1
sips -z 512 512   "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_512x512.png"    > /dev/null 2>&1
sips -z 1024 1024 "$INPUT_IMAGE" --out "${ICONSET_DIR}/icon_512x512@2x.png" > /dev/null 2>&1

# Convert iconset to icns
echo "Converting to .icns format..."
iconutil -c icns "$ICONSET_DIR" -o "${OUTPUT_NAME}.icns"

# Clean up
echo "Cleaning up..."
rm -rf "$ICONSET_DIR"

echo "✅ Icon created: ${OUTPUT_NAME}.icns"
echo ""
echo "To use this icon in the app:"
echo "1. Copy it to resources/darwin/: cp ${OUTPUT_NAME}.icns resources/darwin/"
echo "2. Either rename it to code.icns or update build/lib/electron.ts to reference the new name"
