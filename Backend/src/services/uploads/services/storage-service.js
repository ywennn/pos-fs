import { v4 as uuidv4 } from "uuid";
import path from "path";
import supabase, { SUPABASE_BUCKET } from "../../../config/supabase.js";
import { InvariantError } from "../../../exceptions/index.js";

class StorageService {
  async uploadFile(file, folder = "products") {
    if (!supabase) {
      throw new InvariantError(
        "Koneksi Supabase Storage belum dikonfigurasi. Pastikan SUPABASE_URL dan SUPABASE_KEY telah diisi di file .env"
      );
    }

    if (!file || !file.buffer) {
      throw new InvariantError("File gambar wajib diunggah");
    }

    const fileExt = path.extname(file.originalname).toLowerCase() || ".png";
    const fileName = `${folder}/${uuidv4()}${fileExt}`;

    const { data, error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      throw new InvariantError(`Gagal mengunggah file ke Supabase Storage: ${error.message}`);
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(fileName);

    return {
      fileName,
      storagePath: data.path,
      imageUrl: publicUrl,
    };
  }

  async deleteFile(storagePath) {
    if (!supabase || !storagePath) return false;

    const { error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .remove([storagePath]);

    if (error) {
      console.error(`Gagal menghapus file ${storagePath} dari Supabase:`, error);
      return false;
    }
    return true;
  }
}

export default new StorageService();
