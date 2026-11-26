/**
 * Migration: App Settings & Static QRIS
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  pgm.createTable("app_settings", {
    key: {
      type: "varchar(50)",
      primaryKey: true,
    },
    value: {
      type: "text",
      notNull: true,
    },
    description: {
      type: "text",
      notNull: false,
    },
    updated_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  // Seed default settings
  pgm.sql(`
    INSERT INTO app_settings (key, value, description)
    VALUES 
      ('static_qris_image_url', '', 'URL gambar QRIS Statis kedai'),
      ('store_name', 'Kedai Asoka', 'Nama resmi kedai'),
      ('store_address', 'Jl. Asoka No. 1', 'Alamat kedai'),
      ('store_phone', '08123456789', 'Nomor kontak kedai')
    ON CONFLICT (key) DO NOTHING;
  `);
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.dropTable("app_settings");
};
