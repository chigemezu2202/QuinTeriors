CREATE TABLE IF NOT EXISTS admin_profiles (
  admin_id INT NOT NULL PRIMARY KEY,
  full_name VARCHAR(120) NULL,
  phone VARCHAR(32) NULL,
  photo MEDIUMTEXT NULL,
  verification_required TINYINT(1) NOT NULL DEFAULT 1,
  email_verified_at DATETIME NULL,
  code_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  code_sent_at DATETIME NULL,
  failed_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Preserve existing access without claiming ownership of an unverified email.
-- New administrators get a pending profile inside the account creation transaction.
INSERT IGNORE INTO admin_profiles (admin_id, verification_required)
SELECT id, 0 FROM admins;
