import SwiftUI

struct Flags: View {
    @State private var isLoading = false
    @State private var isDone: Bool = false
    @State private var title = "x"
    @State var flag = true
    @State private var selection = 0
    @State private var derived = 0

    var body: some View {
        GeometryReader { proxy in
            Text("x").frame(width: proxy.size.width)
        }
        .onChange(of: selection) { derived = selection }
        .onChange(of: selection) { old, new in
            derived = new
            title = "y"
        }
        .onAppear { Task { await load() } }
        .onAppear { prepare() }
        .onAppear { game.onWon = { Task { await load() } } }
        .onChange(of: selection) { model.value = selection }
        .onChange(of: selection) { self.derived = selection }
        .task { await load() }
    }
}

final class Service {
    static let shared = Service()
    static var cache: [String: Int] = [:]
    static let constant = 3
    static var computed: Int { 4 }
}
