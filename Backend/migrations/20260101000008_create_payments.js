/**
 * Migration: Payments Table
 * Supports: Cash Payments & Static Store QRIS
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  pgm.createTable("payments", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    order_id: {
      type: "uuid",
      notNull: false, // Nullable untuk pembayaran per Bill utuh
      references: '"orders"',
      onDelete: "CASCADE",
    },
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
    payment_method: {
      type: "varchar(20)",
      notNull: true, // CASH, QRIS
    },
    payment_provider: {
      type: "varchar(30)",
      notNull: true,
      default: "CASH", // CASH, STATIC_QRIS
    },
    payment_status: {
      type: "varchar(30)",
      notNull: true,
      default: "PENDING_CONFIRMATION", // PENDING, PENDING_CONFIRMATION, PAID, REJECTED, EXPIRED, FAILED
    },
    amount: {
      type: "numeric(12, 2)",
      notNull: true,
    },
    transaction_id: {
      type: "varchar(100)",
      notNull: false,
    },
    payment_reference: {
      type: "varchar(100)",
      notNull: false,
    },
    qr_code_url: {
      type: "text",
      notNull: false,
    },
    qr_code_string: {
      type: "text",
      notNull: false,
    },
    expires_at: {
      type: "timestamptz",
      notNull: false,
    },
    paid_at: {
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

  pgm.createIndex("payments", "order_id");
  pgm.createIndex("payments", "bill_id");
  pgm.createIndex("payments", "confirmed_by");
  pgm.createIndex("payments", "payment_reference");
  pgm.createIndex("payments", "payment_status");
  pgm.createIndex("payments", "created_at");
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.dropTable("payments");
};
