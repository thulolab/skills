import SwiftUI

struct Old: View {
    @Environment(\.colorScheme) var scheme
    var body: some View {
        TabView {
            Text("a").tabItem { Text("a") }
        }
        .accentColor(.red)
        .navigationBarTitle("x")
        .edgesIgnoringSafeArea(.all)
        .disableAutocorrection(true)
        .autocapitalization(.none)
        .colorScheme(.dark)
        .statusBarHidden(true)
        .actionSheet(isPresented: .constant(false)) { ActionSheet(title: Text("t")) }
        .navigationBarHidden(true)
        .navigationBarItems(trailing: Text("x"))
        .menuButtonStyle(.automatic)
        .accessibility(label: Text("x"))
        .animation(.easeIn)
        .foregroundColor(.red)
        .cornerRadius(8)
        .toolbar { ToolbarItem(placement: .navigationBarLeading) { Text("x") } }
    }
}

func links() -> some View {
    NavigationLink(destination: Text("d")) { Text("go") }
}

func gestures() {
    _ = MagnificationGesture()
    _ = RotationGesture()
}
