import ProductRepository from "../repositories/products-repositories.js";
import StorageService from "../../uploads/services/storage-service.js";
import response from "../../../utils/response.js";
import { InvariantError, NotFoundError } from "../../../exceptions/index.js";
import AuditLogService from "../../auditLogs/services/audit-log-service.js";

const getAllProducts = async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === "true" && req.user?.role === "ADMIN";
    const products = await ProductRepository.getAllProducts({ includeInactive });
    return response(res, 200, "Berhasil mendapatkan semua produk", {
      products,
    });
  } catch (error) {
    return next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await ProductRepository.getProductById(id);
    if (!product || (!product.is_active && req.user?.role !== "ADMIN")) {
      return next(new NotFoundError("Produk tidak ditemukan"));
    }
    return response(res, 200, "Berhasil mendapatkan produk", {
      product,
    });
  } catch (error) {
    return next(error);
  }
};

const getProductsByCategory = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    const categoryExists = await ProductRepository.verifyCategoryExists(categoryId);
    if (!categoryExists) {
      return next(new NotFoundError("Kategori tidak ditemukan"));
    }

    const includeInactive = req.query.includeInactive === "true" && req.user?.role === "ADMIN";
    const products = await ProductRepository.getProductsByCategoryId(categoryId, { includeInactive });
    return response(res, 200, "Berhasil mendapatkan produk berdasarkan kategori", {
      products,
    });
  } catch (error) {
    return next(error);
  }
};

const getProductsBySubcategory = async (req, res, next) => {
  try {
    const { subcategoryId } = req.params;
    const includeInactive = req.query.includeInactive === "true" && req.user?.role === "ADMIN";
    const products = await ProductRepository.getProductsBySubcategoryId(subcategoryId, { includeInactive });
    return response(res, 200, "Berhasil mendapatkan produk berdasarkan subkategori", {
      products,
    });
  } catch (error) {
    return next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const {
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
    } = req.validated;

    const categoryExists = await ProductRepository.verifyCategoryExists(categoryId);
    if (!categoryExists) {
      return next(new NotFoundError("Kategori tidak ditemukan"));
    }

    if (subcategoryId) {
      const isSubcategoryValid = await ProductRepository.verifySubcategoryBelongsToCategory(
        subcategoryId,
        categoryId
      );
      if (!isSubcategoryValid) {
        return next(
          new InvariantError("Subkategori tidak valid atau tidak termasuk dalam kategori yang dipilih")
        );
      }
    }

    if (sku) {
      const isSkuUnique = await ProductRepository.verifySkuUnique(sku);
      if (!isSkuUnique) {
        return next(new InvariantError(`SKU/Barcode '${sku}' sudah digunakan oleh produk lain`));
      }
    }

    const product = await ProductRepository.createProduct({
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
    });

    AuditLogService.recordActivity(req, {
      action: "CREATE",
      module: "PRODUCTS",
      entityType: "PRODUCT",
      entityId: product.id,
      description: `Menambahkan produk baru '${product.name}'`,
      newData: product,
    });

    return response(res, 201, "Produk berhasil dibuat", {
      product,
    });
  } catch (error) {
    return next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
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
    } = req.validated;

    const existingProduct = await ProductRepository.getProductById(id);
    if (!existingProduct) {
      return next(new NotFoundError("Produk tidak ditemukan"));
    }

    const targetCategoryId = categoryId || existingProduct.category_id;
    if (categoryId) {
      const categoryExists = await ProductRepository.verifyCategoryExists(targetCategoryId);
      if (!categoryExists) {
        return next(new NotFoundError("Kategori tidak ditemukan"));
      }
    }

    const targetSubcategoryId =
      subcategoryId !== undefined ? subcategoryId : existingProduct.subcategory_id;

    if (targetSubcategoryId) {
      const isSubcategoryValid = await ProductRepository.verifySubcategoryBelongsToCategory(
        targetSubcategoryId,
        targetCategoryId
      );
      if (!isSubcategoryValid) {
        return next(
          new InvariantError("Subkategori tidak valid atau tidak termasuk dalam kategori yang dipilih")
        );
      }
    }

    if (sku && sku !== existingProduct.sku) {
      const isSkuUnique = await ProductRepository.verifySkuUnique(sku, id);
      if (!isSkuUnique) {
        return next(new InvariantError(`SKU/Barcode '${sku}' sudah digunakan oleh produk lain`));
      }
    }

    const product = await ProductRepository.updateProduct(id, {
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
    });

    AuditLogService.recordActivity(req, {
      action: "UPDATE",
      module: "PRODUCTS",
      entityType: "PRODUCT",
      entityId: id,
      description: `Memperbarui data produk '${existingProduct.name}'`,
      oldData: existingProduct,
      newData: product,
    });

    return response(res, 200, "Produk berhasil diperbarui", {
      product,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await ProductRepository.softDeleteProduct(id);
    if (!product) {
      return next(new NotFoundError("Produk tidak ditemukan"));
    }

    AuditLogService.recordActivity(req, {
      action: "DELETE",
      module: "PRODUCTS",
      entityType: "PRODUCT",
      entityId: id,
      description: `Menonaktifkan produk ID ${id}`,
      oldData: product,
    });

    return response(res, 200, "Produk berhasil dihapus", {
      product,
    });
  } catch (error) {
    return next(error);
  }
};

const restoreProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await ProductRepository.restoreProduct(id);
    if (!product) {
      return next(new NotFoundError("Produk tidak ditemukan"));
    }
    return response(res, 200, "Produk berhasil dipulihkan", {
      product,
    });
  } catch (error) {
    return next(error);
  }
};

// ================= PRODUCT IMAGES CONTROLLER =================

const getProductImages = async (req, res, next) => {
  try {
    const { id: productId } = req.params;
    const product = await ProductRepository.getProductById(productId);
    if (!product) {
      return next(new NotFoundError("Produk tidak ditemukan"));
    }

    const images = await ProductRepository.getProductImages(productId);
    return response(res, 200, "Berhasil mendapatkan gambar produk", {
      images,
    });
  } catch (error) {
    return next(error);
  }
};

const addProductImage = async (req, res, next) => {
  try {
    const { id: productId } = req.params;
    const product = await ProductRepository.getProductById(productId);
    if (!product) {
      return next(new NotFoundError("Produk tidak ditemukan"));
    }

    const { imageUrl, storagePath, type, caption, isPrimary, sortOrder } = req.validated;
    const image = await ProductRepository.addProductImage(productId, {
      imageUrl,
      storagePath,
      type,
      caption,
      isPrimary,
      sortOrder,
    });

    // Jika diset sebagai primary, otomatis update juga image_url di tabel products
    if (isPrimary) {
      await ProductRepository.updateProduct(productId, { imageUrl });
    }

    return response(res, 201, "Gambar produk berhasil ditambahkan", {
      image,
    });
  } catch (error) {
    return next(error);
  }
};

const uploadAndAddProductImage = async (req, res, next) => {
  try {
    const { id: productId } = req.params;
    const product = await ProductRepository.getProductById(productId);
    if (!product) {
      return next(new NotFoundError("Produk tidak ditemukan"));
    }

    if (!req.file) {
      return next(new InvariantError("File gambar wajib disertakan dengan key 'image'"));
    }

    const type = req.body.type || "GALLERY";
    const caption = req.body.caption || null;
    const isPrimary = req.body.isPrimary === "true" || req.body.isPrimary === true;
    const sortOrder = parseInt(req.body.sortOrder, 10) || 0;

    // Upload ke Supabase
    const uploadResult = await StorageService.uploadFile(req.file, `products/${productId}`);

    // Simpan ke database
    const image = await ProductRepository.addProductImage(productId, {
      imageUrl: uploadResult.imageUrl,
      storagePath: uploadResult.storagePath,
      type,
      caption,
      isPrimary,
      sortOrder,
    });

    // Update thumbnail products jika primary
    if (isPrimary) {
      await ProductRepository.updateProduct(productId, { imageUrl: uploadResult.imageUrl });
    }

    return response(res, 201, "Gambar berhasil diunggah dan ditambahkan ke produk", {
      image,
    });
  } catch (error) {
    return next(error);
  }
};

const updateProductImage = async (req, res, next) => {
  try {
    const { imageId } = req.params;
    const existing = await ProductRepository.getProductImageById(imageId);
    if (!existing) {
      return next(new NotFoundError("Gambar produk tidak ditemukan"));
    }

    const { type, caption, isPrimary, sortOrder } = req.validated;
    const updated = await ProductRepository.updateProductImage(imageId, {
      type,
      caption,
      isPrimary,
      sortOrder,
    });

    if (isPrimary) {
      await ProductRepository.updateProduct(existing.product_id, { imageUrl: existing.image_url });
    }

    return response(res, 200, "Detail gambar berhasil diperbarui", {
      image: updated,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteProductImage = async (req, res, next) => {
  try {
    const { imageId } = req.params;
    const existing = await ProductRepository.getProductImageById(imageId);
    if (!existing) {
      return next(new NotFoundError("Gambar produk tidak ditemukan"));
    }

    if (existing.storage_path) {
      await StorageService.deleteFile(existing.storage_path);
    }

    await ProductRepository.deleteProductImage(imageId);

    return response(res, 200, "Gambar produk berhasil dihapus");
  } catch (error) {
    return next(error);
  }
};

export {
  getAllProducts,
  getProductById,
  getProductsByCategory,
  getProductsBySubcategory,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  getProductImages,
  addProductImage,
  uploadAndAddProductImage,
  updateProductImage,
  deleteProductImage,
};
