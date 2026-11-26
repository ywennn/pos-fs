import pool from "../../../config/database.js";

class SettingsRepository {
  async getAllSettings() {
    const { rows } = await pool.query(
      "SELECT key, value, description, updated_at FROM app_settings ORDER BY key ASC"
    );
    const settings = {};
    rows.forEach((r) => {
      settings[r.key] = r.value;
    });
    return {
      settings,
      raw: rows,
    };
  }

  async getSetting(key) {
    const { rows } = await pool.query(
      "SELECT key, value, description FROM app_settings WHERE key = $1",
      [key]
    );
    return rows[0] || null;
  }

  async updateSetting(key, value, description = null) {
    const query = `
      INSERT INTO app_settings (key, value, description, updated_at)
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value,
          description = COALESCE(EXCLUDED.description, app_settings.description),
          updated_at = NOW()
      RETURNING *
    `;
    const { rows } = await pool.query(query, [key, String(value), description]);
    return rows[0];
  }

  async updateBatchSettings(settingsObj) {
    const results = [];
    for (const [key, value] of Object.entries(settingsObj)) {
      if (value !== undefined) {
        const updated = await this.updateSetting(key, value);
        results.push(updated);
      }
    }
    return results;
  }
}

export default new SettingsRepository();
