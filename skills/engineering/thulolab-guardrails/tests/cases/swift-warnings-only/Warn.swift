import SwiftUI

struct Sized: View {
    @State private var isOpen = false
    @State private var isBusy = false

    var body: some View {
        GeometryReader { proxy in
            Text("x").frame(width: proxy.size.width)
        }
    }
}
