import StorageService from "../services/storage-service.js";
import response from "../../../utils/response.js";
import { InvariantError } from "../../../exceptions/index.js";

export const uploadSingleImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new InvariantError("File gambar wajib disertakan dengan key 'image'"));
    }

    const folder = req.query.folder || "products";
    const uploadResult = await StorageService.uploadFile(req.file, folder);

    return response(res, 201, "Gambar berhasil diunggah", {
      ...uploadResult,
    });
  } catch (error) {
    return next(error);
  }
};

export const uploadMultipleImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return next(new InvariantError("Minimal satu file gambar harus disertakan dengan key 'images'"));
    }

    const folder = req.query.folder || "products";
    const uploadPromises = req.files.map((file) =>
      StorageService.uploadFile(file, folder)
    );

    const results = await Promise.all(uploadPromises);

    return response(res, 201, "Semua gambar berhasil diunggah", {
      images: results,
    });
  } catch (error) {
    return next(error);
  }
};
