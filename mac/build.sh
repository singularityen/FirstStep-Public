#!/bin/sh
# Icon: mac/icon.swift draws mac/AppIcon.icns source images (swift mac/icon.swift mac.png ios.png).
# Builds a git ref of the site (default: the current branch) into "/Applications/First Step.app".
# Needs npm install done here and Xcode. Usage: sh mac/build.sh [ref]
set -eu
repo=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

mkdir "$tmp/src"
# No argument: the current branch including uncommitted changes (stash create makes a commit without touching the tree).
ref=${1:-$(git -C "$repo" stash create)}
git -C "$repo" archive "${ref:-HEAD}" -o "$tmp/src.tar"
tar -xf "$tmp/src.tar" -C "$tmp/src"
ln -s "$repo/node_modules" "$tmp/src/node_modules"
(cd "$tmp/src" && npm run build)

app="$tmp/First Step.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources"
cp -R "$tmp/src/dist" "$app/Resources/web"
cp "$repo/mac/AppIcon.icns" "$app/Resources/"
swiftc -O -parse-as-library "$repo/mac/FirstStep.swift" -o "$app/MacOS/FirstStep"
cat > "$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>FirstStep</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundleIdentifier</key><string>com.singularityen.firststep.mac</string>
  <key>CFBundleName</key><string>First Step</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>6.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force -s - "$tmp/First Step.app"

rm -rf "/Applications/First Step.app"
mv "$tmp/First Step.app" /Applications/
echo "Installed /Applications/First Step.app"
