import Foundation
import Capacitor
import WatchConnectivity

private struct PhoneWorkoutState: Codable {
    var packet = WorkoutPacket()
    var inbox: [WatchAction] = []
    // Keep application context bounded across sessions; the phone journal is
    // authoritative even if a very old transfer is delivered after eviction.
    var processed: [String]?
}

// Lives for the entire process, even when iOS wakes AppDelegate before Capacitor.
final class PhoneWorkoutLink: NSObject, WCSessionDelegate {
    static let shared = PhoneWorkoutLink()
    private var state: PhoneWorkoutState?
    weak var plugin: WorkoutWatchPlugin?

    func activate() {
        guard WCSession.isSupported() else { return }
        let link = WCSession.default
        link.delegate = self
        link.activate()
    }

    private func read() throws -> PhoneWorkoutState {
        if let current = state { return current }
        return try WorkoutDisk.read(PhoneWorkoutState.self) ?? PhoneWorkoutState()
    }

    private func store(_ value: PhoneWorkoutState) throws {
        var next = value
        next.packet.order = max(next.packet.order + 1, Int64(Date().timeIntervalSince1970 * 1000))
        next.processed = next.processed ?? []
        try WorkoutDisk.save(next)
        state = next
        publish()
    }

    private func publish() {
        guard let current = state, WCSession.isSupported() else { return }
        let link = WCSession.default
        guard link.activationState == .activated, link.isPaired, link.isWatchAppInstalled,
              let data = try? JSONEncoder().encode(current.packet) else { return }
        let info = ["state": data]
        try? link.updateApplicationContext(info)
        if link.isReachable { link.sendMessage(info, replyHandler: nil, errorHandler: { _ in }) }
    }

    func clear() throws {
        let saved = try read()
        guard saved.packet.workout != nil || !saved.inbox.isEmpty else { return }
        var cleared = PhoneWorkoutState()
        cleared.packet.order = saved.packet.order
        try store(cleared)
    }

    func exchange(session: String, frame: String?, receipt: String? = nil, conflict: Bool = false) throws -> [WatchAction] {
        var next = try read()
        if let json = frame {
            let workout = try JSONDecoder().decode(WatchWorkout.self, from: Data(json.utf8))
            guard workout.session == session else { throw CocoaError(.coderInvalidValue) }
            next.packet.workout = workout
        }
        if let id = receipt {
            guard next.packet.workout?.session == session else { throw CocoaError(.coderInvalidValue) }
            next.inbox.removeAll { $0.id == id && $0.session == session }
            next.packet.receipts[id] = conflict ? "conflict" : "saved"
            var finished = next.processed ?? []
            finished.removeAll { $0 == id }
            finished.append(id)
            while finished.count > 180 { next.packet.receipts.removeValue(forKey:finished.removeFirst()) }
            next.processed = finished
        }
        if frame != nil || receipt != nil { try store(next) }
        return next.inbox.filter { $0.session == session }.sorted { $0.at < $1.at }
    }

    private func receive(_ packet: [String:Any], reply: (([String:Any])->Void)? = nil) {
        DispatchQueue.main.async {
            do {
                var next = try self.read()
                guard let data = packet["action"] as? Data else {
                    self.state = next
                    self.publish()
                    self.plugin?.wake()
                    reply?(["received": false])
                    return
                }
                let action = try JSONDecoder().decode(WatchAction.self, from: data)
                if next.packet.receipts[action.id] == nil {
                    guard next.inbox.count < 500 else { throw CocoaError(.fileWriteOutOfSpace) }
                    if !next.inbox.contains(where: { $0.id == action.id }) {
                        next.inbox.append(action)
                    }
                    // Receipt means durable phone storage. Only JS can confirm the journal.
                    next.packet.receipts[action.id] = "received"
                    try self.store(next)
                } else {
                    self.state = next
                    self.publish()
                }
                reply?(["received":true])
                self.plugin?.wake()
            } catch {
                reply?(["received":false])
            }
        }
    }

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        guard state == .activated else { return }
        DispatchQueue.main.async {
            self.state = try? self.read()
            self.publish()
        }
    }
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }
    func sessionWatchStateDidChange(_ session: WCSession) {
        DispatchQueue.main.async { self.publish() }
    }
    func session(_ session: WCSession, didReceiveMessage message: [String:Any],
                 replyHandler: @escaping ([String:Any])->Void) {
        receive(message, reply: replyHandler)
    }
    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String:Any]) {
        receive(userInfo)
    }
}

@objc(WorkoutWatchPlugin)
final class WorkoutWatchPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "WorkoutWatchPlugin"
    let jsName = "WorkoutWatch"
    let pluginMethods: [CAPPluginMethod] = ["exchange","finish","clear"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }

    override func load() { PhoneWorkoutLink.shared.plugin = self }
    func wake() { notifyListeners("pending", data: [:]) }

    @objc func clear(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            do { try PhoneWorkoutLink.shared.clear(); call.resolve() }
            catch { call.reject("Suppression indisponible") }
        }
    }
    @objc func exchange(_ call: CAPPluginCall) { receive(call, finishing: false) }
    @objc func finish(_ call: CAPPluginCall) { receive(call, finishing: true) }

    private func receive(_ call: CAPPluginCall, finishing: Bool) {
        DispatchQueue.main.async {
            guard let session = call.getString("session") else { call.reject("Séance manquante"); return }
            do {
                let items = try PhoneWorkoutLink.shared.exchange(session:session,frame:call.getString("frame"),
                    receipt:finishing ? call.getString("id") : nil,conflict:call.getBool("conflict") ?? false)
                let data = try JSONEncoder().encode(items)
                let actions = try JSONSerialization.jsonObject(with: data)
                call.resolve(["actions":actions])
            } catch { call.reject("Échange Watch interrompu") }
        }
    }
}
