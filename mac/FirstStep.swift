// Mac window around the built site. Files are served from the app bundle on firststep://app/.
import SwiftUI
import UniformTypeIdentifiers
import UserNotifications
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

// The page sends its whole reminder list (src/lib/notify.ts); each message replaces what was scheduled.
final class Notifier: NSObject, WKScriptMessageHandler, UNUserNotificationCenterDelegate {
    static let shared = Notifier()
    let center = UNUserNotificationCenter.current()

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let notes = (message.body as? [String: Any])?["notes"] as? [[String: Any]] else { return }
        center.delegate = self
        // The page sends a list at every launch, even an empty one, so macOS shows its own
        // Allow / Don't Allow dialog on the first launch. After that the answer is remembered.
        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            guard granted else { return }
            self.center.removeAllPendingNotificationRequests()
            for n in notes {
                guard let id = n["id"] as? Int, let at = n["at"] as? Double else { continue }
                let content = UNMutableNotificationContent()
                content.title = n["title"] as? String ?? ""
                content.body = n["body"] as? String ?? ""
                content.sound = .default
                let when = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second],
                                                           from: Date(timeIntervalSince1970: at / 1000))
                self.center.add(UNNotificationRequest(identifier: "firststep-\(id)", content: content,
                                                      trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
            }
        }
    }

    // Without this macOS stays quiet while the app is in front.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler done: @escaping (UNNotificationPresentationOptions) -> Void) {
        done([.banner, .sound])
    }
}

struct Site: NSViewRepresentable {
    func makeNSView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(Files(), forURLScheme: "firststep")
        config.userContentController.add(Notifier.shared, name: "notify")
        let view = WKWebView(frame: .zero, configuration: config)
        view.load(URLRequest(url: URL(string: "firststep://app/")!))
        if CommandLine.arguments.contains("--check") { check(view) }
        let args = CommandLine.arguments
        if let i = args.firstIndex(of: "--eval"), i + 1 < args.count { evaluate(view, file: args[i + 1]) }
        return view
    }

    func updateNSView(_ view: WKWebView, context: Context) {}

    // Test hook: run a script file (an async function body) in the page after it has loaded and print
    // what it returns. Used to measure frame rate in the real WebKit with the real GPU.
    func evaluate(_ view: WKWebView, file: String) {
        let source = (try? String(contentsOfFile: file, encoding: .utf8)) ?? "return 'no script'"
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) {
            view.callAsyncJavaScript(source, arguments: [:], in: nil, in: .page) { result in
                print(result)
                NSApp.terminate(nil)
            }
        }
    }

    // Self-check: did the page render, and did the last run's localStorage write survive a relaunch?
    func check(_ view: WKWebView) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) {
            view.evaluateJavaScript("""
                (() => {
                  const before = localStorage.getItem('firststep.check')
                  localStorage.setItem('firststep.check', 'kept')
                  const post = window.webkit?.messageHandlers?.notify?.postMessage.bind(window.webkit.messageHandlers.notify)
                  post?.({ notes: [{ id: 1, at: Date.now() + 86400000, title: 'check', body: 'check' }] })
                  return JSON.stringify({ text: document.body.innerText.length, gpu: !!navigator.gpu,
                    canvases: document.querySelectorAll('canvas').length, before, bridge: !!post })
                })()
                """) { result, error in
                print(result ?? error as Any)
                // Did the reminder reach macOS? Then clear it so the check never fires a real one.
                DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
                    UNUserNotificationCenter.current().getPendingNotificationRequests { pending in
                        print("pending reminders:", pending.count)
                        DispatchQueue.main.async {
                            view.evaluateJavaScript("window.webkit.messageHandlers.notify.postMessage({ notes: [] })")
                            // Give WebKit time to flush storage before quitting.
                            DispatchQueue.main.asyncAfter(deadline: .now() + 2) { NSApp.terminate(nil) }
                        }
                    }
                }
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
