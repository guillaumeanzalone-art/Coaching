import SwiftUI

@main
struct TrainingWatchApp: App {
    @StateObject private var connection = WristSession()
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            NavigationStack {
                ScrollView {
                    if let message = connection.warning {
                        Text(message).foregroundColor(.orange)
                    }
                    if let notice = connection.cache.notice {
                        Button(notice + " · Compris") { connection.dismissNotice() }
                            .foregroundColor(.orange)
                    }
                    if !connection.cache.queue.isEmpty {
                        let delivered = connection.cache.queue.allSatisfy { connection.cache.received.contains($0.id) }
                        Text(delivered ? "Reçue sur l’iPhone · journal en attente" : "Enregistrée sur la montre · synchro en attente")
                            .foregroundColor(.yellow).font(.footnote)
                        if connection.cache.activeQueue.count < connection.cache.queue.count {
                            Text("Rouvre la séance précédente sur l’iPhone.").font(.footnote)
                        }
                    }
                    if let row = connection.cache.next {
                        WorkoutEntry(link:connection,row:row)
                    } else if connection.cache.packet.workout != nil {
                        Text("Séries terminées").font(.headline)
                    } else {
                        Text("Ouvre ta séance sur l’iPhone.").font(.headline)
                    }
                    if connection.cache.next == nil || !connection.cache.queue.isEmpty {
                        Button("Synchroniser") { connection.refresh() }
                    }
                }.id(connection.cache.next?.token)
            }
            .onChange(of: phase) { value in
                if value == .active { connection.refresh() }
            }
        }
    }
}

private struct WorkoutEntry: View {
    @ObservedObject var link: WristSession
    let row: WatchSet
    @State private var weight: Double?
    @State private var reps: Int?
    @State private var editing: Field?
    private enum Field: String, Identifiable {
        case load, reps
        var id: String { rawValue }
    }
    init(link: WristSession, row: WatchSet) {
        self.link = link
        self.row = row
        _weight = State(initialValue:row.kg)
        _reps = State(initialValue:row.reps)
    }
    private func log(_ rpe: Double?) {
        link.log(row,kg:weight,reps:reps,rpe:rpe)
    }

    var body: some View {
        VStack(spacing:4) {
            let end = Date(timeIntervalSince1970:Double(link.cache.deadline)/1000)
            TimelineView(.periodic(from:.now,by:1)) { context in
                if end > context.date {
                    HStack {
                        Text("Repos")
                        Text(end,style:.timer).font(.title3.bold()).monospacedDigit()
                    }.foregroundColor(.mint)
                }
            }
            Text(row.name).font(.headline).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.75)
            Text("Série \(row.number)/\(row.count) · \(row.plan)").font(.caption2).foregroundColor(.secondary)
                .multilineTextAlignment(.center)
            HStack(spacing:4) {
                Button { editing = .load } label: {
                    VStack {
                        Text(weight.map { $0.formatted(.number.precision(.fractionLength(0...2))) } ?? "—")
                        Text("kg").font(.caption2)
                    }
                }
                if let count = reps {
                    Button { editing = .reps } label: {
                        VStack {
                            Text(count == 0 ? "—" : String(count))
                            Text("Reps faites").font(.caption2)
                        }
                    }
                }
            }.font(.title3.bold()).monospacedDigit().minimumScaleFactor(0.7)
            if weight == nil { Text(row.loadHint).font(.caption2) }
            if row.needsRPE {
                Text("RPE · toucher pour valider").font(.caption2)
                LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:4),count:3),spacing:4) {
                    ForEach(link.cache.packet.workout?.rpes ?? [],id:\.self) { value in
                        Button {
                            log(value)
                        } label: {
                            Text(value.formatted(.number.locale(Locale(identifier:"fr_FR"))))
                                .font(.headline).frame(maxWidth:.infinity,minHeight:40)
                        }
                        .buttonStyle(.borderedProminent).tint(.yellow).foregroundColor(.black)
                        .accessibilityLabel("Valider à RPE \(value.formatted())")
                    }
                }.disabled(reps == 0)
            } else {
                Button("Valider la série") { log(nil) }.disabled(reps == 0)
                    .buttonStyle(.borderedProminent).tint(.mint).foregroundColor(.black)
            }
            if reps == 0 { Text("Indique tes reps réalisées.").font(.footnote) }
        }
        .sheet(item:$editing) { field in
            let load = field == .load
            CrownEditor(kilograms:load, initial:load ? (weight ?? 0) : Double(max(1,reps ?? 1))) { value in
                if load { weight=value } else { reps=Int(value) }
                editing=nil
            }
        }
    }
}

private struct CrownEditor: View {
    let kilograms: Bool
    @State private var value: Double
    let apply: (Double)->Void
    @FocusState private var focused: Bool
    init(kilograms: Bool, initial: Double, apply: @escaping (Double)->Void) {
        self.kilograms=kilograms
        _value=State(initialValue:initial)
        self.apply=apply
    }
    var body: some View {
        let step: Double = kilograms ? 0.25 : 1
        let minValue: Double = kilograms ? 0 : 1
        let maxValue: Double = kilograms ? 10000 : 999
        VStack {
            Text(kilograms ? "Charge en kg" : "Reps réalisées").font(.caption)
            Text(value.formatted(.number.precision(.fractionLength(0...2))))
                .font(.largeTitle.bold()).monospacedDigit().minimumScaleFactor(0.65)
                .focusable().focused($focused)
                .digitalCrownRotation($value,from:minValue,through:maxValue,by:step,
                                     sensitivity:.medium,isContinuous:false,isHapticFeedbackEnabled:true)
            HStack {
                Button("−") { value=max(minValue,value-step);focused=true }
                Button("+") { value=min(maxValue,value+step);focused=true }
            }
            Button("Appliquer") { apply(value) }.tint(.mint)
        }.onAppear { focused=true }
    }
}
