import Foundation

// Only the pending sets cross the phone boundary. No credentials or athlete directory.
struct WatchSet: Codable, Identifiable {
    let key: String
    let token: String
    let name: String
    let number: Int
    let count: Int
    let needsRPE: Bool
    let plan: String
    let kg: Double?
    let loadHint: String
    let reps: Int?
    let rest: Int
    var id: String { token }
}

struct WatchWorkout: Codable {
    let fonteEpoch: String?
    let session: String
    let rows: [WatchSet]
    let rpes: [Double]
    let restUntil: Int64
}

struct WatchAction: Codable, Identifiable {
    let id: String
    let session: String
    let key: String
    let token: String
    let kg: Double?
    let reps: Int?
    let rpe: Double?
    let at: Int64
    let fonteEpoch: String?
}

struct WorkoutPacket: Codable {
    var version = 1
    var order: Int64 = 0
    var workout: WatchWorkout?
    var receipts: [String: String] = [:]
}

// Both sides persist before acknowledging or advancing. Keep the queue available
// after first unlock so iOS can handle WatchConnectivity deliveries while locked.
enum WorkoutDisk {
    private static func url() throws -> URL {
        let directory = try FileManager.default.url(for: .applicationSupportDirectory,
            in: .userDomainMask, appropriateFor: nil, create: true)
        return directory.appendingPathComponent("active-training-v1.json")
    }

    static func read<T: Decodable>(_ type: T.Type) throws -> T? {
        let file = try url()
        guard FileManager.default.fileExists(atPath: file.path) else { return nil }
        return try JSONDecoder().decode(type, from: Data(contentsOf: file))
    }

    static func save<T: Encodable>(_ value: T) throws {
        var file = try url()
        var flags: Data.WritingOptions = [.atomic]
        #if os(iOS)
        flags.insert(.completeFileProtectionUntilFirstUserAuthentication)
        #endif
        try JSONEncoder().encode(value).write(to: file, options: flags)
        var attributes = URLResourceValues()
        attributes.isExcludedFromBackup = true
        try? file.setResourceValues(attributes)
    }
}
