import multer from "multer";
import { InvariantError } from "../exceptions/index.js";

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new InvariantError(
        "Format file tidak didukung! Hanya gambar JPG, PNG, WEBP, dan GIF yang diperbolehkan."
      ),
      false
    );
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // Maksimal 5 MB
  },
  fileFilter,
});

export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(new InvariantError("Ukuran file terlalu besar! Maksimal 5 MB"));
    }
    return next(new InvariantError(`Kesalahan upload: ${err.message}`));
  }
  next(err);
};
