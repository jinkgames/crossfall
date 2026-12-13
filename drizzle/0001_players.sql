-- Passkeys are discoverable. A random handle identifies the player.
-- Callsigns may change and need not be unique.
CREATE TABLE players (
 id TEXT PRIMARY KEY, credential TEXT NOT NULL UNIQUE, public_key TEXT NOT NULL,
 counter INTEGER NOT NULL, revision TEXT NOT NULL, profile TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE player_sessions (
 digest TEXT PRIMARY KEY, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX player_sessions_expiry ON player_sessions(expires);
--> statement-breakpoint
CREATE INDEX player_sessions_player ON player_sessions(player);
--> statement-breakpoint
-- The browser must return a separate, short-lived HttpOnly cookie with the proof.
CREATE TABLE player_challenges (
 digest TEXT PRIMARY KEY, challenge TEXT NOT NULL, kind TEXT NOT NULL, handle TEXT,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX player_challenges_expiry ON player_challenges(expires);
