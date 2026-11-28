import SwiftUI
import Combine

final class Store: ObservableObject {
    @Published var count = 0
}

struct Screen: View {
    @StateObject var store = Store()
    @ObservedObject var other: Store
    @EnvironmentObject var env: Store

    var body: some View {
        NavigationView {
            AnyView(Text("x"))
        }
        .navigationViewStyle(.stack)
        .onChange(of: store.count) { value in handle(value) }
    }
}

func run() async throws {
    DispatchQueue.main.async {}
    DispatchQueue.main.asyncAfter(deadline: .now() + 1) {}
    DispatchQueue.global().async {}
    _ = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in }
    try await Task.sleep(for: .seconds(1))
    let maybe: Int? = nil
    let forced = maybe!
    let tried = try! compute()
    let cast = value as! String
    var implicit: String!
    print("x")
    NSLog("x")
    let bounds = UIScreen.main.bounds
    NotificationCenter.default.post(name: .changed, object: nil)
}

final class Unsafe: @unchecked Sendable {}

nonisolated(unsafe) var counter = 0
