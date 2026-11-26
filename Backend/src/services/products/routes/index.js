import { Router } from "express";
import validate from "../../../middlewares/validate.js";
import guard from "../../../middlewares/guard.js";
import auth from "../../../middlewares/auth.js";
import { upload, handleUploadError } from "../../../middlewares/upload.js";
import {
  createProductSchema,
  updateProductSchema,
  createProductImageSchema,
  updateProductImageSchema,
} from "../validator/index.js";
import {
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
} from "../controller/products-controller.js";

const router = Router();

// ================= PUBLIC ROUTES =================
router.get("/products", getAllProducts);
router.get("/products/category/:categoryId", getProductsByCategory);
router.get("/products/subcategory/:subcategoryId", getProductsBySubcategory);
router.get("/products/:id", getProductById);
router.get("/products/:id/images", getProductImages);

// ================= ADMIN ONLY ROUTES (PRODUCTS) =================
router.post(
  "/products",
  auth,
  guard("ADMIN"),
  validate(createProductSchema),
  createProduct
);

router.put(
  "/products/:id",
  auth,
  guard("ADMIN"),
  validate(updateProductSchema),
  updateProduct
);

router.delete("/products/:id", auth, guard("ADMIN"), deleteProduct);
router.put("/products/:id/restore", auth, guard("ADMIN"), restoreProduct);

// ================= ADMIN ONLY ROUTES (PRODUCT IMAGES / POSTERS) =================
// 1. Upload langsung file gambar/poster ke Supabase & simpan ke produk
router.post(
  "/products/:id/images/upload",
  auth,
  guard("ADMIN"),
  upload.single("image"),
  handleUploadError,
  uploadAndAddProductImage
);

// 2. Tambah data gambar (jika sudah di-upload sebelumnya via /uploads)
router.post(
  "/products/:id/images",
  auth,
  guard("ADMIN"),
  validate(createProductImageSchema),
  addProductImage
);

// 3. Update detail gambar (tipe, urutan, caption, primary status)
router.put(
  "/products/:id/images/:imageId",
  auth,
  guard("ADMIN"),
  validate(updateProductImageSchema),
  updateProductImage
);

// 4. Hapus gambar produk (otomatis hapus dari Supabase Storage jika ada)
router.delete(
  "/products/:id/images/:imageId",
  auth,
  guard("ADMIN"),
  deleteProductImage
);

export default router;
