-- Run after 001_add_lead_timestamps.sql in the QUINTERIORS MySQL database.
-- Adds only missing columns. Run in a single session and rerun after a partial failure.
-- New created_at and updated_at columns use the migration time for existing rows.
-- New deleted_at columns default to NULL. CMS queries must use deleted_at to implement soft deletion.

SET @cms_timestamp_changes = (
  SELECT CONCAT_WS(', ',
    IF(COUNT(CASE WHEN COLUMN_NAME = 'created_at' THEN 1 END) = 0,
       'ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'updated_at' THEN 1 END) = 0,
       'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'deleted_at' THEN 1 END) = 0,
       'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL', NULL)
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'settings'
);
SET @cms_timestamp_sql = IF(@cms_timestamp_changes = '', 'DO 0',
  CONCAT('ALTER TABLE `settings` ', @cms_timestamp_changes));
PREPARE cms_timestamp_statement FROM @cms_timestamp_sql;
EXECUTE cms_timestamp_statement;
DEALLOCATE PREPARE cms_timestamp_statement;

SET @cms_timestamp_changes = (
  SELECT CONCAT_WS(', ',
    IF(COUNT(CASE WHEN COLUMN_NAME = 'created_at' THEN 1 END) = 0,
       'ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'updated_at' THEN 1 END) = 0,
       'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'deleted_at' THEN 1 END) = 0,
       'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL', NULL)
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pages'
);
SET @cms_timestamp_sql = IF(@cms_timestamp_changes = '', 'DO 0',
  CONCAT('ALTER TABLE `pages` ', @cms_timestamp_changes));
PREPARE cms_timestamp_statement FROM @cms_timestamp_sql;
EXECUTE cms_timestamp_statement;
DEALLOCATE PREPARE cms_timestamp_statement;

SET @cms_timestamp_changes = (
  SELECT CONCAT_WS(', ',
    IF(COUNT(CASE WHEN COLUMN_NAME = 'created_at' THEN 1 END) = 0,
       'ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'updated_at' THEN 1 END) = 0,
       'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'deleted_at' THEN 1 END) = 0,
       'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL', NULL)
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'services'
);
SET @cms_timestamp_sql = IF(@cms_timestamp_changes = '', 'DO 0',
  CONCAT('ALTER TABLE `services` ', @cms_timestamp_changes));
PREPARE cms_timestamp_statement FROM @cms_timestamp_sql;
EXECUTE cms_timestamp_statement;
DEALLOCATE PREPARE cms_timestamp_statement;

SET @cms_timestamp_changes = (
  SELECT CONCAT_WS(', ',
    IF(COUNT(CASE WHEN COLUMN_NAME = 'created_at' THEN 1 END) = 0,
       'ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'updated_at' THEN 1 END) = 0,
       'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'deleted_at' THEN 1 END) = 0,
       'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL', NULL)
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'service_items'
);
SET @cms_timestamp_sql = IF(@cms_timestamp_changes = '', 'DO 0',
  CONCAT('ALTER TABLE `service_items` ', @cms_timestamp_changes));
PREPARE cms_timestamp_statement FROM @cms_timestamp_sql;
EXECUTE cms_timestamp_statement;
DEALLOCATE PREPARE cms_timestamp_statement;

SET @cms_timestamp_changes = (
  SELECT CONCAT_WS(', ',
    IF(COUNT(CASE WHEN COLUMN_NAME = 'created_at' THEN 1 END) = 0,
       'ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'updated_at' THEN 1 END) = 0,
       'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'deleted_at' THEN 1 END) = 0,
       'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL', NULL)
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portfolio'
);
SET @cms_timestamp_sql = IF(@cms_timestamp_changes = '', 'DO 0',
  CONCAT('ALTER TABLE `portfolio` ', @cms_timestamp_changes));
PREPARE cms_timestamp_statement FROM @cms_timestamp_sql;
EXECUTE cms_timestamp_statement;
DEALLOCATE PREPARE cms_timestamp_statement;

SET @cms_timestamp_changes = (
  SELECT CONCAT_WS(', ',
    IF(COUNT(CASE WHEN COLUMN_NAME = 'created_at' THEN 1 END) = 0,
       'ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'updated_at' THEN 1 END) = 0,
       'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'deleted_at' THEN 1 END) = 0,
       'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL', NULL)
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gallery'
);
SET @cms_timestamp_sql = IF(@cms_timestamp_changes = '', 'DO 0',
  CONCAT('ALTER TABLE `gallery` ', @cms_timestamp_changes));
PREPARE cms_timestamp_statement FROM @cms_timestamp_sql;
EXECUTE cms_timestamp_statement;
DEALLOCATE PREPARE cms_timestamp_statement;

SET @cms_timestamp_changes = (
  SELECT CONCAT_WS(', ',
    IF(COUNT(CASE WHEN COLUMN_NAME = 'created_at' THEN 1 END) = 0,
       'ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'updated_at' THEN 1 END) = 0,
       'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'deleted_at' THEN 1 END) = 0,
       'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL', NULL)
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'testimonials'
);
SET @cms_timestamp_sql = IF(@cms_timestamp_changes = '', 'DO 0',
  CONCAT('ALTER TABLE `testimonials` ', @cms_timestamp_changes));
PREPARE cms_timestamp_statement FROM @cms_timestamp_sql;
EXECUTE cms_timestamp_statement;
DEALLOCATE PREPARE cms_timestamp_statement;

SET @cms_timestamp_changes = (
  SELECT CONCAT_WS(', ',
    IF(COUNT(CASE WHEN COLUMN_NAME = 'created_at' THEN 1 END) = 0,
       'ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'updated_at' THEN 1 END) = 0,
       'ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', NULL),
    IF(COUNT(CASE WHEN COLUMN_NAME = 'deleted_at' THEN 1 END) = 0,
       'ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL', NULL)
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'uploads'
);
SET @cms_timestamp_sql = IF(@cms_timestamp_changes = '', 'DO 0',
  CONCAT('ALTER TABLE `uploads` ', @cms_timestamp_changes));
PREPARE cms_timestamp_statement FROM @cms_timestamp_sql;
EXECUTE cms_timestamp_statement;
DEALLOCATE PREPARE cms_timestamp_statement;
