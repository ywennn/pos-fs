/**
 * Migration: Billing System, Queue Numbers, and App Settings
 * Supports: Open Bill, Merge/Split Bill, Daily Queue Numbers, Static QRIS
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  // 1. Tabel bills (Manajemen Tagihan & Open Bill)
  pgm.createTable("bills", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    bill_code: {
      type: "varchar(20)",
      notNull: true,
      unique: true,
    },
    customer_name: {
      type: "varchar(100)",
      notNull: true,
      default: "Pelanggan",
    },
    order_type: {
      type: "varchar(20)",
      notNull: true,
      default: "DINE_IN", // DINE_IN, TAKEAWAY
    },
    status: {
      type: "varchar(20)",
      notNull: true,
      default: "OPEN", // OPEN, PAID, CANCELLED
    },
    subtotal: {
      type: "numeric(12, 2)",
      notNull: true,
      default: 0,
    },
    discount_amount: {
      type: "numeric(12, 2)",
      notNull: true,
      default: 0,
    },
    tax_amount: {
      type: "numeric(12, 2)",
      notNull: true,
      default: 0,
    },
    total_amount: {
      type: "numeric(12, 2)",
      notNull: true,
      default: 0,
    },
    notes: {
      type: "text",
      notNull: false,
    },
    opened_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
    closed_at: {
      type: "timestamptz",
      notNull: false,
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
    updated_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.createIndex("bills", "bill_code");
  pgm.createIndex("bills", "status");
  pgm.createIndex("bills", "created_at");

  // 2. Tambah kolom pada tabel orders
  pgm.addColumns("orders", {
    bill_id: {
      type: "uuid",
      notNull: false,
      references: '"bills"',
      onDelete: "SET NULL",
    },
    bill_code: {
      type: "varchar(20)",
      notNull: false,
    },
    order_type: {
      type: "varchar(20)",
      notNull: true,
      default: "DINE_IN", // DINE_IN, TAKEAWAY
    },
    billing_mode: {
      type: "varchar(20)",
      notNull: true,
      default: "DIRECT", // DIRECT (Bayar Langsung), OPEN_BILL
    },
    queue_number: {
      type: "integer",
      notNull: false,
    },
  });

  pgm.createIndex("orders", "bill_id");
  pgm.createIndex("orders", "bill_code");
  pgm.createIndex("orders", "queue_number");

  // 3. Tambah kolom pada tabel payments
  pgm.addColumns("payments", {
    bill_id: {
      type: "uuid",
      notNull: false,
      references: '"bills"',
      onDelete: "SET NULL",
    },
    confirmed_by: {
      type: "uuid",
      notNull: false,
      references: '"users"',
      onDelete: "SET NULL",
    },
  });

  pgm.createIndex("payments", "bill_id");

  // 4. Tabel app_settings (Pengaturan Aplikasi & QRIS Statis)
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
  pgm.dropColumns("payments", ["bill_id", "confirmed_by"]);
  pgm.dropColumns("orders", ["bill_id", "bill_code", "order_type", "billing_mode", "queue_number"]);
  pgm.dropTable("bills");
};
