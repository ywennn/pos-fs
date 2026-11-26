import pool from "../../../config/database.js";

class ProductRepository {
  async createProduct({
    name,
    categoryId,
    subcategoryId,
    sku,
    costPrice,
    isFeatured,
    shortDescription,
    description,
    price,
    imageUrl,
    sortOrder,
  }) {
    const query = `
      INSERT INTO products (
        name, category_id, subcategory_id, sku, cost_price, 
        is_featured, short_description, description, price, 
        image_url, sort_order
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
      RETURNING *
    `;
    const values = [
      name,
      categoryId,
      subcategoryId || null,
      sku || null,
      costPrice !== undefined ? costPrice : 0,
      isFeatured !== undefined ? isFeatured : false,
      shortDescription || null,
      description || null,
      price,
      imageUrl || null,
      sortOrder || 0,
    ];
    const { rows } = await pool.query(query, values);
    return rows[0];
  }

  async getAllProducts({ includeInactive = false } = {}) {
    let query = `
      SELECT p.*, 
             c.name AS category_name, 
             sc.name AS subcategory_name
      FROM products p
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN subcategories sc ON p.subcategory_id = sc.id
    `;
    if (!includeInactive) {
      query += " WHERE p.is_active = true";
    }
    query += " ORDER BY p.sort_order ASC, p.created_at DESC";

    const { rows } = await pool.query(query);
    return rows;
  }

  async getProductById(id) {
    const query = `
      SELECT p.*, 
             c.name AS category_name, 
             sc.name AS subcategory_name
      FROM products p
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN subcategories sc ON p.subcategory_id = sc.id
      WHERE p.id = $1
    `;
    const { rows } = await pool.query(query, [id]);
    if (!rows[0]) return null;

    const product = rows[0];
    const imagesQuery = `
      SELECT id, image_url, storage_path, type, caption, is_primary, sort_order, created_at
      FROM product_images
      WHERE product_id = $1
      ORDER BY sort_order ASC, created_at ASC
    `;
    const { rows: images } = await pool.query(imagesQuery, [id]);
    product.images = images;

    return product;
  }

  async getProductsByCategoryId(categoryId, { includeInactive = false } = {}) {
    let query = `
      SELECT p.*, 
             c.name AS category_name, 
             sc.name AS subcategory_name
      FROM products p
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN subcategories sc ON p.subcategory_id = sc.id
      WHERE p.category_id = $1
    `;
    if (!includeInactive) {
      query += " AND p.is_active = true";
    }
    query += " ORDER BY p.sort_order ASC, p.created_at DESC";

    const { rows } = await pool.query(query, [categoryId]);
    return rows;
  }

  async getProductsBySubcategoryId(subcategoryId, { includeInactive = false } = {}) {
    let query = `
      SELECT p.*, 
             c.name AS category_name, 
             sc.name AS subcategory_name
      FROM products p
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN subcategories sc ON p.subcategory_id = sc.id
      WHERE p.subcategory_id = $1
    `;
    if (!includeInactive) {
      query += " AND p.is_active = true";
    }
    query += " ORDER BY p.sort_order ASC, p.created_at DESC";

    const { rows } = await pool.query(query, [subcategoryId]);
    return rows;
  }

  async updateProduct(
    id,
    {
      name,
      categoryId,
      subcategoryId,
      sku,
      costPrice,
      isFeatured,
      shortDescription,
      description,
      price,
      imageUrl,
      isAvailable,
      sortOrder,
    }
  ) {
    const query = `
      UPDATE products 
      SET name = COALESCE($1, name),
          category_id = COALESCE($2, category_id),
          subcategory_id = $3,
          sku = COALESCE($4, sku),
          cost_price = COALESCE($5, cost_price),
          is_featured = COALESCE($6, is_featured),
          short_description = COALESCE($7, short_description),
          description = $8,
          price = COALESCE($9, price),
          image_url = $10,
          is_available = COALESCE($11, is_available),
          sort_order = COALESCE($12, sort_order),
          updated_at = NOW()
      WHERE id = $13 
      RETURNING *
    `;
    const values = [
      name || null,
      categoryId || null,
      subcategoryId !== undefined ? subcategoryId : null,
      sku !== undefined ? sku : null,
      costPrice !== undefined ? costPrice : null,
      isFeatured !== undefined ? isFeatured : null,
      shortDescription !== undefined ? shortDescription : null,
      description !== undefined ? description : null,
      price !== undefined ? price : null,
      imageUrl !== undefined ? imageUrl : null,
      isAvailable !== undefined ? isAvailable : null,
      sortOrder !== undefined ? sortOrder : null,
      id,
    ];
    const { rows } = await pool.query(query, values);
    return rows[0];
  }

  async softDeleteProduct(id) {
    const query = `
      UPDATE products SET is_active = false, updated_at = NOW()
      WHERE id = $1 RETURNING *
    `;
    const { rows } = await pool.query(query, [id]);
    return rows[0];
  }

  async restoreProduct(id) {
    const query = `
      UPDATE products SET is_active = true, updated_at = NOW()
      WHERE id = $1 RETURNING *
    `;
    const { rows } = await pool.query(query, [id]);
    return rows[0];
  }

  async verifyCategoryExists(categoryId) {
    const query = "SELECT id FROM categories WHERE id = $1";
    const { rows } = await pool.query(query, [categoryId]);
    return rows.length > 0;
  }

  async verifySubcategoryBelongsToCategory(subcategoryId, categoryId) {
    const query = "SELECT id FROM subcategories WHERE id = $1 AND category_id = $2";
    const { rows } = await pool.query(query, [subcategoryId, categoryId]);
    return rows.length > 0;
  }

  async verifySkuUnique(sku, excludeProductId = null) {
    if (!sku) return true;
    let query = "SELECT id FROM products WHERE sku = $1";
    const values = [sku];
    if (excludeProductId) {
      query += " AND id != $2";
      values.push(excludeProductId);
    }
    const { rows } = await pool.query(query, values);
    return rows.length === 0;
  }

  // ================= PRODUCT IMAGES METHODS =================

  async getProductImages(productId) {
    const query = `
      SELECT * FROM product_images
      WHERE product_id = $1
      ORDER BY sort_order ASC, created_at ASC
    `;
    const { rows } = await pool.query(query, [productId]);
    return rows;
  }

  async getProductImageById(imageId) {
    const query = "SELECT * FROM product_images WHERE id = $1";
    const { rows } = await pool.query(query, [imageId]);
    return rows[0] || null;
  }

  async addProductImage(
    productId,
    { imageUrl, storagePath, type = "GALLERY", caption, isPrimary = false, sortOrder = 0 }
  ) {
    if (isPrimary) {
      // Jika diset sebagai primary, reset primary lainnya untuk produk ini
      await pool.query(
        "UPDATE product_images SET is_primary = false WHERE product_id = $1",
        [productId]
      );
    }

    const query = `
      INSERT INTO product_images (
        product_id, image_url, storage_path, type, caption, is_primary, sort_order
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    const values = [
      productId,
      imageUrl,
      storagePath || null,
      type,
      caption || null,
      isPrimary,
      sortOrder,
    ];
    const { rows } = await pool.query(query, values);
    return rows[0];
  }

  async updateProductImage(imageId, { type, caption, isPrimary, sortOrder }) {
    const existing = await this.getProductImageById(imageId);
    if (!existing) return null;

    if (isPrimary) {
      await pool.query(
        "UPDATE product_images SET is_primary = false WHERE product_id = $1",
        [existing.product_id]
      );
    }

    const query = `
      UPDATE product_images
      SET type = COALESCE($1, type),
          caption = COALESCE($2, caption),
          is_primary = COALESCE($3, is_primary),
          sort_order = COALESCE($4, sort_order)
      WHERE id = $5
      RETURNING *
    `;
    const values = [
      type || null,
      caption !== undefined ? caption : null,
      isPrimary !== undefined ? isPrimary : null,
      sortOrder !== undefined ? sortOrder : null,
      imageId,
    ];
    const { rows } = await pool.query(query, values);
    return rows[0];
  }

  async deleteProductImage(imageId) {
    const query = "DELETE FROM product_images WHERE id = $1 RETURNING *";
    const { rows } = await pool.query(query, [imageId]);
    return rows[0] || null;
  }

  async setPrimaryProductImage(productId, imageId) {
    await pool.query(
      "UPDATE product_images SET is_primary = false WHERE product_id = $1",
      [productId]
    );
    const query = `
      UPDATE product_images SET is_primary = true WHERE id = $1 AND product_id = $2 RETURNING *
    `;
    const { rows } = await pool.query(query, [imageId, productId]);
    return rows[0] || null;
  }
}

export default new ProductRepository();
