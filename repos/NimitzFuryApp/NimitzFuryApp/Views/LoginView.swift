import AuthenticationServices
import SwiftUI

/// Login: Google/Apple only. No password field anywhere.
struct LoginView: View {
    @EnvironmentObject var session: AuthSession
    @StateObject private var apple = AppleSignInHandler()

    var body: some View {
        ZStack {
            FuryTheme.black.ignoresSafeArea()
            VStack(spacing: 24) {
                Spacer()
                Text("USS-NIMITZ-FURY")
                    .font(.system(size: 30, weight: .bold, design: .serif))
                    .foregroundColor(FuryTheme.gold)
                    .multilineTextAlignment(.center)
                Text("Nice to see you Robert. We are one.")
                    .font(.title3)
                    .italic()
                    .foregroundColor(FuryTheme.gold)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal)
                Text("To boldly go where no man has gone before.")
                    .font(.caption)
                    .foregroundColor(FuryTheme.textSecondary)
                Spacer()
                // Real Sign in with Apple button.
                AppleIDButton { apple.start() }
                    .frame(height: 52)
                    .padding(.horizontal, 40)
                // Mock Google sign-in (clearly marked demo).
                Button {
                    session.signInDemo(name: "Robert")
                } label: {
                    HStack {
                        Text("G")
                            .font(.headline)
                            .fontWeight(.bold)
                            .foregroundColor(.white)
                            .frame(width: 28, height: 28)
                            .background(Color(red: 0.26, green: 0.52, blue: 0.96))
                            .clipShape(Circle())
                        Text("Sign in with Google")
                            .fontWeight(.semibold)
                            .foregroundColor(FuryTheme.black)
                    }
                    .frame(maxWidth: .infinity)
                    .frame(height: 52)
                    .background(Color.white)
                    .cornerRadius(8)
                }
                .padding(.horizontal, 40)
                if let error = apple.errorMessage {
                    Text(error)
                        .font(.caption)
                        .foregroundColor(.red)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 40)
                    Button("Continue in demo mode") {
                        session.signInDemo(name: "Robert")
                    }
                    .foregroundColor(FuryTheme.gold)
                }
                Spacer()
                Text("Fury-class · Five-year mission")
                    .font(.caption2)
                    .foregroundColor(FuryTheme.textSecondary)
                    .padding(.bottom)
            }
        }
        .onAppear {
            apple.onSuccess = { name in session.signInDemo(name: name) }
        }
    }
}

/// UIViewRepresentable wrapper around the real ASAuthorizationAppleIDButton.
struct AppleIDButton: UIViewRepresentable {
    let action: () -> Void

    func makeUIView(context: Context) -> ASAuthorizationAppleIDButton {
        let button = ASAuthorizationAppleIDButton(type: .signIn, style: .whiteOutline)
        button.addTarget(
            context.coordinator,
            action: #selector(Coordinator.tapped),
            for: .touchUpInside
        )
        return button
    }

    func updateUIView(_ uiView: ASAuthorizationAppleIDButton, context: Context) {}

    func makeCoordinator() -> Coordinator {
        Coordinator(action: action)
    }

    final class Coordinator: NSObject {
        let action: () -> Void
        init(action: @escaping () -> Void) { self.action = action }
        @objc func tapped() { action() }
    }
}
