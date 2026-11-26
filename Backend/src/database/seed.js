import pool from "../config/database.js";

async function seed() {
  const client = await pool.connect();
  try {
    console.log("🌱 Memulai seeding data Kedai Asoka...");
    await client.query("BEGIN");

    // 1. KATEGORI
    console.log("📁 Menambahkan Kategori...");
    const categoriesData = [
      {
        name: "Kopi Nusantara",
        slug: "kopi-nusantara",
        description: "Racikan kopi pilihan dari biji kopi lokal terbaik dengan sentuhan khas Jawa",
      },
      {
        name: "Wedangan & Non-Kopi",
        slug: "wedangan-non-kopi",
        description: "Minuman herbal hangat berkhasiat dan teh segar pereda dahaga",
      },
      {
        name: "Kudapan & Gorengan",
        slug: "kudapan-gorengan",
        description: "Camilan tradisional renyah dan gurih pendamping ngopi",
      },
      {
        name: "Santapan Utama",
        slug: "santapan-utama",
        description: "Makanan berat racikan bumbu khas Jawa yang memanjakan lidah",
      },
    ];

    const categoryMap = {};
    for (const cat of categoriesData) {
      const res = await client.query(
        `INSERT INTO categories (name, slug, description, is_active)
         VALUES ($1, $2, $3, true)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description
         RETURNING id, slug`,
        [cat.name, cat.slug, cat.description]
      );
      categoryMap[res.rows[0].slug] = res.rows[0].id;
    }

    // 2. SUBKATEGORI
    console.log("📂 Menambahkan Subkategori...");
    const subcategoriesData = [
      { name: "Kopi Susu", slug: "kopi-susu", categorySlug: "kopi-nusantara" },
      { name: "Kopi Manual & Tubruk", slug: "kopi-tubruk", categorySlug: "kopi-nusantara" },
      { name: "Wedang Rempah", slug: "wedang-rempah", categorySlug: "wedangan-non-kopi" },
      { name: "Teh & Segaran", slug: "teh-segaran", categorySlug: "wedangan-non-kopi" },
      { name: "Gorengan Hangat", slug: "gorengan-hangat", categorySlug: "kudapan-gorengan" },
      { name: "Roti & Manisan", slug: "roti-manisan", categorySlug: "kudapan-gorengan" },
      { name: "Nasi & Mie", slug: "nasi-mie", categorySlug: "santapan-utama" },
    ];

    const subcategoryMap = {};
    for (const sub of subcategoriesData) {
      const categoryId = categoryMap[sub.categorySlug];
      const res = await client.query(
        `INSERT INTO subcategories (name, category_id, slug)
         VALUES ($1, $2, $3)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, category_id = EXCLUDED.category_id
         RETURNING id, slug`,
        [sub.name, categoryId, sub.slug]
      );
      subcategoryMap[res.rows[0].slug] = res.rows[0].id;
    }

    // 3. OPTION GROUPS (MODIFIER)
    console.log("⚙️ Menambahkan Option Groups & Values...");
    // A. Tingkat Kemanisan (Sweetness)
    const sweetGroupRes = await client.query(`
      INSERT INTO option_groups (name, selection, is_required, min_select, max_select, sort_order, is_active)
      VALUES ('Tingkat Kemanisan', 'SINGLE', true, 1, 1, 1, true)
      RETURNING id
    `);
    const sweetGroupId = sweetGroupRes.rows[0].id;

    await client.query(`
      INSERT INTO option_values (group_id, name, price_delta, is_default, sort_order)
      VALUES 
        ('${sweetGroupId}', 'Normal Manis (100%)', 0, true, 1),
        ('${sweetGroupId}', 'Sedikit Manis (50%)', 0, false, 2),
        ('${sweetGroupId}', 'Tanpa Gula (0%)', 0, false, 3)
    `);

    // B. Pilihan Suhu (Temperature)
    const tempGroupRes = await client.query(`
      INSERT INTO option_groups (name, selection, is_required, min_select, max_select, sort_order, is_active)
      VALUES ('Suhu Minuman', 'SINGLE', true, 1, 1, 2, true)
      RETURNING id
    `);
    const tempGroupId = tempGroupRes.rows[0].id;

    await client.query(`
      INSERT INTO option_values (group_id, name, price_delta, is_default, sort_order)
      VALUES 
        ('${tempGroupId}', 'Dingin (Es Kristal)', 0, true, 1),
        ('${tempGroupId}', 'Panas (Hangat)', 0, false, 2)
    `);

    // C. Tambahan Topping (Extra Toppings)
    const toppingGroupRes = await client.query(`
      INSERT INTO option_groups (name, selection, is_required, min_select, max_select, sort_order, is_active)
      VALUES ('Ekstra Topping', 'MULTIPLE', false, 0, 3, 3, true)
      RETURNING id
    `);
    const toppingGroupId = toppingGroupRes.rows[0].id;

    await client.query(`
      INSERT INTO option_values (group_id, name, price_delta, is_default, sort_order)
      VALUES 
        ('${toppingGroupId}', 'Espresso Shot Tambahan', 5000, false, 1),
        ('${toppingGroupId}', 'Cincau Hitam Alami', 3000, false, 2),
        ('${toppingGroupId}', 'Puding Karamel Lembut', 4000, false, 3)
    `);

    // 4. PRODUK MENU KEDAI ASOKA
    console.log("☕ Menambahkan Daftar Menu Produk...");
    const productsData = [
      // Kopi
      {
        sku: "KDA-KOP-001",
        name: "Kopi Susu Asoka Gula Aren",
        shortDescription: "Signature kopi susu racikan rempah khas Asoka",
        description: "Espresso biji kopi lokal berpadu dengan susu murni segar dan manis legit gula aren murni Kulon Progo.",
        price: 22000,
        costPrice: 9000,
        categorySlug: "kopi-nusantara",
        subCategorySlug: "kopi-susu",
        imageUrl: "https://images.unsplash.com/photo-1541167760496-1628856ab772?q=80&w=800&auto=format&fit=crop",
        isFeatured: true,
        sortOrder: 1,
        hasModifiers: true,
      },
      {
        sku: "KDA-KOP-002",
        name: "Kopi Klotok Asoka",
        shortDescription: "Kopi hitam khas dimasak kental berbuih harum",
        description: "Bubuk kopi robusta Jawa dimasak bersama air mendidih hingga menghasilkan cita rasa pekat nan mantap.",
        price: 15000,
        costPrice: 4000,
        categorySlug: "kopi-nusantara",
        subCategorySlug: "kopi-tubruk",
        imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop",
        isFeatured: true,
        sortOrder: 2,
        hasModifiers: false,
      },
      {
        sku: "KDA-KOP-003",
        name: "Es Kopi Pandan Wangi",
        shortDescription: "Perpaduan kopi susu lembut dengan aroma wangi pandan alami",
        description: "Kopi susu creamy berpadu dengan sirup sari daun pandan asli yang menenangkan dan menyegarkan.",
        price: 24000,
        costPrice: 9500,
        categorySlug: "kopi-nusantara",
        subCategorySlug: "kopi-susu",
        imageUrl: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?q=80&w=800&auto=format&fit=crop",
        isFeatured: false,
        sortOrder: 3,
        hasModifiers: true,
      },

      // Wedangan & Non Kopi
      {
        sku: "KDA-WED-001",
        name: "Wedang Uwuh Imogiri",
        shortDescription: "Minuman herbal daun cengkeh, kayu manis & jahe merah",
        description: "Racikan rempah dedaunan kering warisan keraton diseduh hangat dengan gula batu asli.",
        price: 18000,
        costPrice: 5000,
        categorySlug: "wedangan-non-kopi",
        subCategorySlug: "wedang-rempah",
        imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?q=80&w=800&auto=format&fit=crop",
        isFeatured: true,
        sortOrder: 4,
        hasModifiers: false,
      },
      {
        sku: "KDA-WED-002",
        name: "Teh Melati Tubruk Gula Batu",
        shortDescription: "Teh wangi melati pekat khas Solo disajikan poci tanah liat",
        description: "Daun teh melati pilihan yang harum sepet mantap disajikan bersama manis legit gula batu kristal.",
        price: 14000,
        costPrice: 3500,
        categorySlug: "wedangan-non-kopi",
        subCategorySlug: "teh-segaran",
        imageUrl: "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?q=80&w=800&auto=format&fit=crop",
        isFeatured: false,
        sortOrder: 5,
        hasModifiers: true,
      },

      // Kudapan / Snack
      {
        sku: "KDA-KUD-001",
        name: "Pisang Goreng Wijen Madu",
        shortDescription: "Pisang kepok manis digoreng renyah bertabur wijen & madu",
        description: "Pisang kepok pilihan dengan balutan adonan krispi keemasan, disiram madu murni dan taburan wijen sangrai.",
        price: 20000,
        costPrice: 7000,
        categorySlug: "kudapan-gorengan",
        subCategorySlug: "gorengan-hangat",
        imageUrl: "https://images.unsplash.com/photo-1587314168485-3236d6710814?q=80&w=800&auto=format&fit=crop",
        isFeatured: true,
        sortOrder: 6,
        hasModifiers: false,
      },
      {
        sku: "KDA-KUD-002",
        name: "Tempe Mendoan Sambal Kecap",
        shortDescription: "Tempe kedelai tipis berbalut tepung daun bawang hangat gurih",
        description: "4 lembar tempe mendoan hangat khas Banyumas disajikan bersama cocolan sambal kecap cabai rawit pedas manis.",
        price: 18000,
        costPrice: 6000,
        categorySlug: "kudapan-gorengan",
        subCategorySlug: "gorengan-hangat",
        imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=800&auto=format&fit=crop",
        isFeatured: false,
        sortOrder: 7,
        hasModifiers: false,
      },
      {
        sku: "KDA-KUD-003",
        name: "Roti Bakar Srikaya Pandan",
        shortDescription: "Roti brioche tebal dipanggang renyah isi selai srikaya wangi",
        description: "Roti tawar lembut dipanggang gurih mentega dengan selai srikaya buatan rumahan beraroma daun pandan.",
        price: 22000,
        costPrice: 8000,
        categorySlug: "kudapan-gorengan",
        subCategorySlug: "roti-manisan",
        imageUrl: "https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=800&auto=format&fit=crop",
        isFeatured: false,
        sortOrder: 8,
        hasModifiers: false,
      },

      // Santapan Utama
      {
        sku: "KDA-NAS-001",
        name: "Bakmi Godhog Asoka",
        shortDescription: "Bakmi kuah kaldu ayam kampung gurih telur bebek",
        description: "Mie kuning basah dimasak bersama suwiran ayam kampung, telur bebek, kol, tomat dan kaldu gurih beraroma bawang putih geprek.",
        price: 28000,
        costPrice: 12000,
        categorySlug: "santapan-utama",
        subCategorySlug: "nasi-mie",
        imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?q=80&w=800&auto=format&fit=crop",
        isFeatured: true,
        sortOrder: 9,
        hasModifiers: false,
      },
      {
        sku: "KDA-NAS-002",
        name: "Nasi Goreng Babat Gongso",
        shortDescription: "Nasi goreng gurih manis berpadu potongan babat sapi empuk",
        description: "Nasi goreng racikan bumbu khas Semarang dengan isian babat empuk bumbu gongso kecap manis gurih.",
        price: 32000,
        costPrice: 14000,
        categorySlug: "santapan-utama",
        subCategorySlug: "nasi-mie",
        imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=800&auto=format&fit=crop",
        isFeatured: true,
        sortOrder: 10,
        hasModifiers: false,
      },
    ];

    for (const prod of productsData) {
      const categoryId = categoryMap[prod.categorySlug];
      const subcategoryId = subcategoryMap[prod.subCategorySlug];

      const prodRes = await client.query(
        `INSERT INTO products (
          category_id, subcategory_id, sku, name, short_description, 
          description, cost_price, price, image_url, is_featured, 
          is_available, is_active, sort_order
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, true, $11)
        ON CONFLICT (sku) DO UPDATE SET
          name = EXCLUDED.name,
          short_description = EXCLUDED.short_description,
          description = EXCLUDED.description,
          price = EXCLUDED.price,
          image_url = EXCLUDED.image_url,
          is_featured = EXCLUDED.is_featured
        RETURNING id`,
        [
          categoryId,
          subcategoryId,
          prod.sku,
          prod.name,
          prod.shortDescription,
          prod.description,
          prod.costPrice,
          prod.price,
          prod.imageUrl,
          prod.isFeatured,
          prod.sortOrder,
        ]
      );

      const productId = prodRes.rows[0].id;

      // Hubungkan ke Option Groups jika produk minuman
      if (prod.hasModifiers) {
        await client.query(
          `INSERT INTO product_option_groups (product_id, group_id, sort_order)
           VALUES ($1, $2, 1), ($1, $3, 2), ($1, $4, 3)
           ON CONFLICT DO NOTHING`,
          [productId, sweetGroupId, tempGroupId, toppingGroupId]
        );
      }
    }

    await client.query("COMMIT");
    console.log("✅ Seeding menu Kedai Asoka berhasil diselesaikan!");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("❌ Gagal melakukan seeding:", error);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
