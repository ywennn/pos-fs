export function getErrorMessage(error, fallback = "Terjadi kesalahan. Coba lagi.") {
  if (error?.response) {
    return error.response.data?.message ?? fallback;
  }
  if (error?.request) {
    return "Tidak dapat terhubung ke server. Periksa koneksi Anda.";
  }
  return error?.message ?? fallback;
}