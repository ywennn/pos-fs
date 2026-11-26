import { useState, useEffect, useMemo } from "react";
import LayoutDashboard from "@/components/_layout";
import { productsApi, optionGroupsApi } from "@/api/index";
import { toast } from "sonner";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Plus,
  Search,
  Upload,
  Image as ImageIcon,
  Trash2,
  Edit,
  Layers,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Star,
  AlertCircle,
  FolderTree,
  FolderPlus,
  Tag,
  X,
  SlidersHorizontal,
  PlusCircle,
} from "lucide-react";

// Helper generator slug
const generateSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-");
};

export default function CreateProducts() {
  // State data utama
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [optionGroups, setOptionGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("ALL");

  // Sheet Tambah / Edit Produk
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Form Produk
  const initialForm = {
    id: null,
    name: "",
    categoryId: "",
    subcategoryId: "",
    sku: "",
    costPrice: 0,
    price: 0,
    shortDescription: "",
    description: "",
    imageUrl: "",
    isAvailable: true,
    isFeatured: false,
    isActive: true,
  };
  const [formData, setFormData] = useState(initialForm);
  const [imagePreview, setImagePreview] = useState(null);

  // Quick inline add category/subcategory inside Product Form
  const [showQuickCategory, setShowQuickCategory] = useState(false);
  const [quickCatName, setQuickCatName] = useState("");
  const [quickCatDesc, setQuickCatDesc] = useState("");
  const [submittingQuickCat, setSubmittingQuickCat] = useState(false);

  const [showQuickSubcategory, setShowQuickSubcategory] = useState(false);
  const [quickSubName, setQuickSubName] = useState("");
  const [submittingQuickSub, setSubmittingQuickSub] = useState(false);

  // Sheet / Modal Kelola Kategori & Subkategori (Dedicated Manager)
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [catMgrName, setCatMgrName] = useState("");
  const [catMgrSlug, setCatMgrSlug] = useState("");
  const [catMgrDesc, setCatMgrDesc] = useState("");
  const [submittingCatMgr, setSubmittingCatMgr] = useState(false);

  const [selectedCatForSub, setSelectedCatForSub] = useState("");
  const [subMgrName, setSubMgrName] = useState("");
  const [subMgrSlug, setSubMgrSlug] = useState("");
  const [submittingSubMgr, setSubmittingSubMgr] = useState(false);

  // Sheet / Modal Master Option Groups
  const [isOptionGroupManagerOpen, setIsOptionGroupManagerOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupSelection, setNewGroupSelection] = useState("SINGLE");
  const [newGroupIsRequired, setNewGroupIsRequired] = useState(false);
  const [newGroupMin, setNewGroupMin] = useState(0);
  const [newGroupMax, setNewGroupMax] = useState(1);
  const [submittingGroup, setSubmittingGroup] = useState(false);

  // Quick Add Value to Option Group
  const [activeGroupIdForValue, setActiveGroupIdForValue] = useState(null);
  const [newValueName, setNewValueName] = useState("");
  const [newValuePrice, setNewValuePrice] = useState(0);
  const [submittingValue, setSubmittingValue] = useState(false);

  // Sheet Atur Option Groups Per Produk
  const [isProductOptionsOpen, setIsProductOptionsOpen] = useState(false);
  const [activeProductForOptions, setActiveProductForOptions] = useState(null);
  const [assignedGroups, setAssignedGroups] = useState([]);
  const [loadingAssigned, setLoadingAssigned] = useState(false);
  const [togglingGroupId, setTogglingGroupId] = useState(null);

  // Modal / Sheet Kelola Poster & Galeri
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  // Form Upload Gambar Galeri / Poster
  const [galleryFile, setGalleryFile] = useState(null);
  const [galleryPreview, setGalleryPreview] = useState(null);
  const [galleryType, setGalleryType] = useState("POSTER");
  const [galleryCaption, setGalleryCaption] = useState("");
  const [galleryIsPrimary, setGalleryIsPrimary] = useState(false);

  // Fetch data on mount
  useEffect(() => {
    let isMounted = true;

    async function loadInitial() {
      try {
        const [prods, cats, subcats, optGroups] = await Promise.all([
          productsApi.getProducts({ includeInactive: true }),
          productsApi.getCategories(),
          productsApi.getSubCategories(),
          optionGroupsApi.getAll(),
        ]);
        if (isMounted) {
          setProducts(prods || []);
          setCategories(cats || []);
          setSubcategories(subcats || []);
          setOptionGroups(optGroups || []);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Gagal memuat data:", err);
          toast.error("Gagal memuat data produk");
          setLoading(false);
        }
      }
    }

    loadInitial();

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch data refresh helper
  const fetchData = async () => {
    try {
      setLoading(true);
      const [prods, cats, subcats, optGroups] = await Promise.all([
        productsApi.getProducts({ includeInactive: true }),
        productsApi.getCategories(),
        productsApi.getSubCategories(),
        optionGroupsApi.getAll(),
      ]);
      setProducts(prods || []);
      setCategories(cats || []);
      setSubcategories(subcats || []);
      setOptionGroups(optGroups || []);
    } catch (err) {
      console.error("Gagal memuat data:", err);
      toast.error("Gagal memuat data produk");
    } finally {
      setLoading(false);
    }
  };

  // Filter subkategori sesuai categoryId terpilih di form
  const availableSubcategories = useMemo(() => {
    if (!formData.categoryId) return [];
    return subcategories.filter((s) => s.category_id === formData.categoryId);
  }, [formData.categoryId, subcategories]);

  // Filter produk berdasarkan search & kategori
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.category_name &&
          p.category_name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchCat =
        selectedCategoryFilter === "ALL" ||
        p.category_id === selectedCategoryFilter;

      return matchSearch && matchCat;
    });
  }, [products, searchQuery, selectedCategoryFilter]);

  // Format Rupiah
  const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  // Open Form Create
  const handleOpenCreate = () => {
    setFormData(initialForm);
    setImagePreview(null);
    setIsEditing(false);
    setShowQuickCategory(false);
    setShowQuickSubcategory(false);
    setIsFormOpen(true);
  };

  // Open Form Edit
  const handleOpenEdit = (prod) => {
    setFormData({
      id: prod.id,
      name: prod.name || "",
      categoryId: prod.category_id || "",
      subcategoryId: prod.subcategory_id || "",
      sku: prod.sku || "",
      costPrice: prod.cost_price || 0,
      price: prod.price || 0,
      shortDescription: prod.short_description || "",
      description: prod.description || "",
      imageUrl: prod.image_url || "",
      isAvailable: prod.is_available ?? true,
      isFeatured: prod.is_featured ?? false,
      isActive: prod.is_active ?? true,
    });
    setImagePreview(prod.image_url || null);
    setIsEditing(true);
    setShowQuickCategory(false);
    setShowQuickSubcategory(false);
    setIsFormOpen(true);
  };

  // Upload Thumbnail Utama ke Supabase Storage via /uploads
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 5 MB!");
      return;
    }

    setImagePreview(URL.createObjectURL(file));

    try {
      setUploadingImage(true);
      toast.loading("Mengunggah foto produk ke Supabase Storage...", { id: "upload-toast" });
      const res = await productsApi.uploadMedia(file, "products/thumbnails");
      setFormData((prev) => ({ ...prev, imageUrl: res.imageUrl }));
      toast.success("Foto berhasil diunggah ke Supabase!", { id: "upload-toast" });
    } catch (err) {
      console.error(err);
      toast.error(
        err.response?.data?.message || "Gagal mengunggah gambar ke Supabase",
        { id: "upload-toast" }
      );
    } finally {
      setUploadingImage(false);
    }
  };

  // ================= KELOLA KATEGORI CEPAT (INLINE DI FORM) =================
  const handleQuickCreateCategory = async (e) => {
    e.preventDefault();
    if (!quickCatName.trim()) {
      toast.error("Nama kategori wajib diisi");
      return;
    }

    try {
      setSubmittingQuickCat(true);
      const slug = generateSlug(quickCatName);
      const newCat = await productsApi.createCategory({
        name: quickCatName.trim(),
        slug,
        description: quickCatDesc.trim() || null,
      });

      toast.success(`Kategori '${newCat.name}' berhasil dibuat!`);
      const updatedCats = await productsApi.getCategories();
      setCategories(updatedCats);

      setFormData((prev) => ({ ...prev, categoryId: newCat.id, subcategoryId: "" }));
      setQuickCatName("");
      setQuickCatDesc("");
      setShowQuickCategory(false);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal membuat kategori");
    } finally {
      setSubmittingQuickCat(false);
    }
  };

  const handleQuickCreateSubcategory = async (e) => {
    e.preventDefault();
    if (!formData.categoryId) {
      toast.error("Pilih kategori induk terlebih dahulu!");
      return;
    }
    if (!quickSubName.trim()) {
      toast.error("Nama subkategori wajib diisi");
      return;
    }

    try {
      setSubmittingQuickSub(true);
      const slug = generateSlug(quickSubName);
      const newSub = await productsApi.createSubCategory({
        name: quickSubName.trim(),
        slug,
        categoryId: formData.categoryId,
      });

      toast.success(`Subkategori '${newSub.name}' berhasil dibuat!`);
      const updatedSubs = await productsApi.getSubCategories();
      setSubcategories(updatedSubs);

      setFormData((prev) => ({ ...prev, subcategoryId: newSub.id }));
      setQuickSubName("");
      setShowQuickSubcategory(false);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal membuat subkategori");
    } finally {
      setSubmittingQuickSub(false);
    }
  };

  // ================= DEDICATED CATEGORY & SUBCATEGORY MANAGER =================
  const handleCreateCategoryFromManager = async (e) => {
    e.preventDefault();
    if (!catMgrName.trim()) {
      toast.error("Nama kategori wajib diisi");
      return;
    }

    try {
      setSubmittingCatMgr(true);
      const slug = catMgrSlug.trim() || generateSlug(catMgrName);
      await productsApi.createCategory({
        name: catMgrName.trim(),
        slug,
        description: catMgrDesc.trim() || null,
      });

      toast.success(`Kategori '${catMgrName}' berhasil ditambahkan!`);
      setCatMgrName("");
      setCatMgrSlug("");
      setCatMgrDesc("");

      const [cats, subcats] = await Promise.all([
        productsApi.getCategories(),
        productsApi.getSubCategories(),
      ]);
      setCategories(cats);
      setSubcategories(subcats);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal membuat kategori");
    } finally {
      setSubmittingCatMgr(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (
      !window.confirm(
        `Yakin ingin menghapus kategori '${cat.name}'? Produk di bawah kategori ini juga akan terhapus!`
      )
    )
      return;

    try {
      await productsApi.deleteCategory(cat.id);
      toast.success(`Kategori '${cat.name}' berhasil dihapus`);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menghapus kategori");
    }
  };

  const handleCreateSubcategoryFromManager = async (e) => {
    e.preventDefault();
    if (!selectedCatForSub) {
      toast.error("Pilih kategori induk terlebih dahulu!");
      return;
    }
    if (!subMgrName.trim()) {
      toast.error("Nama subkategori wajib diisi");
      return;
    }

    try {
      setSubmittingSubMgr(true);
      const slug = subMgrSlug.trim() || generateSlug(subMgrName);
      await productsApi.createSubCategory({
        name: subMgrName.trim(),
        slug,
        categoryId: selectedCatForSub,
      });

      toast.success(`Subkategori '${subMgrName}' berhasil ditambahkan!`);
      setSubMgrName("");
      setSubMgrSlug("");

      const subcats = await productsApi.getSubCategories();
      setSubcategories(subcats);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal membuat subkategori");
    } finally {
      setSubmittingSubMgr(false);
    }
  };

  const handleDeleteSubcategory = async (sub) => {
    if (!window.confirm(`Yakin ingin menghapus subkategori '${sub.name}'?`)) return;

    try {
      await productsApi.deleteSubCategory(sub.id);
      toast.success(`Subkategori '${sub.name}' berhasil dihapus`);
      const subcats = await productsApi.getSubCategories();
      setSubcategories(subcats);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menghapus subkategori");
    }
  };

  // ================= MASTER OPTION GROUPS MANAGER =================
  const handleCreateOptionGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) {
      toast.error("Nama Option Group wajib diisi!");
      return;
    }

    try {
      setSubmittingGroup(true);
      await optionGroupsApi.create({
        name: newGroupName.trim(),
        selection: newGroupSelection,
        isRequired: newGroupIsRequired,
        minSelect: newGroupSelection === "SINGLE" ? (newGroupIsRequired ? 1 : 0) : Number(newGroupMin),
        maxSelect: newGroupSelection === "SINGLE" ? 1 : Number(newGroupMax),
      });

      toast.success(`Option Group '${newGroupName}' berhasil dibuat!`);
      setNewGroupName("");
      setNewGroupSelection("SINGLE");
      setNewGroupIsRequired(false);
      setNewGroupMin(0);
      setNewGroupMax(1);

      const refreshed = await optionGroupsApi.getAll();
      setOptionGroups(refreshed);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal membuat Option Group");
    } finally {
      setSubmittingGroup(false);
    }
  };

  const handleDeleteOptionGroup = async (group) => {
    if (!window.confirm(`Hapus Option Group '${group.name}' beserta seluruh pilihannya?`)) return;

    try {
      await optionGroupsApi.delete(group.id);
      toast.success(`Option Group '${group.name}' berhasil dihapus`);
      const refreshed = await optionGroupsApi.getAll();
      setOptionGroups(refreshed);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menghapus Option Group");
    }
  };

  const handleCreateOptionValue = async (groupId) => {
    if (!newValueName.trim()) {
      toast.error("Nama pilihan opsi wajib diisi!");
      return;
    }

    try {
      setSubmittingValue(true);
      await optionGroupsApi.createValue(groupId, {
        name: newValueName.trim(),
        priceDelta: Number(newValuePrice) || 0,
      });

      toast.success(`Pilihan '${newValueName}' berhasil ditambahkan!`);
      setNewValueName("");
      setNewValuePrice(0);
      setActiveGroupIdForValue(null);

      const refreshed = await optionGroupsApi.getAll();
      setOptionGroups(refreshed);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menambahkan pilihan");
    } finally {
      setSubmittingValue(false);
    }
  };

  const handleDeleteOptionValue = async (valId) => {
    if (!window.confirm("Hapus pilihan opsi ini?")) return;

    try {
      await optionGroupsApi.deleteValue(valId);
      toast.success("Pilihan berhasil dihapus");
      const refreshed = await optionGroupsApi.getAll();
      setOptionGroups(refreshed);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menghapus nilai opsi");
    }
  };

  // ================= OPTION GROUPS PER PRODUK =================
  const handleOpenProductOptions = async (prod) => {
    setActiveProductForOptions(prod);
    setIsProductOptionsOpen(true);
    try {
      setLoadingAssigned(true);
      const assigned = await optionGroupsApi.getProductOptionGroups(prod.id);
      setAssignedGroups(assigned || []);
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat opsi produk");
    } finally {
      setLoadingAssigned(false);
    }
  };

  const handleToggleProductOptionGroup = async (group) => {
    if (!activeProductForOptions) return;
    const isCurrentlyAssigned = assignedGroups.some((g) => g.id === group.id);

    try {
      setTogglingGroupId(group.id);
      if (isCurrentlyAssigned) {
        // Hapus kaitan grup opsi dari produk
        await optionGroupsApi.removeFromProduct(activeProductForOptions.id, group.id);
        setAssignedGroups((prev) => prev.filter((g) => g.id !== group.id));
        toast.success(`Opsi '${group.name}' dinonaktifkan untuk produk ini`);
      } else {
        // Kaitkan grup opsi ke produk
        await optionGroupsApi.assignToProduct(activeProductForOptions.id, {
          groupId: group.id,
          sortOrder: assignedGroups.length,
        });
        setAssignedGroups((prev) => [...prev, group]);
        toast.success(`Opsi '${group.name}' aktif untuk produk ini!`);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal memperbarui opsi produk");
    } finally {
      setTogglingGroupId(null);
    }
  };

  // ================= SUBMIT FORM PRODUK =================
  const handleSubmitProduct = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Nama produk wajib diisi!");
      return;
    }
    if (!formData.categoryId) {
      toast.error("Pilih kategori produk terlebih dahulu!");
      return;
    }
    if (formData.price < 0) {
      toast.error("Harga jual tidak boleh kurang dari 0!");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        categoryId: formData.categoryId,
        subcategoryId: formData.subcategoryId || null,
        sku: formData.sku.trim() || null,
        costPrice: Number(formData.costPrice) || 0,
        price: Number(formData.price),
        shortDescription: formData.shortDescription.trim() || null,
        description: formData.description.trim() || null,
        imageUrl: formData.imageUrl || null,
        isAvailable: formData.isAvailable,
        isFeatured: formData.isFeatured,
        isActive: formData.isActive,
      };

      if (isEditing) {
        await productsApi.updateProduct(formData.id, payload);
        toast.success(`Produk '${payload.name}' berhasil diperbarui!`);
      } else {
        await productsApi.createProduct(payload);
        toast.success(`Produk '${payload.name}' berhasil ditambahkan!`);
      }

      setIsFormOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menyimpan produk");
    } finally {
      setSubmitting(false);
    }
  };

  // Hapus Produk
  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Yakin ingin menghapus produk '${prod.name}'?`)) return;

    try {
      await productsApi.deleteProduct(prod.id);
      toast.success(`Produk '${prod.name}' berhasil dihapus`);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menghapus produk");
    }
  };

  // ================= KELOLA POSTER & GALERI =================
  const handleOpenGallery = async (prod) => {
    setActiveProduct(prod);
    setIsGalleryOpen(true);
    setGalleryFile(null);
    setGalleryPreview(null);
    setGalleryCaption("");
    setGalleryType("POSTER");
    setGalleryIsPrimary(false);

    try {
      setLoadingImages(true);
      const images = await productsApi.getProductImages(prod.id);
      setProductImages(images);
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat galeri gambar produk");
    } finally {
      setLoadingImages(false);
    }
  };

  const handleGalleryFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 5 MB!");
      return;
    }

    setGalleryFile(file);
    setGalleryPreview(URL.createObjectURL(file));
  };

  const handleUploadGalleryImage = async (e) => {
    e.preventDefault();
    if (!galleryFile || !activeProduct) {
      toast.error("Pilih file gambar/poster terlebih dahulu!");
      return;
    }

    try {
      setUploadingGallery(true);
      toast.loading("Mengunggah gambar ke Supabase Storage...", { id: "gallery-toast" });

      await productsApi.uploadProductImage(activeProduct.id, galleryFile, {
        type: galleryType,
        isPrimary: galleryIsPrimary,
        caption: galleryCaption,
      });

      toast.success("Gambar berhasil diunggah ke produk!", { id: "gallery-toast" });

      setGalleryFile(null);
      setGalleryPreview(null);
      setGalleryCaption("");

      const images = await productsApi.getProductImages(activeProduct.id);
      setProductImages(images);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal mengunggah gambar", {
        id: "gallery-toast",
      });
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleDeleteGalleryImage = async (imgId) => {
    if (!window.confirm("Hapus gambar ini dari produk dan Supabase Storage?")) return;

    try {
      await productsApi.deleteProductImage(activeProduct.id, imgId);
      toast.success("Gambar berhasil dihapus dari Supabase Storage");
      setProductImages((prev) => prev.filter((img) => img.id !== imgId));
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menghapus gambar");
    }
  };

  return (
    <LayoutDashboard title="Manajemen Produk">
      <div className="flex flex-col gap-6">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-linear-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 p-6 rounded-2xl border border-amber-500/20">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <ShoppingBag className="size-7 text-amber-600 dark:text-amber-400" />
              Katalog Produk, Opsi & Poster Kiosk
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Kelola menu produk, kategori, varian opsi (Option Groups), serta upload poster vertikal ke Supabase Storage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={loading}
              className="gap-1.5"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              Segarkan
            </Button>

            {/* Tombol Buka Master Option Groups */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsOptionGroupManagerOpen(true)}
              className="gap-1.5 border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
            >
              <SlidersHorizontal className="size-4" />
              Master Option Groups
            </Button>

            {/* Tombol Buka Kelola Kategori & Subkategori */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCategoryManagerOpen(true)}
              className="gap-1.5 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
            >
              <FolderTree className="size-4" />
              Kategori & Sub
            </Button>

            {/* Tombol Tambah Produk */}
            <Button
              onClick={handleOpenCreate}
              className="gap-2 bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/20"
            >
              <Plus className="size-4" />
              Tambah Produk Baru
            </Button>
          </div>
        </div>

        {/* Ringkasan Statistik */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <CardDescription>Total Produk</CardDescription>
              <CardTitle className="text-2xl font-bold">{products.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <CardDescription>Option Groups</CardDescription>
              <CardTitle className="text-2xl font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                <SlidersHorizontal className="size-5" />
                {optionGroups.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <CardDescription>Rekomendasi Kiosk</CardDescription>
              <CardTitle className="text-2xl font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <Star className="size-5 fill-amber-500 text-amber-500" />
                {products.filter((p) => p.is_featured).length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <CardDescription>Kategori Aktif</CardDescription>
              <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {categories.length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Cari nama produk atau SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Label className="text-xs text-muted-foreground whitespace-nowrap">Kategori:</Label>
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="h-9 px-3 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table Produk */}
        <Card className="shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-amber-600" />
              <p className="text-sm">Memuat data produk...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground flex flex-col items-center gap-2">
              <AlertCircle className="size-8 text-muted-foreground/60" />
              <p className="font-medium">Tidak ada produk yang sesuai</p>
              <p className="text-xs">Coba kata kunci pencarian lain atau tambahkan produk baru.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Foto</TableHead>
                  <TableHead>Nama & SKU</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Harga Jual</TableHead>
                  <TableHead className="text-right">HPP (Modal)</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((prod) => (
                  <TableRow key={prod.id} className="hover:bg-muted/40 transition-colors">
                    {/* Thumbnail */}
                    <TableCell>
                      <div className="size-12 rounded-lg bg-muted flex items-center justify-center overflow-hidden border border-border">
                        {prod.image_url ? (
                          <img
                            src={prod.image_url}
                            alt={prod.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="size-5 text-muted-foreground/50" />
                        )}
                      </div>
                    </TableCell>

                    {/* Nama & SKU */}
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground flex items-center gap-1.5">
                          {prod.name}
                          {prod.is_featured && (
                            <span title="Rekomendasi Utama Kiosk">
                              <Star className="size-3.5 fill-amber-500 text-amber-500 inline" />
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {prod.sku ? (
                            <Badge variant="outline" className="text-[10px] font-mono py-0 px-1">
                              {prod.sku}
                            </Badge>
                          ) : (
                            <span className="text-[10px] text-muted-foreground italic">
                              Tanpa SKU
                            </span>
                          )}
                          {prod.short_description && (
                            <span className="text-xs text-muted-foreground truncate max-w-xs">
                              • {prod.short_description}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Kategori & Subkategori */}
                    <TableCell>
                      <div className="flex flex-col text-xs">
                        <span className="font-medium text-foreground">{prod.category_name}</span>
                        {prod.subcategory_name && (
                          <span className="text-muted-foreground text-[11px]">
                            {prod.subcategory_name}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Harga Jual */}
                    <TableCell className="text-right font-semibold text-foreground">
                      {formatRupiah(prod.price)}
                    </TableCell>

                    {/* HPP Modal */}
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {prod.cost_price ? formatRupiah(prod.cost_price) : "-"}
                    </TableCell>

                    {/* Status */}
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        {prod.is_available ? (
                          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[11px]">
                            Tersedia
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="text-[11px]">
                            Habis
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Tombol Atur Opsi / Varian Menu */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenProductOptions(prod)}
                          title="Kelola Varian & Opsi (Gula, Es, Topping, dll)"
                          className="h-8 gap-1.5 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-500/10 border-blue-500/30"
                        >
                          <SlidersHorizontal className="size-3.5" />
                          <span className="hidden xl:inline">Opsi Menu</span>
                        </Button>

                        {/* Tombol Kelola Poster & Galeri Kiosk */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenGallery(prod)}
                          title="Kelola Poster Kiosk & Galeri Gambar Supabase"
                          className="h-8 gap-1.5 text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-500/10 border-amber-500/30"
                        >
                          <Layers className="size-3.5" />
                          <span className="hidden md:inline">Poster & Galeri</span>
                        </Button>

                        {/* Tombol Edit */}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(prod)}
                          title="Edit Produk"
                          className="size-8"
                        >
                          <Edit className="size-4" />
                        </Button>

                        {/* Tombol Hapus */}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteProduct(prod)}
                          title="Hapus Produk"
                          className="size-8 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      {/* ================= SHEET FORM CREATE / EDIT PRODUK ================= */}
      <Sheet open={isFormOpen} onOpenChange={setIsFormOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {isEditing ? "Edit Data Produk" : "Tambah Produk Baru"}
            </SheetTitle>
            <SheetDescription>
              Isi data produk. Anda juga bisa langsung membuat kategori dan subkategori baru di bawah ini.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmitProduct} className="flex flex-col gap-4 py-4">
            {/* Foto Utama / Thumbnail Upload */}
            <div className="flex flex-col gap-2">
              <Label>Foto Utama Produk (Supabase Storage)</Label>
              <div className="flex items-center gap-4">
                <div className="relative size-24 rounded-xl border-2 border-dashed border-border bg-muted/40 flex items-center justify-center overflow-hidden shrink-0">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="size-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="size-8 text-muted-foreground/40" />
                  )}
                  {uploadingImage && (
                    <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                      <Loader2 className="size-5 animate-spin text-amber-600" />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <input
                    type="file"
                    id="product-cover-file"
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={uploadingImage}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById("product-cover-file").click()}
                    disabled={uploadingImage}
                    className="gap-2 text-xs"
                  >
                    <Upload className="size-3.5" />
                    {uploadingImage ? "Mengunggah..." : "Pilih Foto Produk"}
                  </Button>
                  <p className="text-[11px] text-muted-foreground">
                    Format: JPG, PNG, WEBP. Maksimal 5 MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Nama Produk */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prod-name">Nama Produk *</Label>
              <Input
                id="prod-name"
                required
                placeholder="Contoh: Kopi Susu Gula Aren"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            {/* SKU / Barcode Kasir */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prod-sku">Kode SKU / Barcode POS</Label>
              <Input
                id="prod-sku"
                placeholder="Contoh: KOP-001 (untuk scan barcode)"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              />
            </div>

            {/* Kategori dengan Tombol Quick Add */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="prod-category">Kategori *</Label>
                <button
                  type="button"
                  onClick={() => setShowQuickCategory(!showQuickCategory)}
                  className="text-xs text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 font-medium"
                >
                  <Plus className="size-3" />
                  {showQuickCategory ? "Tutup Form Kategori" : "+ Kategori Baru"}
                </button>
              </div>

              {/* Inline Form Quick Create Category */}
              {showQuickCategory && (
                <div className="p-3 my-1 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col gap-2 animate-in fade-in-50 duration-150">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <FolderPlus className="size-3.5 text-amber-600" />
                    Tambah Kategori Langsung
                  </span>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nama kategori, cth: Minuman Dingin"
                      value={quickCatName}
                      onChange={(e) => setQuickCatName(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleQuickCreateCategory}
                      disabled={submittingQuickCat || !quickCatName.trim()}
                      className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white shrink-0"
                    >
                      {submittingQuickCat ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        "Simpan"
                      )}
                    </Button>
                  </div>
                </div>
              )}

              <select
                id="prod-category"
                required
                value={formData.categoryId}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    categoryId: e.target.value,
                    subcategoryId: "",
                  })
                }
                className="h-9 px-3 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">Pilih Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Subkategori dengan Tombol Quick Add */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="prod-subcategory">Subkategori (Opsional)</Label>
                {formData.categoryId && (
                  <button
                    type="button"
                    onClick={() => setShowQuickSubcategory(!showQuickSubcategory)}
                    className="text-xs text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 font-medium"
                  >
                    <Plus className="size-3" />
                    {showQuickSubcategory ? "Tutup Form Subkategori" : "+ Subkategori Baru"}
                  </button>
                )}
              </div>

              {/* Inline Form Quick Create Subcategory */}
              {showQuickSubcategory && formData.categoryId && (
                <div className="p-3 my-1 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col gap-2 animate-in fade-in-50 duration-150">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Tag className="size-3.5 text-amber-600" />
                    Tambah Subkategori untuk {categories.find((c) => c.id === formData.categoryId)?.name}
                  </span>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nama subkategori, cth: Frappe / Blend"
                      value={quickSubName}
                      onChange={(e) => setQuickSubName(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleQuickCreateSubcategory}
                      disabled={submittingQuickSub || !quickSubName.trim()}
                      className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white shrink-0"
                    >
                      {submittingQuickSub ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        "Simpan"
                      )}
                    </Button>
                  </div>
                </div>
              )}

              <select
                id="prod-subcategory"
                disabled={!formData.categoryId || (availableSubcategories.length === 0 && !showQuickSubcategory)}
                value={formData.subcategoryId}
                onChange={(e) => setFormData({ ...formData, subcategoryId: e.target.value })}
                className="h-9 px-3 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
              >
                <option value="">Pilih Subkategori</option>
                {availableSubcategories.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Harga Jual & Harga Modal (HPP) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="prod-price">Harga Jual (Rp) *</Label>
                <Input
                  id="prod-price"
                  type="number"
                  min="0"
                  required
                  placeholder="25000"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="prod-cost">Harga Modal / HPP (Rp)</Label>
                <Input
                  id="prod-cost"
                  type="number"
                  min="0"
                  placeholder="15000"
                  value={formData.costPrice}
                  onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                />
              </div>
            </div>

            {/* Deskripsi Singkat untuk Card Kiosk */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prod-short-desc">Deskripsi Singkat (Tampilan Card Kiosk)</Label>
              <Input
                id="prod-short-desc"
                placeholder="1 kalimat pemikat, cth: Espresso asli dengan susu segar dan aren murni"
                maxLength={255}
                value={formData.shortDescription}
                onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
              />
            </div>

            {/* Deskripsi Lengkap */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prod-desc">Deskripsi Lengkap</Label>
              <textarea
                id="prod-desc"
                rows={3}
                placeholder="Informasi detail komposisi, penyajian, dan rasa..."
                className="w-full rounded-lg border border-input bg-background p-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Switch & Checkbox Status */}
            <div className="flex flex-col gap-2 pt-2 border-t border-border">
              <label className="flex items-center gap-2.5 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={formData.isAvailable}
                  onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                  className="rounded border-input text-amber-600 focus:ring-amber-500 size-4"
                />
                <span className="font-medium text-foreground">Menu Tersedia untuk Dipesan</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={formData.isFeatured}
                  onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                  className="rounded border-input text-amber-600 focus:ring-amber-500 size-4"
                />
                <span className="font-medium text-foreground flex items-center gap-1.5">
                  <Star className="size-4 text-amber-500 fill-amber-500" />
                  Tampilkan di Rekomendasi Utama Kiosk (Best Seller)
                </span>
              </label>
            </div>

            <SheetFooter className="mt-4 pt-4 border-t border-border flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
                disabled={submitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={submitting || uploadingImage}
                className="bg-amber-600 hover:bg-amber-700 text-white gap-2"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {isEditing ? "Simpan Perubahan" : "Buat Produk"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* ================= SHEET MASTER OPTION GROUPS MANAGER ================= */}
      <Sheet open={isOptionGroupManagerOpen} onOpenChange={setIsOptionGroupManagerOpen}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <SlidersHorizontal className="size-5 text-blue-600" />
              Master Option Groups & Modifiers
            </SheetTitle>
            <SheetDescription>
              Buat varian pilihan produk (Level Sugar, Es, Ukuran Cup, Topping) yang dapat dikaitkan ke menu mana pun.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-6 py-4">
            {/* Form Buat Option Group Baru */}
            <form
              onSubmit={handleCreateOptionGroup}
              className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 flex flex-col gap-3"
            >
              <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <PlusCircle className="size-4 text-blue-600" />
                Buat Grup Opsi Baru
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">Nama Grup Opsi *</Label>
                  <Input
                    required
                    placeholder="Contoh: Level Gula, Ukuran Cup, Topping"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="h-8 text-xs bg-background"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <Label className="text-xs">Tipe Pemilihan</Label>
                  <select
                    value={newGroupSelection}
                    onChange={(e) => setNewGroupSelection(e.target.value)}
                    className="h-8 px-2.5 text-xs rounded-lg border border-input bg-background"
                  >
                    <option value="SINGLE">SINGLE (Hanya boleh pilih 1)</option>
                    <option value="MULTIPLE">MULTIPLE (Bisa pilih banyak/topping)</option>
                  </select>
                </div>
              </div>

              {/* Pengaturan Pilihan */}
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newGroupIsRequired}
                    onChange={(e) => setNewGroupIsRequired(e.target.checked)}
                    className="rounded border-input text-blue-600 focus:ring-blue-500 size-3.5"
                  />
                  <span>Wajib Dipilih (Required)</span>
                </label>

                {newGroupSelection === "MULTIPLE" && (
                  <div className="flex items-center gap-2">
                    <span>Min:</span>
                    <Input
                      type="number"
                      min="0"
                      value={newGroupMin}
                      onChange={(e) => setNewGroupMin(e.target.value)}
                      className="h-7 w-16 text-xs bg-background"
                    />
                    <span>Maks:</span>
                    <Input
                      type="number"
                      min="1"
                      value={newGroupMax}
                      onChange={(e) => setNewGroupMax(e.target.value)}
                      className="h-7 w-16 text-xs bg-background"
                    />
                  </div>
                )}
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={submittingGroup || !newGroupName.trim()}
                className="w-fit bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 mt-1"
              >
                {submittingGroup ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Plus className="size-3.5" />
                )}
                Simpan Grup Opsi
              </Button>
            </form>

            {/* Daftar Option Groups & Nilai Pilihan */}
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
                <span>Daftar Option Groups ({optionGroups.length})</span>
              </h3>

              <div className="flex flex-col gap-3 max-h-[420px] overflow-y-auto pr-1">
                {optionGroups.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center border border-dashed rounded-xl">
                    Belum ada Option Group yang dibuat.
                  </p>
                ) : (
                  optionGroups.map((grp) => (
                    <div
                      key={grp.id}
                      className="p-3.5 rounded-xl border border-border bg-card flex flex-col gap-2.5 shadow-xs"
                    >
                      {/* Header Grup */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-foreground">
                            {grp.name}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {grp.selection}
                          </Badge>
                          {grp.is_required && (
                            <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px]">
                              Wajib
                            </Badge>
                          )}
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteOptionGroup(grp)}
                          title="Hapus Option Group"
                          className="size-7 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>

                      {/* List Nilai / Pilihan dalam grup ini */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {grp.values && grp.values.length > 0 ? (
                          grp.values.map((v) => (
                            <span
                              key={v.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted text-xs font-medium text-foreground border border-border/50"
                            >
                              <span>{v.name}</span>
                              {v.price_delta > 0 && (
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                  +{formatRupiah(v.price_delta)}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteOptionValue(v.id)}
                                className="text-muted-foreground hover:text-destructive ml-1"
                                title="Hapus pilihan"
                              >
                                <X className="size-3" />
                              </button>
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-muted-foreground italic">
                            Belum ada pilihan opsi di grup ini.
                          </span>
                        )}
                      </div>

                      {/* Inline Tambah Nilai Opsi */}
                      {activeGroupIdForValue === grp.id ? (
                        <div className="flex items-center gap-2 pt-2 border-t border-border/40 animate-in fade-in-50 duration-150">
                          <Input
                            placeholder="Nama pilihan (cth: Less Sugar / Extra Shot)"
                            value={newValueName}
                            onChange={(e) => setNewValueName(e.target.value)}
                            className="h-7 text-xs bg-background flex-1"
                          />
                          <Input
                            type="number"
                            min="0"
                            placeholder="Biaya Tambahan (+Rp)"
                            value={newValuePrice}
                            onChange={(e) => setNewValuePrice(e.target.value)}
                            className="h-7 w-28 text-xs bg-background"
                          />
                          <Button
                            size="sm"
                            onClick={() => handleCreateOptionValue(grp.id)}
                            disabled={submittingValue || !newValueName.trim()}
                            className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white shrink-0"
                          >
                            {submittingValue ? <Loader2 className="size-3 animate-spin" /> : "Simpan"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setActiveGroupIdForValue(null)}
                            className="size-7"
                          >
                            <X className="size-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveGroupIdForValue(grp.id);
                            setNewValueName("");
                            setNewValuePrice(0);
                          }}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-medium w-fit pt-1"
                        >
                          <Plus className="size-3" />
                          Tambah Pilihan Opsi
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* ================= SHEET ATUR OPTION GROUPS PER PRODUK ================= */}
      <Sheet open={isProductOptionsOpen} onOpenChange={setIsProductOptionsOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <SlidersHorizontal className="size-5 text-blue-600" />
              Opsi Menu: {activeProductForOptions?.name}
            </SheetTitle>
            <SheetDescription>
              Pilih Option Group yang berlaku untuk menu ini saat pelanggan memesan di Kiosk atau Kasir.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-4 py-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted/30 p-2.5 rounded-lg border border-border">
              <span>Klik pada opsi untuk mengaktifkan / menonaktifkan.</span>
              <Badge variant="secondary" className="text-xs">
                {assignedGroups.length} Opsi Aktif
              </Badge>
            </div>

            {loadingAssigned ? (
              <div className="py-12 flex justify-center text-muted-foreground">
                <Loader2 className="size-6 animate-spin text-blue-600" />
              </div>
            ) : optionGroups.length === 0 ? (
              <div className="py-8 text-center border border-dashed rounded-xl text-muted-foreground text-xs flex flex-col items-center gap-2">
                <SlidersHorizontal className="size-6 text-muted-foreground/40" />
                <p>Belum ada Master Option Groups yang dibuat.</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setIsProductOptionsOpen(false);
                    setIsOptionGroupManagerOpen(true);
                  }}
                  className="text-xs gap-1.5"
                >
                  <Plus className="size-3.5" />
                  Buat Master Option Group Dulu
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {optionGroups.map((group) => {
                  const isAssigned = assignedGroups.some((g) => g.id === group.id);
                  const isToggling = togglingGroupId === group.id;

                  return (
                    <div
                      key={group.id}
                      onClick={() => !isToggling && handleToggleProductOptionGroup(group)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                        isAssigned
                          ? "border-blue-500/50 bg-blue-500/5 shadow-xs"
                          : "border-border bg-card hover:bg-muted/30 opacity-70"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isAssigned}
                            readOnly
                            className="rounded border-input text-blue-600 focus:ring-blue-500 size-4"
                          />
                          <span className="font-semibold text-sm text-foreground">
                            {group.name}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {group.selection}
                          </Badge>
                          {group.is_required && (
                            <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px]">
                              Wajib
                            </Badge>
                          )}
                        </div>

                        {isToggling && <Loader2 className="size-4 animate-spin text-blue-600" />}
                      </div>

                      {/* Preview Nilai Opsi */}
                      <div className="flex flex-wrap items-center gap-1.5 pl-6">
                        {group.values && group.values.length > 0 ? (
                          group.values.map((v) => (
                            <span
                              key={v.id}
                              className="text-[11px] px-2 py-0.5 rounded bg-muted/80 text-foreground"
                            >
                              {v.name}
                              {v.price_delta > 0 && ` (+${formatRupiah(v.price_delta)})`}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-muted-foreground italic">
                            Tanpa pilihan nilai
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* ================= SHEET DEDICATED KELOLA KATEGORI & SUBKATEGORI ================= */}
      <Sheet open={isCategoryManagerOpen} onOpenChange={setIsCategoryManagerOpen}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <FolderTree className="size-5 text-amber-600" />
              Kelola Kategori & Subkategori
            </SheetTitle>
            <SheetDescription>
              Buat kategori baru, kelompokkan menu, dan tambahkan subkategori langsung dari sini.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-6 py-4">
            {/* Form Tambah Kategori Baru */}
            <form
              onSubmit={handleCreateCategoryFromManager}
              className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 flex flex-col gap-3"
            >
              <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <FolderPlus className="size-4 text-amber-600" />
                Tambah Kategori Induk Baru
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">Nama Kategori *</Label>
                  <Input
                    required
                    placeholder="Contoh: Coffee, Non-Coffee, Makanan"
                    value={catMgrName}
                    onChange={(e) => {
                      setCatMgrName(e.target.value);
                      if (!catMgrSlug) {
                        setCatMgrSlug(generateSlug(e.target.value));
                      }
                    }}
                    className="h-8 text-xs bg-background"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <Label className="text-xs">Slug URL</Label>
                  <Input
                    placeholder="otomatis dari nama"
                    value={catMgrSlug}
                    onChange={(e) => setCatMgrSlug(e.target.value)}
                    className="h-8 text-xs bg-background font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <Label className="text-xs">Deskripsi (Opsional)</Label>
                <Input
                  placeholder="Keterangan singkat kategori..."
                  value={catMgrDesc}
                  onChange={(e) => setCatMgrDesc(e.target.value)}
                  className="h-8 text-xs bg-background"
                />
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={submittingCatMgr || !catMgrName.trim()}
                className="w-fit bg-amber-600 hover:bg-amber-700 text-white text-xs gap-1.5"
              >
                {submittingCatMgr ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Plus className="size-3.5" />
                )}
                Tambah Kategori
              </Button>
            </form>

            {/* Form Tambah Subkategori Baru */}
            <form
              onSubmit={handleCreateSubcategoryFromManager}
              className="p-4 rounded-xl border border-border bg-muted/30 flex flex-col gap-3"
            >
              <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <Tag className="size-4 text-blue-600" />
                Tambah Subkategori Baru
              </span>

              <div className="flex flex-col gap-1">
                <Label className="text-xs">Pilih Kategori Induk *</Label>
                <select
                  required
                  value={selectedCatForSub}
                  onChange={(e) => setSelectedCatForSub(e.target.value)}
                  className="h-8 px-2.5 text-xs rounded-lg border border-input bg-background"
                >
                  <option value="">-- Pilih Kategori --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">Nama Subkategori *</Label>
                  <Input
                    required
                    placeholder="Contoh: Espresso Based, Manual Brew"
                    value={subMgrName}
                    onChange={(e) => {
                      setSubMgrName(e.target.value);
                      if (!subMgrSlug) {
                        setSubMgrSlug(generateSlug(e.target.value));
                      }
                    }}
                    className="h-8 text-xs bg-background"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <Label className="text-xs">Slug URL</Label>
                  <Input
                    placeholder="otomatis dari nama"
                    value={subMgrSlug}
                    onChange={(e) => setSubMgrSlug(e.target.value)}
                    className="h-8 text-xs bg-background font-mono"
                  />
                </div>
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={submittingSubMgr || !subMgrName.trim() || !selectedCatForSub}
                className="w-fit text-xs gap-1.5"
              >
                {submittingSubMgr ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Plus className="size-3.5" />
                )}
                Tambah Subkategori
              </Button>
            </form>

            {/* List Kategori & Subkategori Yang Ada */}
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
                <span>Daftar Kategori & Subkategori Saat Ini</span>
                <Badge variant="outline" className="text-xs">
                  {categories.length} Kategori
                </Badge>
              </h3>

              <div className="flex flex-col gap-2.5 max-h-[350px] overflow-y-auto pr-1">
                {categories.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Belum ada kategori yang dibuat.
                  </p>
                ) : (
                  categories.map((cat) => {
                    const catSubs = subcategories.filter((s) => s.category_id === cat.id);
                    return (
                      <div
                        key={cat.id}
                        className="p-3 rounded-xl border border-border bg-card flex flex-col gap-2 shadow-xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground text-sm">
                              {cat.name}
                            </span>
                            <Badge variant="secondary" className="text-[10px]">
                              {cat.slug}
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteCategory(cat)}
                            title="Hapus Kategori"
                            className="size-7 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>

                        {cat.description && (
                          <p className="text-xs text-muted-foreground">{cat.description}</p>
                        )}

                        {/* Daftar Subkategori di bawah kategori ini */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-border/50">
                          <span className="text-[11px] text-muted-foreground font-medium">
                            Subkategori:
                          </span>
                          {catSubs.length === 0 ? (
                            <span className="text-[11px] text-muted-foreground italic">
                              Tidak ada
                            </span>
                          ) : (
                            catSubs.map((sub) => (
                              <span
                                key={sub.id}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted text-[11px] font-medium text-foreground"
                              >
                                {sub.name}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSubcategory(sub)}
                                  className="text-muted-foreground hover:text-destructive"
                                  title="Hapus subkategori"
                                >
                                  <X className="size-3" />
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* ================= SHEET KELOLA POSTER & GALERI KIOSK ================= */}
      <Sheet open={isGalleryOpen} onOpenChange={setIsGalleryOpen}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Layers className="size-5 text-amber-600" />
              Kelola Poster & Galeri: {activeProduct?.name}
            </SheetTitle>
            <SheetDescription>
              Upload poster promosi vertikal Kiosk, banner horizontal, atau foto galeri detail ke Supabase Bucket.
            </SheetDescription>
          </SheetHeader>

          {/* Form Upload Poster / Galeri Baru */}
          <form
            onSubmit={handleUploadGalleryImage}
            className="my-5 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 flex flex-col gap-3.5"
          >
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Upload className="size-4 text-amber-600" />
              Upload Poster / Gambar Baru
            </h3>

            {/* Input File & Preview */}
            <div className="flex items-center gap-4">
              <div className="relative size-20 rounded-lg border-2 border-dashed border-amber-500/40 bg-background flex items-center justify-center overflow-hidden shrink-0">
                {galleryPreview ? (
                  <img
                    src={galleryPreview}
                    alt="Preview"
                    className="size-full object-cover"
                  />
                ) : (
                  <ImageIcon className="size-6 text-muted-foreground/40" />
                )}
              </div>

              <div className="flex flex-col gap-1.5 flex-1">
                <input
                  type="file"
                  id="gallery-file-input"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  className="hidden"
                  onChange={handleGalleryFileSelect}
                  disabled={uploadingGallery}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById("gallery-file-input").click()}
                  disabled={uploadingGallery}
                  className="w-fit text-xs gap-1.5"
                >
                  <Upload className="size-3.5" />
                  Pilih File Poster/Gambar
                </Button>
                <span className="text-[11px] text-muted-foreground">
                  Maksimal 5 MB (JPG, PNG, WEBP)
                </span>
              </div>
            </div>

            {/* Tipe Gambar */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label className="text-xs">Tipe Media</Label>
                <select
                  value={galleryType}
                  onChange={(e) => setGalleryType(e.target.value)}
                  className="h-8 px-2.5 text-xs rounded-lg border border-input bg-background"
                >
                  <option value="POSTER">POSTER (Vertikal Kiosk)</option>
                  <option value="BANNER">BANNER (Banner Horizontal)</option>
                  <option value="GALLERY">GALLERY (Galeri Foto Menu)</option>
                  <option value="THUMBNAIL">THUMBNAIL (Cover Kasir)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <Label className="text-xs">Keterangan / Caption</Label>
                <Input
                  placeholder="Cth: Poster Promo Spesial"
                  value={galleryCaption}
                  onChange={(e) => setGalleryCaption(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={galleryIsPrimary}
                onChange={(e) => setGalleryIsPrimary(e.target.checked)}
                className="rounded border-input text-amber-600 focus:ring-amber-500 size-3.5"
              />
              <span>Jadikan cover utama produk</span>
            </label>

            <Button
              type="submit"
              size="sm"
              disabled={!galleryFile || uploadingGallery}
              className="bg-amber-600 hover:bg-amber-700 text-white gap-2 mt-1"
            >
              {uploadingGallery ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Mengunggah ke Supabase...
                </>
              ) : (
                <>
                  <Upload className="size-3.5" />
                  Unggah ke Supabase Storage
                </>
              )}
            </Button>
          </form>

          {/* Daftar Poster & Galeri Yang Sudah Ada */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center justify-between">
              <span>Daftar Gambar & Poster Terpasang</span>
              <Badge variant="outline" className="text-xs">
                {productImages.length} Media
              </Badge>
            </h3>

            {loadingImages ? (
              <div className="py-12 flex justify-center text-muted-foreground">
                <Loader2 className="size-6 animate-spin text-amber-600" />
              </div>
            ) : productImages.length === 0 ? (
              <div className="py-8 text-center border border-dashed rounded-xl text-muted-foreground text-xs flex flex-col items-center gap-1">
                <ImageIcon className="size-6 text-muted-foreground/40" />
                <p>Belum ada poster atau gambar tambahan untuk produk ini.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 max-h-[350px] overflow-y-auto pr-1">
                {productImages.map((img) => (
                  <div
                    key={img.id}
                    className="group relative rounded-xl border border-border bg-card overflow-hidden flex flex-col shadow-xs"
                  >
                    <div className="relative aspect-4/3 w-full bg-muted overflow-hidden">
                      <img
                        src={img.image_url}
                        alt={img.caption || "Product media"}
                        className="size-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <Badge
                        variant="secondary"
                        className="absolute top-2 left-2 text-[10px] font-semibold bg-background/80 backdrop-blur-xs"
                      >
                        {img.type}
                      </Badge>
                      {img.is_primary && (
                        <Badge className="absolute top-2 right-2 text-[10px] bg-amber-500 text-white font-semibold">
                          Primary
                        </Badge>
                      )}
                    </div>

                    <div className="p-2 flex items-center justify-between gap-1 text-xs">
                      <span className="truncate text-muted-foreground text-[11px]" title={img.caption || "-"}>
                        {img.caption || "Tanpa keterangan"}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteGalleryImage(img.id)}
                        className="size-6 text-destructive hover:bg-destructive/10 shrink-0"
                        title="Hapus gambar dari Supabase"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </LayoutDashboard>
  );
}
