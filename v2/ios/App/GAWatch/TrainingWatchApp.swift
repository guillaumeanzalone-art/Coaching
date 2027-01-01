import SwiftUI
import WatchKit
import WatchConnectivity

struct WatchCache: Codable {
    var packet = WorkoutPacket()
    var queue: [WatchAction] = []
    var restToken: String?
    var restDeadline: Int64 = 0
    var notice: String?
    var received = Set<String>()

    var activeQueue: [WatchAction] { queue.filter { $0.session == packet.workout?.session } }
    var next: WatchSet? {
        let submitted = Set(activeQueue.map(\.token))
        return packet.workout?.rows.first { !submitted.contains($0.token) }
    }
    var deadline: Int64 { restToken == nil ? (packet.workout?.restUntil ?? 0) : restDeadline }

    mutating func receive(_ incoming: WorkoutPacket) {
        guard incoming.version == 1, incoming.order > packet.order else { return }
        if incoming.workout == nil {
            self = WatchCache()
            packet = incoming
            return
        }
        let changed = packet.workout?.session != incoming.workout?.session
        let previous = packet.workout
        packet = incoming
        if changed { restToken = nil }
        for action in queue {
            switch incoming.receipts[action.id] {
            case "received": received.insert(action.id)
            case "saved", "conflict":
                received.remove(action.id)
                if action.id == restToken { restToken = nil }
                if incoming.receipts[action.id] == "conflict" {
                    let original = previous?.rows.first { $0.token == action.token }
                    let name = original.map { "\($0.name) · série \($0.number)" } ?? "Série modifiée"
                    let load = action.kg.map { "\($0.formatted()) kg" } ?? ""
                    let reps = action.reps.map { "\($0) reps" } ?? ""
                    let rpe = action.rpe.map { "RPE \($0.formatted())" } ?? ""
                    notice = "Conflit · \(name) · \([load,reps,rpe].filter { !$0.isEmpty }.joined(separator:" · ")). Saisie de l’iPhone conservée."
                }
            default: break
            }
        }
        queue.removeAll { ["saved","conflict"].contains(incoming.receipts[$0.id] ?? "") }
    }
}

final class WristSession: NSObject, ObservableObject, WCSessionDelegate {
    @Published private(set) var cache = WatchCache()
    @Published var warning: String?
    private var lastTap = Date.distantPast
    private var restored = false
    private let link = WCSession.default

    override init() {
        super.init()
        do {
            cache = try WorkoutDisk.read(WatchCache.self) ?? WatchCache()
            restored = true
        } catch { warning = "Journal local indisponible. Rouvre l’app." }
        link.delegate = self
        link.activate()
    }

    private func persist(_ next: WatchCache) -> Bool {
        guard restored else { return false }
        do {
            try WorkoutDisk.save(next)
            cache = next
            warning = nil
            return true
        } catch {
            warning = "Écriture impossible sur la montre."
            return false
        }
    }

    func log(_ set: WatchSet, kg: Double?, reps: Int?, rpe: Double?) {
        guard let session = cache.packet.workout, set.token == cache.next?.token,
              set.needsRPE ? session.rpes.contains(rpe ?? -1) : rpe == nil,
              set.reps == nil ? reps == nil : (1...999).contains(reps ?? 0),
              Date().timeIntervalSince(lastTap) > 0.8 else { return }
        let now = Date()
        let action = WatchAction(id: UUID().uuidString,session: session.session,key: set.key,
            token: set.token,kg:kg,reps:reps,rpe:rpe,at:Int64(now.timeIntervalSince1970*1000),
            fonteEpoch: session.fonteEpoch)
        var local = cache
        local.queue.append(action)
        local.restToken = action.id
        local.restDeadline = local.next == nil || set.rest <= 0 ? 0 : action.at + Int64(set.rest)*1000
        guard persist(local) else { return }
        lastTap = now
        WKInterfaceDevice.current().play(.success)
        flush()
    }

    func dismissNotice() {
        var local = cache
        local.notice = nil
        _ = persist(local)
    }

    private func apply(_ data: Data?) {
        guard let data = data, let incoming = try? JSONDecoder().decode(WorkoutPacket.self,from:data),
              incoming.order > cache.packet.order else { return }
        var copy = cache
        copy.receive(incoming)
        _ = persist(copy)
    }

    func refresh() {
        guard link.activationState == .activated else { return }
        apply(link.receivedApplicationContext["state"] as? Data)
        flush()
        if link.isReachable { link.sendMessage(["refresh":true],replyHandler:nil,errorHandler:{ _ in }) }
    }

    private func flush() {
        guard link.activationState == .activated else { return }
        let outstanding = Set(link.outstandingUserInfoTransfers.compactMap { $0.userInfo["id"] as? String })
        for item in cache.queue {
            guard let data = try? JSONEncoder().encode(item) else { continue }
            let message: [String:Any] = ["id":item.id,"action":data]
            if !outstanding.contains(item.id) && !cache.received.contains(item.id) {
                link.transferUserInfo(message)
            }
            if link.isReachable {
                link.sendMessage(message,replyHandler:{ response in
                    guard response["received"] as? Bool == true else { return }
                    DispatchQueue.main.async {
                        guard self.cache.queue.contains(where: { $0.id == item.id }) else { return }
                        var local = self.cache
                        local.received.insert(item.id)
                        _ = self.persist(local)
                    }
                },errorHandler:{ _ in })
            }
        }
    }

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async { self.refresh() }
    }
    func sessionReachabilityDidChange(_ session: WCSession) {
        if session.isReachable { DispatchQueue.main.async { self.refresh() } }
    }
    func session(_ session: WCSession, didReceiveMessage message: [String:Any]) {
        DispatchQueue.main.async { self.apply(message["state"] as? Data) }
    }
    func session(_ session: WCSession, didReceiveApplicationContext context: [String:Any]) {
        DispatchQueue.main.async { self.apply(context["state"] as? Data) }
    }
}
