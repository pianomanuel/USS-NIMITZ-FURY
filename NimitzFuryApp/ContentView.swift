import SwiftUI

/// App flow: LoginView → BridgeView → SecretRoomView (via the Bridge).
struct ContentView: View {
    @StateObject private var session = AuthSession()

    var body: some View {
        Group {
            if session.isSignedIn {
                BridgeView()
            } else {
                LoginView()
            }
        }
        .environmentObject(session)
        .preferredColorScheme(.dark)
    }
}
