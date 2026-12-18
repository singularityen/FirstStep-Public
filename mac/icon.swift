// Draws the header stair glyph (viewBox 0 0 20 20: M0 20V10h10V0h10v20z) as app icons.
// Usage: swift icon.swift <mac.png> <ios.png>
import AppKit

func render(_ path: String, tile: CGFloat, radius: CGFloat) {
    let size: CGFloat = 1024
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size), pixelsHigh: Int(size), bitsPerSample: 8,
                               samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
                               bytesPerRow: 0, bitsPerPixel: 0)!
    rep.size = NSSize(width: size, height: size)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let inset = (size - tile) / 2
    NSColor.white.setFill()
    let shadow = NSShadow()  // gives the white tile an edge on a light Dock; the iPhone icon is full-bleed, no shadow
    if radius > 0 { shadow.shadowBlurRadius = 24; shadow.shadowOffset = NSSize(width: 0, height: -12); shadow.shadowColor = NSColor(white: 0, alpha: 0.3); shadow.set() }
    NSBezierPath(roundedRect: NSRect(x: inset, y: inset, width: tile, height: tile), xRadius: radius, yRadius: radius).fill()
    NSShadow().set()

    // The glyph fills half the tile, centred. y is flipped: the SVG's top is the larger y here.
    let g = tile * 0.5, u = g / 20, x0 = (size - g) / 2, y0 = (size - g) / 2
    NSColor(red: 0x1d / 255, green: 0x1d / 255, blue: 0x20 / 255, alpha: 1).setFill()
    NSBezierPath(rect: NSRect(x: x0, y: y0, width: 10 * u, height: 10 * u)).fill()          // low left step
    NSBezierPath(rect: NSRect(x: x0 + 10 * u, y: y0, width: 10 * u, height: 20 * u)).fill() // tall right step
    NSGraphicsContext.restoreGraphicsState()
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}

render(CommandLine.arguments[1], tile: 824, radius: 185)  // Mac: rounded square with the usual margin
render(CommandLine.arguments[2], tile: 1024, radius: 0)   // iPhone: full square, iOS rounds it
