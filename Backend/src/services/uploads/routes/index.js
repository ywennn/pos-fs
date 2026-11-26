import { Router } from "express";
import auth from "../../../middlewares/auth.js";
import guard from "../../../middlewares/guard.js";
import { upload, handleUploadError } from "../../../middlewares/upload.js";
import {
  uploadSingleImage,
  uploadMultipleImages,
} from "../controller/upload-controller.js";

const router = Router();

// Endpoint upload gambar tunggal (misal: thumbnail produk, poster, foto kategori)
router.post(
  "/uploads",
  auth,
  guard("ADMIN"),
  upload.single("image"),
  handleUploadError,
  uploadSingleImage
);

// Endpoint upload banyak gambar sekaligus (misal: galeri produk)
router.post(
  "/uploads/multiple",
  auth,
  guard("ADMIN"),
  upload.array("images", 10),
  handleUploadError,
  uploadMultipleImages
);

export default router;
