"""Database migrations, applied in order when the API starts (see _migrate in db.py).

Each migration is a list of SQL statements. Never change a migration that is already deployed: add a new one at the end.
"""


def _rebuilt(table: str, definition: str, columns: str, copied: str, indexes: list[str]) -> list[str]:
    """
    SQLite cannot drop a column that a FOREIGN KEY clause of its table names, so the table is rebuilt without it.
    `definition` is the new table, `columns` its columns and `copied` what goes into them from the old table. The
    counter for new IDs is kept, so the ID of a deleted row is not given out again.
    """
    new = f"_{table}_new"
    return [
        f"CREATE TABLE `{new}` (\n{definition}\n);",
        f"INSERT INTO `{new}` ({columns}) SELECT {copied} FROM `{table}`;",
        f"DELETE FROM `sqlite_sequence` WHERE `name` = '{new}';",
        f"""INSERT INTO `sqlite_sequence` (`name`, `seq`)
SELECT '{new}', `seq` FROM `sqlite_sequence` WHERE `name` = '{table}';""",
        f"DROP TABLE `{table}`;",
        f"ALTER TABLE `{new}` RENAME TO `{table}`;",
        *indexes,
    ]


MIGRATIONS: list[tuple[str, list[str]]] = [
    (
        "0000_init",
        [
            """CREATE TABLE `applications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`festival_id` integer NOT NULL,
	`season` integer NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`applied_on` text,
	`note` text,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`festival_id`) REFERENCES `festivals`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE UNIQUE INDEX `applications_festival_season` ON `applications` (`festival_id`,`season`);""",
            """CREATE TABLE `festivals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`location` text,
	`state` text,
	`month` text,
	`website` text,
	`deadline` text,
	`contact` text,
	`notes` text,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);""",
            """CREATE TABLE `calculator_inquiry` (
	`id` integer PRIMARY KEY NOT NULL,
	`location` text,
	`one_way_km` real,
	`days` integer DEFAULT 1 NOT NULL,
	`buffer_percent` real DEFAULT 10 NOT NULL,
	`round_trip` integer DEFAULT true NOT NULL
);""",
            """CREATE TABLE `calculator_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`category` text NOT NULL,
	`name` text NOT NULL,
	`billing` text DEFAULT 'flat' NOT NULL,
	`amount` real DEFAULT 0 NOT NULL,
	`fuel_per_km` real DEFAULT 0 NOT NULL,
	`free_km` real DEFAULT 0 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`selected` integer DEFAULT false NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`duration` integer
);""",
            """CREATE TABLE `schedule_templates` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`repeatable` integer DEFAULT false NOT NULL
);""",
            """CREATE UNIQUE INDEX `schedule_templates_name` ON `schedule_templates` (`name`);""",
            """CREATE TABLE `show_guests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`show_id` integer NOT NULL,
	`name` text NOT NULL,
	`plus_ones` integer DEFAULT 0 NOT NULL,
	`added_by` text,
	`note` text,
	FOREIGN KEY (`show_id`) REFERENCES `shows`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE TABLE `show_schedule` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`show_id` integer NOT NULL,
	`time` text NOT NULL,
	`item` text NOT NULL,
	FOREIGN KEY (`show_id`) REFERENCES `shows`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE TABLE `shows` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`title` text NOT NULL,
	`tour` text,
	`status` text DEFAULT 'option' NOT NULL,
	`venue` text,
	`address` text,
	`contact_name` text,
	`contact_phone` text,
	`contact_email` text,
	`fee` text,
	`guest_quota` integer,
	`hotel` text,
	`travel` text,
	`tech` text,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);""",
        ],
    ),
    (
        "0001_seed",
        [
            """-- Starting data in the band's language. Everything can be edited in the app afterwards.

-- Schedule templates, editable under /shows/templates
INSERT INTO `schedule_templates` (`name`, `sort_order`, `repeatable`) VALUES
	('Abfahrt', 10, 0),
	('Ankunft', 20, 0),
	('Load-In', 30, 0),
	('Aufbau', 40, 0),
	('Soundcheck', 50, 0),
	('Soundcheck Support', 60, 1),
	('Catering', 70, 0),
	('Einlass', 80, 0),
	('Support', 90, 1),
	('Changeover', 100, 1),
	('Showtime', 110, 0),
	('Curfew', 120, 0),
	('Load-Out', 130, 0),
	('Hotel Check-in', 140, 0);""",
            """-- The empty shared inquiry the calculator works on
INSERT INTO `calculator_inquiry` (`id`) VALUES (1);""",
            """-- Example items with typical rates, editable under /calculator
INSERT INTO `calculator_items` (`category`, `name`, `billing`, `amount`, `fuel_per_km`, `sort_order`) VALUES
	('vehicle', 'Privat-PKW', 'flat', 0, 0.33, 10),
	('vehicle', 'Transporter (Miete)', 'per_day', 150, 0.35, 20),
	('vehicle', 'Anhänger (Miete)', 'per_day', 60, 0, 30),
	('crew', 'FOH', 'per_day', 200, 0, 10),
	('crew', 'Licht', 'per_day', 200, 0, 20),
	('other', 'Foto', 'flat', 150, 0, 10),
	('other', 'Social Media', 'flat', 100, 0, 20);""",
        ],
    ),
    (
        "0002_users",
        [
            """-- Accounts of the band members. Usernames are unique regardless of case.
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL COLLATE NOCASE,
	`password_hash` text NOT NULL,
	`is_admin` integer DEFAULT false NOT NULL,
	`failed_logins` integer DEFAULT 0 NOT NULL,
	`locked_until` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);""",
            """CREATE UNIQUE INDEX `users_username` ON `users` (`username`);""",
            """-- Logins. Only the SHA-256 of the token is stored, the token itself is in the browser's cookie.
CREATE TABLE `sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`expires_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE INDEX `sessions_user` ON `sessions` (`user_id`);""",
        ],
    ),
    (
        "0003_packing_lists",
        [
            """-- Packing lists in the master data, e.g. "Minimales Setup" and "Volles Setup"
CREATE TABLE `packing_lists` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);""",
            """CREATE TABLE `packing_list_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`packing_list_id` integer NOT NULL,
	`name` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`packing_list_id`) REFERENCES `packing_lists`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE INDEX `packing_list_items_list` ON `packing_list_items` (`packing_list_id`);""",
            """-- The packing list a show uses
ALTER TABLE `shows` ADD `packing_list_id` integer REFERENCES `packing_lists`(`id`) ON DELETE set null;""",
            """-- Items of the show's packing list that are already packed for this show
CREATE TABLE `show_packed_items` (
	`show_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	PRIMARY KEY (`show_id`, `item_id`),
	FOREIGN KEY (`show_id`) REFERENCES `shows`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `packing_list_items`(`id`) ON UPDATE no action ON DELETE cascade
);""",
        ],
    ),
    (
        "0004_packing_list_categories",
        [
            """-- Sections of a packing list, e.g. Kabel, Instrumente, Drums
CREATE TABLE `packing_list_categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`packing_list_id` integer NOT NULL,
	`name` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`packing_list_id`) REFERENCES `packing_lists`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE INDEX `packing_list_categories_list` ON `packing_list_categories` (`packing_list_id`);""",
            """-- Items without a category stay at the top of the list ("Ohne Kategorie")
ALTER TABLE `packing_list_items` ADD `category_id` integer REFERENCES `packing_list_categories`(`id`) ON DELETE set null;""",
        ],
    ),
    (
        "0005_show_packing_marks",
        [
            """-- Per show and item: packed for the trip there (packed) and packed again after the show (repacked)
CREATE TABLE `show_packing_marks` (
	`show_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	`stage` text NOT NULL,
	PRIMARY KEY (`show_id`, `item_id`, `stage`),
	FOREIGN KEY (`show_id`) REFERENCES `shows`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `packing_list_items`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """INSERT INTO `show_packing_marks` (`show_id`, `item_id`, `stage`)
SELECT `show_id`, `item_id`, 'packed' FROM `show_packed_items`;""",
            """DROP TABLE `show_packed_items`;""",
        ],
    ),
    (
        "0006_contacts",
        [
            """-- People and organizations the band works with. kind is 'person' or 'organization'.
CREATE TABLE `contacts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`email` text,
	`phone` text,
	`website` text,
	`street` text,
	`location` text,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);""",
            """-- What a contact is for the band, e.g. promoter and venue at once. The roles are fixed in the code.
CREATE TABLE `contact_roles` (
	`contact_id` integer NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY (`contact_id`, `role`),
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """-- A person who works for an organization, with their position there (e.g. booker of a club)
CREATE TABLE `contact_affiliations` (
	`person_id` integer NOT NULL,
	`organization_id` integer NOT NULL,
	`position` text,
	PRIMARY KEY (`person_id`, `organization_id`),
	FOREIGN KEY (`person_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE INDEX `contact_affiliations_organization` ON `contact_affiliations` (`organization_id`);""",
        ],
    ),
    (
        "0007_show_contacts",
        [
            """-- Contacts of a show, only from the contact list: its promoters and the people to talk to (role 'contact')
CREATE TABLE `show_contacts` (
	`show_id` integer NOT NULL,
	`contact_id` integer NOT NULL,
	`role` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY (`show_id`, `contact_id`, `role`),
	FOREIGN KEY (`show_id`) REFERENCES `shows`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE INDEX `show_contacts_contact` ON `show_contacts` (`contact_id`);""",
            """-- The free-text contact of the shows becomes a person in the contact list, the same one for identical entries.
-- The columns contact_name, contact_phone and contact_email stay in the table but are no longer used.
INSERT INTO `contacts` (`kind`, `name`, `email`, `phone`, `notes`)
SELECT DISTINCT 'person', coalesce(`contact_name`, `contact_email`, `contact_phone`), `contact_email`, `contact_phone`,
	'Aus den Angaben einer Show übernommen'
FROM `shows`
WHERE coalesce(`contact_name`, `contact_email`, `contact_phone`) IS NOT NULL;""",
            """INSERT INTO `show_contacts` (`show_id`, `contact_id`, `role`, `sort_order`)
SELECT s.`id`, c.`id`, 'contact', 10
FROM `shows` s JOIN `contacts` c
	ON c.`kind` = 'person' AND c.`notes` = 'Aus den Angaben einer Show übernommen'
	AND c.`name` = coalesce(s.`contact_name`, s.`contact_email`, s.`contact_phone`)
	AND c.`email` IS s.`contact_email` AND c.`phone` IS s.`contact_phone`;""",
        ],
    ),
    (
        "0008_show_venue_contacts",
        [
            """-- The free-text venue of the shows becomes an organization with the role venue, the same one for identical
-- entries. "Straße, PLZ Ort" is split at the first comma, an address without one becomes the location.
-- The columns venue and address stay in the table but are no longer used.
INSERT INTO `contacts` (`kind`, `name`, `street`, `location`, `notes`)
SELECT DISTINCT 'organization', coalesce(s.`venue`, s.`address`),
	CASE WHEN instr(s.`address`, ',') > 0 THEN trim(substr(s.`address`, 1, instr(s.`address`, ',') - 1)) END,
	CASE WHEN instr(s.`address`, ',') > 0 THEN trim(substr(s.`address`, instr(s.`address`, ',') + 1)) ELSE s.`address` END,
	'Aus den Angaben einer Show übernommen'
FROM `shows` s
WHERE coalesce(s.`venue`, s.`address`) IS NOT NULL;""",
            """INSERT OR IGNORE INTO `contact_roles` (`contact_id`, `role`)
SELECT `id`, 'venue' FROM `contacts` WHERE `kind` = 'organization' AND `notes` = 'Aus den Angaben einer Show übernommen';""",
            """INSERT INTO `show_contacts` (`show_id`, `contact_id`, `role`, `sort_order`)
SELECT s.`id`, c.`id`, 'venue', 10
FROM `shows` s JOIN `contacts` c
	ON c.`kind` = 'organization' AND c.`notes` = 'Aus den Angaben einer Show übernommen'
	AND c.`name` = coalesce(s.`venue`, s.`address`)
	AND c.`street` IS CASE WHEN instr(s.`address`, ',') > 0 THEN trim(substr(s.`address`, 1, instr(s.`address`, ',') - 1)) END
	AND c.`location` IS CASE WHEN instr(s.`address`, ',') > 0 THEN trim(substr(s.`address`, instr(s.`address`, ',') + 1)) ELSE s.`address` END;""",
        ],
    ),
    (
        "0009_festival_contacts",
        [
            """-- Contacts of a festival application, only from the contact list. Linked from the festival to the contact only.
CREATE TABLE `festival_contacts` (
	`festival_id` integer NOT NULL,
	`contact_id` integer NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY (`festival_id`, `contact_id`),
	FOREIGN KEY (`festival_id`) REFERENCES `festivals`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE INDEX `festival_contacts_contact` ON `festival_contacts` (`contact_id`);""",
            """-- The free-text contact of a festival becomes an organization named like the festival, with the role festival and
-- the festival's location and website. A single email address becomes its email, any other text (people, form links …)
-- is kept in its notes. Identical entries become one contact. The column contact stays but is no longer used.
INSERT INTO `contacts` (`kind`, `name`, `email`, `website`, `location`, `notes`)
SELECT DISTINCT 'organization', f.`name`,
	CASE WHEN trim(f.`contact`) LIKE '%_@_%._%' AND instr(trim(f.`contact`), ' ') = 0 AND instr(f.`contact`, char(10)) = 0 AND trim(f.`contact`) NOT LIKE 'http%' AND trim(f.`contact`) NOT LIKE 'www.%' THEN trim(f.`contact`) END,
	f.`website`, f.`location`,
	CASE WHEN trim(f.`contact`) LIKE '%_@_%._%' AND instr(trim(f.`contact`), ' ') = 0 AND instr(f.`contact`, char(10)) = 0 AND trim(f.`contact`) NOT LIKE 'http%' AND trim(f.`contact`) NOT LIKE 'www.%' THEN 'Aus den Angaben eines Festivals übernommen' ELSE 'Aus den Angaben eines Festivals übernommen:' || char(10) || f.`contact` END
FROM `festivals` f
WHERE f.`contact` IS NOT NULL;""",
            """INSERT OR IGNORE INTO `contact_roles` (`contact_id`, `role`)
SELECT `id`, 'festival' FROM `contacts` WHERE `kind` = 'organization' AND `notes` LIKE 'Aus den Angaben eines Festivals übernommen%';""",
            """INSERT OR IGNORE INTO `festival_contacts` (`festival_id`, `contact_id`, `sort_order`)
SELECT f.`id`, c.`id`, 10
FROM `festivals` f JOIN `contacts` c
	ON c.`kind` = 'organization' AND c.`name` = f.`name`
	AND c.`email` IS CASE WHEN trim(f.`contact`) LIKE '%_@_%._%' AND instr(trim(f.`contact`), ' ') = 0 AND instr(f.`contact`, char(10)) = 0 AND trim(f.`contact`) NOT LIKE 'http%' AND trim(f.`contact`) NOT LIKE 'www.%' THEN trim(f.`contact`) END
	AND c.`website` IS f.`website` AND c.`location` IS f.`location`
	AND c.`notes` = CASE WHEN trim(f.`contact`) LIKE '%_@_%._%' AND instr(trim(f.`contact`), ' ') = 0 AND instr(f.`contact`, char(10)) = 0 AND trim(f.`contact`) NOT LIKE 'http%' AND trim(f.`contact`) NOT LIKE 'www.%' THEN 'Aus den Angaben eines Festivals übernommen' ELSE 'Aus den Angaben eines Festivals übernommen:' || char(10) || f.`contact` END
WHERE f.`contact` IS NOT NULL;""",
        ],
    ),
    (
        "0010_festival_fixed_fields",
        [
            """-- Festival month, deadline and federal state were free text. From now on the month is a number (1 = January),
-- the deadline day and month (MM-DD) that repeat every year and the state one of the 16 codes. Text without a month
-- or a known state becomes empty.
CREATE TABLE `_month_names` (`number` integer NOT NULL, `name` text NOT NULL);""",
            """INSERT INTO `_month_names` (`number`, `name`) VALUES
	(1, 'januar'), (2, 'februar'), (3, 'märz'), (3, 'maerz'), (4, 'april'), (5, 'mai'), (6, 'juni'), (7, 'juli'),
	(8, 'august'), (9, 'september'), (10, 'oktober'), (11, 'november'), (12, 'dezember');""",
            """CREATE TABLE `_state_names` (`code` text NOT NULL, `name` text NOT NULL);""",
            """INSERT INTO `_state_names` (`code`, `name`) VALUES
	('BW', 'baden-württemberg'), ('BW', 'baden-wuerttemberg'), ('BY', 'bayern'), ('BE', 'berlin'),
	('BB', 'brandenburg'), ('HB', 'bremen'), ('HH', 'hamburg'), ('HE', 'hessen'), ('MV', 'mecklenburg-vorpommern'),
	('NI', 'niedersachsen'), ('NW', 'nordrhein-westfalen'), ('NW', 'nrw'), ('RP', 'rheinland-pfalz'),
	('SL', 'saarland'), ('SN', 'sachsen'), ('ST', 'sachsen-anhalt'), ('SH', 'schleswig-holstein'),
	('TH', 'thüringen'), ('TH', 'thueringen');""",
            """ALTER TABLE `festivals` ADD `month_number` integer;""",
            """ALTER TABLE `festivals` ADD `deadline_date` text;""",
            """ALTER TABLE `festivals` ADD `state_code` text;""",
            """-- Month and deadline: the first month named in the text ("Juli/August" → July). The deadline is the last day of
-- that month without a year ("vor Oktober" → 10-31); February always ends on the 28th here.
UPDATE `festivals` SET
	`month_number` = (SELECT `number` FROM `_month_names` WHERE lower(`month`) LIKE '%' || `name` || '%'
		ORDER BY `number` LIMIT 1),
	`deadline_date` = (SELECT strftime('%m-%d', date(printf('2001-%02d-01', `number`), '+1 month', '-1 day'))
		FROM `_month_names` WHERE lower(`deadline`) LIKE '%' || `name` || '%' ORDER BY `number` LIMIT 1),
	`state_code` = coalesce(
		(SELECT `code` FROM `_state_names` WHERE `code` = upper(trim(`state`)) LIMIT 1),
		(SELECT `code` FROM `_state_names` WHERE `name` = lower(trim(`state`)) LIMIT 1));""",
            """ALTER TABLE `festivals` DROP COLUMN `month`;""",
            """ALTER TABLE `festivals` DROP COLUMN `deadline`;""",
            """ALTER TABLE `festivals` DROP COLUMN `state`;""",
            """ALTER TABLE `festivals` RENAME COLUMN `month_number` TO `month`;""",
            """ALTER TABLE `festivals` RENAME COLUMN `deadline_date` TO `deadline`;""",
            """ALTER TABLE `festivals` RENAME COLUMN `state_code` TO `state`;""",
            """DROP TABLE `_month_names`;""",
            """DROP TABLE `_state_names`;""",
        ],
    ),
    (
        "0011_todos",
        [
            """-- To-dos of the band. `reminded_for` is the due date whose reminder was sent, so a new date is reminded again.
CREATE TABLE `todos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`notes` text,
	`due_date` text,
	`assignee_id` integer,
	`show_id` integer,
	`festival_id` integer,
	`done_at` text,
	`reminded_for` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`assignee_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`show_id`) REFERENCES `shows`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`festival_id`) REFERENCES `festivals`(`id`) ON UPDATE no action ON DELETE set null
);""",
        ],
    ),
    (
        "0012_push",
        [
            """-- Devices with push notifications switched on. One belongs to the login on that device: when the session is
-- gone (logout, expired, new password), nothing is sent there anymore.
CREATE TABLE `push_subscriptions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`token_hash`) REFERENCES `sessions`(`token_hash`) ON UPDATE no action ON DELETE cascade
);""",
            """CREATE UNIQUE INDEX `push_subscriptions_endpoint` ON `push_subscriptions` (`endpoint`);""",
            """-- The key pair (VAPID) with which the app identifies itself to the push services, a single row created on first
-- use. The devices are bound to it: with another key all of them would have to switch notifications on again.
CREATE TABLE `push_key` (
	`id` integer PRIMARY KEY NOT NULL CHECK (`id` = 1),
	`private_key` text NOT NULL
);""",
        ],
    ),
    (
        "0013_todo_projects",
        [
            """-- Projects group the to-dos of the list, they take the place of the link to a show or festival.
CREATE TABLE `todo_projects` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);""",
            """-- SQLite cannot drop columns with a foreign key, so the table is rebuilt
CREATE TABLE `_todos_new` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`notes` text,
	`due_date` text,
	`assignee_id` integer,
	`project_id` integer,
	`done_at` text,
	`reminded_for` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`assignee_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`project_id`) REFERENCES `todo_projects`(`id`) ON UPDATE no action ON DELETE set null
);""",
            """INSERT INTO `_todos_new` (`id`, `title`, `notes`, `due_date`, `assignee_id`, `done_at`, `reminded_for`,
	`created_at`, `updated_at`)
SELECT `id`, `title`, `notes`, `due_date`, `assignee_id`, `done_at`, `reminded_for`, `created_at`, `updated_at`
FROM `todos`;""",
            """DROP TABLE `todos`;""",
            """ALTER TABLE `_todos_new` RENAME TO `todos`;""",
        ],
    ),
    (
        "0014_songs",
        [
            """-- Songs the band is writing. status is 'demo', 'pre_production', 'production_ready' or 'finished'.
CREATE TABLE `songs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'demo' NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);""",
            """-- The uploaded versions of a song. `file` is the name of the MP3 in the folder songs/ next to the database,
-- `file_name` the name it was uploaded with, `duration` in seconds, `waveform` a JSON list from 0 to 100.
CREATE TABLE `song_revisions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`song_id` integer NOT NULL,
	`number` integer NOT NULL,
	`note` text,
	`file_name` text NOT NULL,
	`file` text NOT NULL,
	`duration` real NOT NULL,
	`waveform` text NOT NULL,
	`uploader_id` integer,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`song_id`) REFERENCES `songs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploader_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);""",
            """CREATE UNIQUE INDEX `song_revisions_number` ON `song_revisions` (`song_id`, `number`);""",
            """-- Comments at a point in time of a revision, `position` in seconds
CREATE TABLE `song_comments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`revision_id` integer NOT NULL,
	`position` real NOT NULL,
	`text` text NOT NULL,
	`author_id` integer,
	`done_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`revision_id`) REFERENCES `song_revisions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);""",
            """CREATE INDEX `song_comments_revision` ON `song_comments` (`revision_id`);""",
            """CREATE TABLE `song_replies` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`comment_id` integer NOT NULL,
	`text` text NOT NULL,
	`author_id` integer,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`comment_id`) REFERENCES `song_comments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);""",
            """CREATE INDEX `song_replies_comment` ON `song_replies` (`comment_id`);""",
        ],
    ),
    (
        "0015_show_band_drivers",
        [
            """-- Band members (accounts) who drive to a show. Drivers from outside the band, crew and photographers are contacts
-- in show_contacts, with the roles 'driver', 'crew' and 'photo'.
CREATE TABLE `show_band_drivers` (
	`show_id` integer NOT NULL,
	`user_id` integer NOT NULL,
	PRIMARY KEY (`show_id`, `user_id`),
	FOREIGN KEY (`show_id`) REFERENCES `shows`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);""",
        ],
    ),
    (
        "0016_show_guests_user",
        [
            """-- The account that put a guest on the list. added_by only keeps names from before that belong to no account.
ALTER TABLE `show_guests` ADD `added_by_id` integer REFERENCES `users`(`id`) ON DELETE set null;""",
            """UPDATE `show_guests` SET `added_by_id` = (
	SELECT `id` FROM `users` WHERE `users`.`username` = trim(`show_guests`.`added_by`)
);""",
            """UPDATE `show_guests` SET `added_by` = NULL WHERE `added_by_id` IS NOT NULL;""",
        ],
    ),
    (
        "0017_audit_columns",
        [
            # Who created and last changed an entity, and when, with the same four columns in all tables, see audit.py.
            # What is not known about existing rows stays empty.
            *(
                f"ALTER TABLE `{table}` RENAME COLUMN `created_at` TO `created_date`;"
                for table in (
                    "festivals", "shows", "contacts", "packing_lists", "todo_projects", "todos", "songs",
                    "song_revisions", "song_comments", "song_replies", "users",
                )
            ),
            *(
                f"ALTER TABLE `{table}` RENAME COLUMN `updated_at` TO `last_modified_date`;"
                for table in (
                    "festivals", "applications", "shows", "contacts", "packing_lists", "todo_projects", "todos", "songs",
                )
            ),
            *(
                f"ALTER TABLE `{table}` ADD `created_date` text;"
                for table in (
                    "applications", "show_schedule", "show_guests", "packing_list_categories", "packing_list_items",
                    "calculator_inquiry", "calculator_items",
                )
            ),
            *(
                f"ALTER TABLE `{table}` ADD `last_modified_date` text;"
                for table in (
                    "show_schedule", "show_guests", "packing_list_categories", "packing_list_items",
                    "calculator_inquiry", "calculator_items", "song_revisions", "song_comments", "song_replies", "users",
                )
            ),
            *(
                f"ALTER TABLE `{table}` ADD `{column}` integer REFERENCES `users`(`id`) ON DELETE set null;"
                for table in (
                    "festivals", "applications", "shows", "show_schedule", "show_guests", "contacts", "packing_lists",
                    "packing_list_categories", "packing_list_items", "calculator_inquiry", "calculator_items",
                    "todo_projects", "todos", "songs", "song_revisions", "song_comments", "song_replies", "users",
                )
                for column in ("created_by", "last_modified_by")
            ),
            """-- Guests, revisions, comments and replies already have the account they come from. Of these, only comments can
-- change, when they are checked off; by whom is not known.
UPDATE `show_guests` SET `created_by` = `added_by_id`, `last_modified_by` = `added_by_id`;""",
            """UPDATE `song_revisions` SET `created_by` = `uploader_id`, `last_modified_by` = `uploader_id`,
	`last_modified_date` = `created_date`;""",
            """UPDATE `song_replies` SET `created_by` = `author_id`, `last_modified_by` = `author_id`,
	`last_modified_date` = `created_date`;""",
            """UPDATE `song_comments` SET `created_by` = `author_id`,
	`last_modified_by` = CASE WHEN `done_at` IS NULL THEN `author_id` END,
	`last_modified_date` = coalesce(`done_at`, `created_date`);""",
        ],
    ),
    (
        "0018_remove_legacy",
        [
            """-- Free text of shows and festivals that became contacts in 0007 to 0009
ALTER TABLE `shows` DROP COLUMN `venue`;""",
            """ALTER TABLE `shows` DROP COLUMN `address`;""",
            """ALTER TABLE `shows` DROP COLUMN `contact_name`;""",
            """ALTER TABLE `shows` DROP COLUMN `contact_phone`;""",
            """ALTER TABLE `shows` DROP COLUMN `contact_email`;""",
            """ALTER TABLE `festivals` DROP COLUMN `contact`;""",
            """-- The running order is typed in freely, without templates
DROP TABLE `schedule_templates`;""",
            """-- Left behind by the former drizzle-kit setup
DROP TABLE IF EXISTS `__drizzle_migrations`;""",
            """-- Who added a guest, uploaded a revision or wrote a comment or reply is created_by, like everywhere else.
-- added_by stays for names from before that belong to no account.
UPDATE `show_guests` SET `created_by` = `added_by_id` WHERE `created_by` IS NULL;""",
            """ALTER TABLE `show_guests` DROP COLUMN `added_by_id`;""",
            *_rebuilt(
                "song_revisions",
                """	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`song_id` integer NOT NULL,
	`number` integer NOT NULL,
	`note` text,
	`file_name` text NOT NULL,
	`file` text NOT NULL,
	`duration` real NOT NULL,
	`waveform` text NOT NULL,
	`created_date` text DEFAULT (datetime('now')) NOT NULL,
	`last_modified_date` text,
	`created_by` integer REFERENCES `users`(`id`) ON DELETE set null,
	`last_modified_by` integer REFERENCES `users`(`id`) ON DELETE set null,
	FOREIGN KEY (`song_id`) REFERENCES `songs`(`id`) ON UPDATE no action ON DELETE cascade""",
                "`id`, `song_id`, `number`, `note`, `file_name`, `file`, `duration`, `waveform`, `created_date`, "
                "`last_modified_date`, `created_by`, `last_modified_by`",
                "`id`, `song_id`, `number`, `note`, `file_name`, `file`, `duration`, `waveform`, `created_date`, "
                "`last_modified_date`, coalesce(`created_by`, `uploader_id`), `last_modified_by`",
                ["CREATE UNIQUE INDEX `song_revisions_number` ON `song_revisions` (`song_id`, `number`);"],
            ),
            *_rebuilt(
                "song_comments",
                """	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`revision_id` integer NOT NULL,
	`position` real NOT NULL,
	`text` text NOT NULL,
	`done_at` text,
	`created_date` text DEFAULT (datetime('now')) NOT NULL,
	`last_modified_date` text,
	`created_by` integer REFERENCES `users`(`id`) ON DELETE set null,
	`last_modified_by` integer REFERENCES `users`(`id`) ON DELETE set null,
	FOREIGN KEY (`revision_id`) REFERENCES `song_revisions`(`id`) ON UPDATE no action ON DELETE cascade""",
                "`id`, `revision_id`, `position`, `text`, `done_at`, `created_date`, `last_modified_date`, `created_by`, "
                "`last_modified_by`",
                "`id`, `revision_id`, `position`, `text`, `done_at`, `created_date`, `last_modified_date`, "
                "coalesce(`created_by`, `author_id`), `last_modified_by`",
                ["CREATE INDEX `song_comments_revision` ON `song_comments` (`revision_id`);"],
            ),
            *_rebuilt(
                "song_replies",
                """	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`comment_id` integer NOT NULL,
	`text` text NOT NULL,
	`created_date` text DEFAULT (datetime('now')) NOT NULL,
	`last_modified_date` text,
	`created_by` integer REFERENCES `users`(`id`) ON DELETE set null,
	`last_modified_by` integer REFERENCES `users`(`id`) ON DELETE set null,
	FOREIGN KEY (`comment_id`) REFERENCES `song_comments`(`id`) ON UPDATE no action ON DELETE cascade""",
                "`id`, `comment_id`, `text`, `created_date`, `last_modified_date`, `created_by`, `last_modified_by`",
                "`id`, `comment_id`, `text`, `created_date`, `last_modified_date`, coalesce(`created_by`, `author_id`), "
                "`last_modified_by`",
                ["CREATE INDEX `song_replies_comment` ON `song_replies` (`comment_id`);"],
            ),
        ],
    ),
]
