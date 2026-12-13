-- A player can register two independent authenticators. Move the old
-- sign-in data out of the profile without changing any handles, counters,
-- pending save IDs or active sessions. Keep foreign keys on throughout.
CREATE TABLE next_players (
 id TEXT PRIMARY KEY, revision TEXT NOT NULL, profile TEXT NOT NULL
);
--> statement-breakpoint
INSERT INTO next_players (id,revision,profile) SELECT id,revision,profile FROM players;
--> statement-breakpoint
CREATE TABLE player_passkeys (
 credential TEXT PRIMARY KEY NOT NULL, player TEXT NOT NULL REFERENCES next_players(id) ON DELETE CASCADE,
 public_key TEXT NOT NULL, counter INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO player_passkeys (credential,player,public_key,counter)
 SELECT credential,id,public_key,counter FROM players;
--> statement-breakpoint
CREATE INDEX player_passkeys_player ON player_passkeys(player);
--> statement-breakpoint
CREATE TABLE next_sessions (
 digest TEXT PRIMARY KEY, player TEXT NOT NULL REFERENCES next_players(id) ON DELETE CASCADE,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO next_sessions (digest,player,expires) SELECT digest,player,expires FROM player_sessions;
--> statement-breakpoint
DROP TABLE player_sessions;
--> statement-breakpoint
DROP TABLE players;
--> statement-breakpoint
ALTER TABLE next_players RENAME TO players;
--> statement-breakpoint
ALTER TABLE next_sessions RENAME TO player_sessions;
--> statement-breakpoint
CREATE INDEX player_sessions_expiry ON player_sessions(expires);
--> statement-breakpoint
CREATE INDEX player_sessions_player ON player_sessions(player);
