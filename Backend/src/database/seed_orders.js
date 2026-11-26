import pool from "../config/database.js";

async function seedOrders() {
  const client = await pool.connect();
  try {
    console.log("🌱 Memulai seeding data Pesanan (Orders)...");
    await client.query("BEGIN");

    // 1. Ambil daftar produk yang ada di database
    const productsRes = await client.query(
      `SELECT id, name, price FROM products WHERE is_active = true ORDER BY name ASC`
    );
    const products = productsRes.rows;

    if (products.length === 0) {
      throw new Error("Tabel products masih kosong! Jalankan 'npm run seed' terlebih dahulu.");
    }

    // Ambil opsi tambahan (options) jika ada
    const optionsRes = await client.query(
      `SELECT ov.id, ov.group_id, ov.name AS value_name, ov.price_delta, og.name AS group_name
       FROM option_values ov
       JOIN option_groups og ON ov.group_id = og.id`
    );
    const options = optionsRes.rows;

    // Ambil user jika ada (untuk cashier)
    const userRes = await client.query(`SELECT id FROM users LIMIT 1`);
    const cashierId = userRes.rows[0]?.id || null;

    // 2. Data Pelanggan & Skenario Pesanan
    const orderScenarios = [
      {
        customerName: "PRESIDEN PARKO",
        source: "KIOSK",
        orderType: "DINE_IN",
        status: "COMPLETED",
        paymentMethod: "QRIS",
        queueNumber: 1,
        hoursAgo: 4,
        items: [
          { productIndex: 0, quantity: 2, notes: "Sedikit manis ya mas" },
          { productIndex: 5, quantity: 1, notes: "Goreng garing" },
        ],
      },
      {
        customerName: "Raden Mas Danang",
        source: "CASHIER",
        orderType: "DINE_IN",
        status: "COMPLETED",
        paymentMethod: "CASH",
        queueNumber: 2,
        hoursAgo: 3,
        items: [
          { productIndex: 1, quantity: 1, notes: "Kopi klotok kental" },
          { productIndex: 6, quantity: 1, notes: "Sambal kecap banyakin" },
        ],
      },
      {
        customerName: "Siti Rahmawati",
        source: "KIOSK",
        orderType: "TAKEAWAY",
        status: "PAID",
        paymentMethod: "QRIS",
        queueNumber: 3,
        hoursAgo: 2,
        items: [
          { productIndex: 2, quantity: 2, notes: "Es dipisah" },
          { productIndex: 7, quantity: 1, notes: null },
        ],
      },
      {
        customerName: "Dimas Prasetyo",
        source: "KIOSK",
        orderType: "DINE_IN",
        status: "PROCESSING",
        paymentMethod: "CASH",
        queueNumber: 4,
        hoursAgo: 1,
        items: [
          { productIndex: 8, quantity: 1, notes: "Bakmi kuah pedas sedang" },
          { productIndex: 3, quantity: 1, notes: "Wedang uwuh hangat" },
        ],
      },
      {
        customerName: "Anisa Larasati",
        source: "KIOSK",
        orderType: "TAKEAWAY",
        status: "PENDING",
        paymentMethod: "QRIS",
        queueNumber: 5,
        hoursAgo: 0.5,
        items: [
          { productIndex: 0, quantity: 1, notes: "Less sugar 50%" },
        ],
      },
      {
        customerName: "Arya Kamandanu",
        source: "CASHIER",
        orderType: "DINE_IN",
        status: "COMPLETED",
        paymentMethod: "CASH",
        queueNumber: 6,
        hoursAgo: 5,
        items: [
          { productIndex: 9, quantity: 2, notes: "Babat gongso gurih" },
          { productIndex: 4, quantity: 2, notes: "Teh nasgitel" },
        ],
      },
    ];

    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");

    for (let i = 0; i < orderScenarios.length; i++) {
      const scen = orderScenarios[i];
      const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
      const orderNumber = `ORD-${todayStr}-${randomCode}`;

      const createdAt = new Date(Date.now() - scen.hoursAgo * 3600 * 1000);
      const paidAt = scen.status !== "PENDING" ? new Date(createdAt.getTime() + 2 * 60 * 1000) : null;
      const completedAt = scen.status === "COMPLETED" ? new Date(createdAt.getTime() + 15 * 60 * 1000) : null;

      // Hitung total item
      let subtotal = 0;
      const orderItemsToInsert = [];

      for (const itemScen of scen.items) {
        const prod = products[itemScen.productIndex % products.length];
        const itemPrice = Number(prod.price);
        const itemSubtotal = itemPrice * itemScen.quantity;
        subtotal += itemSubtotal;

        orderItemsToInsert.push({
          productId: prod.id,
          productName: prod.name,
          productPrice: itemPrice,
          quantity: itemScen.quantity,
          subtotal: itemSubtotal,
          notes: itemScen.notes,
        });
      }

      const totalAmount = subtotal;

      // 1. Insert orders
      const orderRes = await client.query(
        `INSERT INTO orders (
          order_number, customer_name, source, order_type, billing_mode,
          queue_number, status, subtotal, discount_amount, tax_amount,
          total_amount, cashier_id, created_at, paid_at, completed_at
        )
        VALUES ($1, $2, $3, $4, 'DIRECT', $5, $6, $7, 0, 0, $8, $9, $10, $11, $12)
        RETURNING id`,
        [
          orderNumber,
          scen.customerName,
          scen.source,
          scen.orderType,
          scen.queueNumber,
          scen.status,
          subtotal,
          totalAmount,
          cashierId,
          createdAt,
          paidAt,
          completedAt,
        ]
      );
      const orderId = orderRes.rows[0].id;

      // 2. Insert order_items
      for (const oi of orderItemsToInsert) {
        const oiRes = await client.query(
          `INSERT INTO order_items (
            order_id, product_id, product_name, product_price,
            options_total, quantity, subtotal, notes, created_at
          )
          VALUES ($1, $2, $3, $4, 0, $5, $6, $7, $8)
          RETURNING id`,
          [
            orderId,
            oi.productId,
            oi.productName,
            oi.productPrice,
            oi.quantity,
            oi.subtotal,
            oi.notes,
            createdAt,
          ]
        );

        // Jika produk kopi susu dan ada opsi manis, masukkan contoh option
        if (options.length > 0 && oi.productName.includes("Kopi")) {
          const sweetOpt = options.find((o) => o.value_name.includes("Manis") || o.value_name.includes("Normal"));
          if (sweetOpt) {
            await client.query(
              `INSERT INTO order_item_options (
                order_item_id, option_group_id, option_value_id,
                option_name, option_value_name, additional_price, created_at
              )
              VALUES ($1, $2, $3, $4, $5, 0, $6)`,
              [
                oiRes.rows[0].id,
                sweetOpt.group_id,
                sweetOpt.id,
                sweetOpt.group_name,
                sweetOpt.value_name,
                createdAt,
              ]
            );
          }
        }
      }

      // 3. Insert payments jika status terbayar
      if (scen.status !== "PENDING") {
        await client.query(
          `INSERT INTO payments (
            order_id, payment_method, payment_provider, payment_status,
            amount, payment_reference, confirmed_by, paid_at, created_at
          )
          VALUES ($1, $2, $3, 'PAID', $4, $5, $6, $7, $8)`,
          [
            orderId,
            scen.paymentMethod,
            scen.paymentMethod === "CASH" ? "CASH" : "STATIC_QRIS",
            totalAmount,
            orderNumber,
            cashierId,
            paidAt,
            createdAt,
          ]
        );
      }
    }

    await client.query("COMMIT");
    console.log(`✅ Berhasil melakukan seed ${orderScenarios.length} riwayat pesanan (Orders & Pelanggan)!`);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("❌ Gagal melakukan seeding pesanan:", error);
  } finally {
    client.release();
    await pool.end();
  }
}

seedOrders();
