/**
 * Migration: Billing System & Open Bill Management
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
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
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.dropTable("bills");
};
