import SwiftUI

/// Black-and-gold minimal theme for the Nimitz Fury app.
/// Adapted from the NimitzFury Swift package scaffold (Theme.swift).
enum FuryTheme {
    static let black = Color(red: 0.05, green: 0.05, blue: 0.06)
    static let gold = Color(red: 0.83, green: 0.69, blue: 0.35)
    static let goldDim = Color(red: 0.55, green: 0.46, blue: 0.24)
    static let cardBackground = Color(red: 0.10, green: 0.10, blue: 0.12)
    static let textPrimary = Color.white
    static let textSecondary = Color(white: 0.65)

    static let goldGradient = LinearGradient(
        colors: [gold, goldDim],
        startPoint: .topLeading,
        endPoint: .bottomTrailing
    )
}

struct FuryCard<Content: View>: View {
    let content: Content
    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }
    var body: some View {
        content
            .padding()
            .background(FuryTheme.cardBackground)
            .cornerRadius(12)
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(FuryTheme.goldDim.opacity(0.4), lineWidth: 1)
            )
    }
}

/// Small gold pill used for ship status chips.
struct FuryChip: View {
    let text: String
    var body: some View {
        Text(text)
            .font(.caption)
            .fontWeight(.semibold)
            .foregroundColor(FuryTheme.black)
            .padding(.horizontal, 10)
            .padding(.vertical, 6)
            .background(FuryTheme.goldGradient)
            .cornerRadius(20)
    }
}
