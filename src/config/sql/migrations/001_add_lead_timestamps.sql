-- Run against the database containing the leads table. Safe to rerun.
SET @add_updated_at = IF(
  EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'leads' AND COLUMN_NAME = 'updated_at'
  ),
  NULL,
  'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'
);

SET @add_deleted_at = IF(
  EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'leads' AND COLUMN_NAME = 'deleted_at'
  ),
  NULL,
  'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL'
);

SET @lead_columns = CONCAT_WS(', ', @add_updated_at, @add_deleted_at);
SET @lead_migration = IF(@lead_columns = '', 'DO 0', CONCAT('ALTER TABLE leads ', @lead_columns));
PREPARE add_lead_timestamps FROM @lead_migration;
EXECUTE add_lead_timestamps;
DEALLOCATE PREPARE add_lead_timestamps;
