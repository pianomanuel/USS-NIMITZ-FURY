import AuthenticationServices
import Combine
import Foundation

/// Demo auth session. Apple uses the real ASAuthorizationAppleIDButton flow;
/// Google is a clearly-marked mock. No password field anywhere — Google/Apple only.
final class AuthSession: ObservableObject {
    @Published var isSignedIn = false
    @Published var displayName = "Robert"

    func signInDemo(name: String) {
        displayName = name
        isSignedIn = true
    }

    func signOut() {
        isSignedIn = false
    }
}

/// Real Sign in with Apple flow. Requires the "Sign in with Apple" capability
/// (already declared in NimitzFuryApp.entitlements). On success the Captain's
/// name is used; on failure the error is surfaced and the user may continue
/// in demo mode from the login screen.
final class AppleSignInHandler: NSObject, ObservableObject {
    @Published var errorMessage: String?
    var onSuccess: ((String) -> Void)?

    /// Retained until the sheet finishes. Releasing the controller when
    /// `start()` returns dismisses Sign in with Apple immediately.
    private var authorizationController: ASAuthorizationController?

    func start() {
        errorMessage = nil
        let request = ASAuthorizationAppleIDProvider().createRequest()
        request.requestedScopes = [.fullName]
        authorizationController = ASAuthorizationController(authorizationRequests: [request])
        authorizationController?.delegate = self
        authorizationController?.presentationContextProvider = self
        authorizationController?.performRequests()
    }
}

extension AppleSignInHandler: ASAuthorizationControllerDelegate {
    func authorizationController(
        controller: ASAuthorizationController,
        didCompleteWithAuthorization authorization: ASAuthorization
    ) {
        if authorizationController === controller {
            authorizationController = nil
        }
        var name = "Robert"
        if let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
           let fullName = credential.fullName {
            let parts = [fullName.givenName, fullName.familyName].compactMap { $0 }
            if !parts.isEmpty { name = parts.joined(separator: " ") }
        }
        onSuccess?(name)
    }

    func authorizationController(
        controller: ASAuthorizationController,
        didCompleteWithError error: Error
    ) {
        if authorizationController === controller {
            authorizationController = nil
        }
        errorMessage = error.localizedDescription
    }
}

extension AppleSignInHandler: ASAuthorizationControllerPresentationContextProviding {
    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes
            .compactMap { ($0 as? UIWindowScene)?.keyWindow }
            .first ?? ASPresentationAnchor()
    }
}
