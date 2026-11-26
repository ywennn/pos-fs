import pool from "../../../config/database.js";
import { InvariantError, NotFoundError } from "../../../exceptions/index.js";

class BillsRepository {
  /**
   * Helper untuk membuat Kode Bill unik: BILL-XXXX
   */
  generateBillCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let randomPart = "";
    for (let i = 0; i < 4; i++) {
      randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `BILL-${randomPart}`;
  }

  /**
   * Buat Bill baru
   */
  async createBill({
    customerName = "Pelanggan",
    orderType = "DINE_IN",
    notes = null,
  }) {
    let billCode = this.generateBillCode();

    // Pastikan bill_code unik
    let attempts = 0;
    while (attempts < 5) {
      const existing = await pool.query("SELECT id FROM bills WHERE bill_code = $1", [billCode]);
      if (existing.rows.length === 0) break;
      billCode = this.generateBillCode();
      attempts++;
    }

    const query = `
      INSERT INTO bills (
        bill_code, customer_name, order_type, status,
        subtotal, discount_amount, tax_amount, total_amount, notes
      )
      VALUES ($1, $2, $3, 'OPEN', 0, 0, 0, 0, $4)
      RETURNING *
    `;
    const { rows } = await pool.query(query, [billCode, customerName, orderType, notes]);
    return rows[0];
  }

  /**
   * Cari Bill berdasarkan kode (misal untuk fitur "Gabung Bill Teman")
   */
  async getBillByCode(billCode) {
    const cleanCode = billCode.trim().toUpperCase();
    const { rows } = await pool.query(
      "SELECT * FROM bills WHERE UPPER(bill_code) = $1",
      [cleanCode]
    );
    if (!rows.length) return null;
    return this.getBillById(rows[0].id);
  }

  /**
   * Detail Bill lengkap dengan seluruh pesanan, item, dan pembayaran terkait
   */
  async getBillById(id) {
    const billQuery = `SELECT * FROM bills WHERE id = $1`;
    const { rows: billRows } = await pool.query(billQuery, [id]);
    if (!billRows.length) return null;
    const bill = billRows[0];

    // Ambil seluruh orders yang terhubung ke bill ini
    const ordersQuery = `
      SELECT o.*,
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', oi.id,
                   'product_id', oi.product_id,
                   'product_name', oi.product_name,
                   'product_price', oi.product_price,
                   'quantity', oi.quantity,
                   'subtotal', oi.subtotal,
                   'notes', oi.notes
                 ) ORDER BY oi.created_at ASC
               ) FILTER (WHERE oi.id IS NOT NULL),
               '[]'
             ) AS items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.bill_id = $1
      GROUP BY o.id
      ORDER BY o.created_at ASC
    `;
    const { rows: orderRows } = await pool.query(ordersQuery, [id]);

    // Ambil payments yang terhubung ke bill ini atau ke order-order di bill ini
    const paymentsQuery = `
      SELECT * FROM payments 
      WHERE bill_id = $1 
         OR order_id = ANY(SELECT id FROM orders WHERE bill_id = $1)
      ORDER BY created_at DESC
    `;
    const { rows: paymentRows } = await pool.query(paymentsQuery, [id]);

    return {
      ...bill,
      orders: orderRows,
      payments: paymentRows,
    };
  }

  /**
   * Ambil daftar semua Bill (untuk Dashboard Kasir)
   */
  async getAllBills({ status, orderType, limit = 50, offset = 0 } = {}) {
    let query = `
      SELECT b.*,
             COUNT(DISTINCT o.id) AS total_orders,
             COALESCE(SUM(o.total_amount), 0) AS current_total,
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', o.id,
                   'order_number', o.order_number,
                   'customer_name', o.customer_name,
                   'queue_number', o.queue_number,
                   'status', o.status,
                   'total_amount', o.total_amount
                 ) ORDER BY o.created_at ASC
               ) FILTER (WHERE o.id IS NOT NULL),
               '[]'
             ) AS orders_summary
      FROM bills b
      LEFT JOIN orders o ON b.id = o.bill_id AND o.status != 'CANCELLED'
      WHERE 1=1
    `;
    const values = [];

    if (status) {
      values.push(status);
      query += ` AND b.status = $${values.length}`;
    }
    if (orderType) {
      values.push(orderType);
      query += ` AND b.order_type = $${values.length}`;
    }

    query += `
      GROUP BY b.id
      ORDER BY b.created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `;
    values.push(limit, offset);

    const { rows } = await pool.query(query, values);
    return rows;
  }

  /**
   * Hitung ulang total amount bill dari seluruh order aktifnya
   */
  async recalculateBillTotal(billId) {
    const calcQuery = `
      SELECT 
        COALESCE(SUM(subtotal), 0) AS subtotal,
        COALESCE(SUM(discount_amount), 0) AS discount_amount,
        COALESCE(SUM(tax_amount), 0) AS tax_amount,
        COALESCE(SUM(total_amount), 0) AS total_amount
      FROM orders
      WHERE bill_id = $1 AND status != 'CANCELLED'
    `;
    const { rows: calcRows } = await pool.query(calcQuery, [billId]);
    const calc = calcRows[0];

    const updateQuery = `
      UPDATE bills
      SET subtotal = $1,
          discount_amount = $2,
          tax_amount = $3,
          total_amount = $4,
          updated_at = NOW()
      WHERE id = $5
      RETURNING *
    `;
    const { rows } = await pool.query(updateQuery, [
      calc.subtotal,
      calc.discount_amount,
      calc.tax_amount,
      calc.total_amount,
      billId,
    ]);
    return rows[0];
  }

  /**
   * Gabungkan beberapa Bill menjadi satu (Merge Bill)
   */
  async mergeBills({ targetBillId, sourceBillIds = [] }) {
    if (!sourceBillIds.length) {
      throw new InvariantError("Pilih minimal satu bill sumber untuk digabungkan");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Cek target bill
      const targetRes = await client.query("SELECT * FROM bills WHERE id = $1", [targetBillId]);
      if (!targetRes.rows.length) {
        throw new NotFoundError("Target bill tidak ditemukan");
      }
      const targetBill = targetRes.rows[0];

      // Pindahkan semua orders dari source bills ke target bill
      await client.query(
        `UPDATE orders
         SET bill_id = $1,
             bill_code = $2,
             updated_at = NOW()
         WHERE bill_id = ANY($3::uuid[])`,
        [targetBill.id, targetBill.bill_code, sourceBillIds]
      );

      // Tandai source bills sebagai CANCELLED dengan catatan telah dimerge
      await client.query(
        `UPDATE bills
         SET status = 'CANCELLED',
             notes = COALESCE(notes, '') || ' [Dimerge ke ' || $1 || ']',
             closed_at = NOW(),
             updated_at = NOW()
         WHERE id = ANY($2::uuid[])`,
        [targetBill.bill_code, sourceBillIds]
      );

      await client.query("COMMIT");

      // Hitung ulang total target bill
      return this.recalculateBillTotal(targetBillId);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Selesaikan/Tutup Bill (Tandai PAID)
   */
  async closeBill(billId, { status = "PAID", paidAmount = null } = {}) {
    const bill = await this.getBillById(billId);
    if (!bill) {
      throw new NotFoundError("Bill tidak ditemukan");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const finalPaid = paidAmount !== null ? Number(paidAmount) : Number(bill.total_amount);

      const updateBillQuery = `
        UPDATE bills
        SET status = $1,
            paid_amount = $2,
            closed_at = NOW(),
            updated_at = NOW()
        WHERE id = $3
        RETURNING *
      `;
      const { rows } = await client.query(updateBillQuery, [status, finalPaid, billId]);

      // Update seluruh order yang terhubung di bill ini ke PAID jika bill lunas
      if (status === "PAID") {
        await client.query(
          `UPDATE orders
           SET status = 'PAID',
               paid_at = COALESCE(paid_at, NOW()),
               updated_at = NOW()
           WHERE bill_id = $1 AND status = 'PENDING'`,
          [billId]
        );
      }

      await client.query("COMMIT");
      return rows[0];
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

export default new BillsRepository();
