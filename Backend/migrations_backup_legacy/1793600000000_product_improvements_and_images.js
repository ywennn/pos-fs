/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  // 1. Tambah kolom pendukung POS pada tabel products
  pgm.addColumns("products", {
    sku: {
      type: "varchar(50)",
      notNull: false,
      unique: true,
    },
    cost_price: {
      type: "integer",
      notNull: true,
      default: 0,
      check: "cost_price >= 0",
    },
    is_featured: {
      type: "boolean",
      notNull: true,
      default: false,
    },
    short_description: {
      type: "varchar(255)",
      notNull: false,
    },
  });

  // 2. Tambah index performa untuk products (pencarian kasir & filtering kategori)
  pgm.createIndex("products", "category_id", { name: "idx_products_category_id" });
  pgm.createIndex("products", "subcategory_id", { name: "idx_products_subcategory_id" });
  pgm.createIndex("products", ["is_active", "is_available"], {
    name: "idx_products_is_active_available",
  });
  pgm.createIndex("products", "name", { name: "idx_products_name" });

  // 3. Buat tabel product_images untuk detail galeri, poster Kiosk, dan banner
  pgm.createTable("product_images", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    product_id: {
      type: "uuid",
      notNull: true,
      references: '"products"',
      onDelete: "CASCADE",
    },
    image_url: {
      type: "text",
      notNull: true,
    },
    storage_path: {
      type: "text",
      notNull: false,
    },
    type: {
      type: "varchar(30)",
      notNull: true,
      default: "GALLERY", // POSTER, GALLERY, BANNER, THUMBNAIL
    },
    caption: {
      type: "varchar(150)",
      notNull: false,
    },
    is_primary: {
      type: "boolean",
      notNull: true,
      default: false,
    },
    sort_order: {
      type: "integer",
      notNull: true,
      default: 0,
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  // 4. Index performa untuk product_images
  pgm.createIndex("product_images", "product_id", {
    name: "idx_product_images_product_id",
  });
  pgm.createIndex("product_images", ["product_id", "type"], {
    name: "idx_product_images_product_id_type",
  });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.dropTable("product_images");

  pgm.dropIndex("products", "name", { name: "idx_products_name" });
  pgm.dropIndex("products", ["is_active", "is_available"], {
    name: "idx_products_is_active_available",
  });
  pgm.dropIndex("products", "subcategory_id", {
    name: "idx_products_subcategory_id",
  });
  pgm.dropIndex("products", "category_id", {
    name: "idx_products_category_id",
  });

  pgm.dropColumns("products", [
    "sku",
    "cost_price",
    "is_featured",
    "short_description",
  ]);
};
