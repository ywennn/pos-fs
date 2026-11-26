import SettingsRepository from "../repositories/settings-repositories.js";
import response from "../../../utils/response.js";

const getSettings = async (req, res, next) => {
  try {
    const data = await SettingsRepository.getAllSettings();
    return response(res, 200, "Berhasil mendapatkan pengaturan aplikasi", data);
  } catch (error) {
    return next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const settingsPayload = req.body;
    if (!settingsPayload || typeof settingsPayload !== "object") {
      return res.status(400).json({ status: "fail", message: "Payload harus berupa objek" });
    }

    const updated = await SettingsRepository.updateBatchSettings(settingsPayload);
    const all = await SettingsRepository.getAllSettings();

    return response(res, 200, "Pengaturan berhasil diperbarui", {
      updated,
      settings: all.settings,
    });
  } catch (error) {
    return next(error);
  }
};

export { getSettings, updateSettings };
