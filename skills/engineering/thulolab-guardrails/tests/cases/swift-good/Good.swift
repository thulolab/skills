import SwiftUI
import OSLog

enum PlayerState: Equatable, Sendable {
    case idle
    case playing(track: String, elapsed: Int)
    case failed(reason: String)
}

enum PlayerEvent: Sendable {
    case play(String)
    case tick
    case fail(String)
    case stop
}

enum PlayerEffect: Equatable, Sendable {
    case log(String)
}

func reduce(_ state: PlayerState, _ event: PlayerEvent) -> (PlayerState, [PlayerEffect]) {
    switch (state, event) {
    case (.idle, .play(let track)):
        return (.playing(track: track, elapsed: 0), [])
    case (.playing(let track, let elapsed), .tick):
        return (.playing(track: track, elapsed: elapsed + 1), [])
    case (.playing, .fail(let reason)):
        return (.failed(reason: reason), [.log(reason)])
    case (.playing, .stop), (.failed, .stop):
        return (.idle, [])
    case (.idle, _), (.playing, _), (.failed, _):
        return (state, [])
    }
}

@MainActor
@Observable
final class PlayerModel {
    private(set) var state = PlayerState.idle
    private let logger = Logger(subsystem: "app", category: "player")

    func send(_ event: PlayerEvent) {
        let (next, effects) = reduce(state, event)
        state = next
        for effect in effects {
            switch effect {
            case .log(let message):
                logger.error("\(message)")
            }
        }
    }
}

struct PlayerView: View {
    @State private var model = PlayerModel()
    @State private var isExpanded = false

    var body: some View {
        VStack {
            Text("https://example.com//path")
            Text(#"// raw string"#)
            Text("/* not a comment */")
            Text("""
            // multi line
            /* still text */
            """)
        }
        .task { model.send(.tick) }
        .foregroundStyle(.tint)
        .clipShape(.rect(cornerRadius: 12))
    }
}

let doubleSlash = #/\/\//#

func total(_ values: [Int]) -> Int {
    guard let first = values.first else { return 0 }
    return values.dropFirst().reduce(first, +)
}
