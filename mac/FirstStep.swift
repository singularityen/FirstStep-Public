// Mac window around the built site. Files are served from the app bundle on firststep://app/.
import SwiftUI
import UniformTypeIdentifiers
import WebKit

final class Files: NSObject, WKURLSchemeHandler {
    let root = Bundle.main.resourceURL!.appendingPathComponent("web")

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!
        let file = root.appendingPathComponent(url.path == "/" ? "index.html" : url.path)
        guard let data = try? Data(contentsOf: file) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let type = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil,
                                        headerFields: ["Content-Type": type])!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

struct Site: NSViewRepresentable {
    func makeNSView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(Files(), forURLScheme: "firststep")
        let view = WKWebView(frame: .zero, configuration: config)
        view.load(URLRequest(url: URL(string: "firststep://app/")!))
        if CommandLine.arguments.contains("--check") { check(view) }
        return view
    }

    func updateNSView(_ view: WKWebView, context: Context) {}

    // Self-check: did the page render, and did the last run's localStorage write survive a relaunch?
    func check(_ view: WKWebView) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) {
            view.evaluateJavaScript("""
                (() => {
                  const before = localStorage.getItem('firststep.check')
                  localStorage.setItem('firststep.check', 'kept')
                  return JSON.stringify({ text: document.body.innerText.length, gpu: !!navigator.gpu,
                    canvases: document.querySelectorAll('canvas').length, before })
                })()
                """) { result, error in
                print(result ?? error as Any)
                // Give WebKit time to flush storage before quitting.
                DispatchQueue.main.asyncAfter(deadline: .now() + 3) { NSApp.terminate(nil) }
            }
        }
    }
}

@main
struct FirstStepApp: App {
    var body: some Scene {
        Window("First Step", id: "main") {
            Site().frame(minWidth: 400, minHeight: 500)
        }
        .defaultSize(width: 1280, height: 860)
    }
}
