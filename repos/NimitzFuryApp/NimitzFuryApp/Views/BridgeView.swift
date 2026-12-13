import SwiftUI

/// The Bridge: six crew stations, ship status, mantras, and the door to the Secret Room.
struct BridgeView: View {
    @EnvironmentObject var session: AuthSession

    private let columns = [
        GridItem(.flexible(), spacing: 12),
        GridItem(.flexible(), spacing: 12),
    ]

    var body: some View {
        NavigationStack {
            ZStack {
                FuryTheme.black.ignoresSafeArea()
                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        // Ship status chips
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(shipStatusChips, id: \.self) { chip in
                                    FuryChip(text: chip)
                                }
                            }
                            .padding(.horizontal)
                        }

                        // Crew roster
                        Text("Bridge Crew")
                            .font(.title2)
                            .fontWeight(.bold)
                            .foregroundColor(FuryTheme.gold)
                            .padding(.horizontal)
                        LazyVGrid(columns: columns, spacing: 12) {
                            ForEach(crewRoster) { member in
                                FuryCard {
                                    VStack(spacing: 8) {
                                        Image(systemName: member.systemImage)
                                            .font(.title)
                                            .foregroundColor(FuryTheme.gold)
                                        Text(member.name)
                                            .font(.headline)
                                            .foregroundColor(FuryTheme.textPrimary)
                                            .multilineTextAlignment(.center)
                                        Text(member.role)
                                            .font(.subheadline)
                                            .foregroundColor(FuryTheme.gold)
                                        Text(member.station)
                                            .font(.caption)
                                            .foregroundColor(FuryTheme.textSecondary)
                                    }
                                    .frame(maxWidth: .infinity)
                                }
                            }
                        }
                        .padding(.horizontal)

                        // Mantras
                        Text("Captain's Mantras")
                            .font(.title2)
                            .fontWeight(.bold)
                            .foregroundColor(FuryTheme.gold)
                            .padding(.horizontal)
                        ForEach(shipMantras, id: \.self) { mantra in
                            FuryCard {
                                Text(mantra)
                                    .italic()
                                    .foregroundColor(FuryTheme.textPrimary)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                            }
                            .padding(.horizontal)
                        }

                        // Door to the Secret Room
                        NavigationLink(destination: SecretRoomView()) {
                            HStack {
                                Image(systemName: "door.left.hand.open")
                                    .foregroundColor(FuryTheme.black)
                                Text("TTS Secret Room")
                                    .fontWeight(.bold)
                                    .foregroundColor(FuryTheme.black)
                            }
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background(FuryTheme.goldGradient)
                            .cornerRadius(12)
                        }
                        .padding(.horizontal)
                        .padding(.bottom, 24)
                    }
                    .padding(.top)
                }
            }
            .navigationTitle("Bridge")
            .navigationBarTitleDisplayMode(.large)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Log Out") { session.signOut() }
                        .foregroundColor(FuryTheme.gold)
                }
            }
        }
    }
}
