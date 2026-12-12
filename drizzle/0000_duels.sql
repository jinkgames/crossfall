CREATE TABLE duels (
 id TEXT PRIMARY KEY, hkey TEXT NOT NULL, gkey TEXT, born INTEGER NOT NULL,
 arena INTEGER NOT NULL, host TEXT, guest TEXT, offer TEXT, answer TEXT,
 htime INTEGER NOT NULL, gtime INTEGER NOT NULL DEFAULT 0,
 hseq INTEGER NOT NULL DEFAULT -1, gseq INTEGER NOT NULL DEFAULT -1
);
--> statement-breakpoint
CREATE INDEX duels_born ON duels(born);
