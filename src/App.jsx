import React, { useState, useEffect, useMemo, useRef } from "react";
import { Plus, X, Package, Search, MapPin, Clock, Check, ChevronDown, RefreshCw, Image as ImageIcon, Loader2 } from "lucide-react";
import { supabase } from "./supabase";

const PHOTO_BUCKET = "listing-photos";
const MAX_PHOTO_MB = 5;

const CATEGORIES = ["Mobilya", "Elektronik", "Kitap", "Mutfak", "Giyim", "Ders Malzemesi", "Diğer"];

const CATEGORY_ICONS = {
  "Mobilya": "🪑",
  "Elektronik": "🔌",
  "Kitap": "📚",
  "Mutfak": "🍳",
  "Giyim": "👕",
  "Ders Malzemesi": "📐",
  "Diğer": "📦",
};

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "az önce";
  if (mins < 60) return `${mins} dk önce`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} sa önce`;
  const days = Math.floor(hours / 24);
  return `${days} gün önce`;
}

function Badge({ children, tone = "default" }) {
  const tones = {
    default: "bg-stone-100 text-stone-600",
    giving: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    seeking: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    taken: "bg-stone-200 text-stone-500",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

function NewListingForm({ onSubmit, onClose, submitting }) {
  const [type, setType] = useState("giving");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [contact, setContact] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const fileInputRef = useRef(null);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Lütfen bir resim dosyası seç.");
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setError(`Fotoğraf ${MAX_PHOTO_MB} MB'den küçük olmalı.`);
      return;
    }
    setError("");
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = () => {
    if (!title.trim() || !contact.trim()) {
      setError("Başlık ve iletişim bilgisi zorunlu.");
      return;
    }
    if (price.trim() && (isNaN(Number(price)) || Number(price) < 0)) {
      setError("Fiyat geçerli bir sayı olmalı.");
      return;
    }
    onSubmit({
      type,
      title: title.trim(),
      category,
      description: description.trim(),
      location: location.trim(),
      contact: contact.trim(),
      price: type === "giving" && price.trim() ? Number(price) : null,
      photoFile,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-900/40 backdrop-blur-sm p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-stone-100 px-5 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-900">Yeni ilan</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-stone-100 transition-colors" aria-label="Kapat">
            <X size={20} className="text-stone-500" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setType("giving")}
              className={`py-3 rounded-xl font-semibold text-sm transition-all ${
                type === "giving" ? "bg-emerald-600 text-white shadow-sm" : "bg-stone-100 text-stone-500"
              }`}
            >
              Veriyorum
            </button>
            <button
              onClick={() => setType("seeking")}
              className={`py-3 rounded-xl font-semibold text-sm transition-all ${
                type === "seeking" ? "bg-amber-600 text-white shadow-sm" : "bg-stone-100 text-stone-500"
              }`}
            >
              Arıyorum
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Ne olduğu</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Çalışma masası, hesap makinesi..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Kategori</label>
            <div className="relative">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full appearance-none px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-800 text-sm bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3.5 top-3 text-stone-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Fotoğraf <span className="text-stone-400 font-normal">(opsiyonel)</span>
            </label>
            {photoPreview ? (
              <div className="relative w-full h-40 rounded-xl overflow-hidden border border-stone-200">
                <img src={photoPreview} alt="Önizleme" className="w-full h-full object-cover" />
                <button
                  onClick={removePhoto}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-stone-900/70 text-white hover:bg-stone-900 transition-colors"
                  aria-label="Fotoğrafı kaldır"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-24 rounded-xl border-2 border-dashed border-stone-200 flex flex-col items-center justify-center gap-1 text-stone-400 hover:border-stone-300 hover:text-stone-500 transition-colors"
              >
                <ImageIcon size={20} />
                <span className="text-xs font-medium">Fotoğraf ekle</span>
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Açıklama <span className="text-stone-400 font-normal">(opsiyonel)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Durumu, boyutu, neden verdiğin vs."
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-800 text-sm resize-none"
            />
          </div>

          {type === "giving" && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">
                Fiyat <span className="text-stone-400 font-normal">(boş bırakırsan "Bedava" görünür)</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 pr-12 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-800 text-sm"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-stone-400">TL</span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Konum <span className="text-stone-400 font-normal">(opsiyonel)</span>
            </label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Örn: A blok yurt, Kızılay yakını..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Nasıl ulaşılır</label>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Instagram kullanıcı adı, telefon..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-800 text-sm"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-stone-900 text-white font-semibold text-sm hover:bg-stone-800 transition-colors disabled:opacity-50"
          >
            {submitting ? "Yayınlanıyor…" : "İlanı yayınla"}
          </button>

          <p className="text-xs text-stone-400 text-center">
            İletişim bilgin ilanda herkese görünür olacak.
          </p>
        </div>
      </div>
    </div>
  );
}

function ListingCard({ item, onToggleTaken }) {
  const isTaken = item.status === "taken";
  return (
    <div className={`rounded-2xl border p-4 transition-all ${isTaken ? "border-stone-100 bg-stone-50/60" : "border-stone-200 bg-white hover:border-stone-300"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {item.photo_url ? (
            <img
              src={item.photo_url}
              alt={item.title}
              className={`w-14 h-14 rounded-lg object-cover shrink-0 ${isTaken ? "opacity-50 grayscale" : ""}`}
            />
          ) : (
            <div className="text-2xl leading-none mt-0.5 shrink-0">{CATEGORY_ICONS[item.category] || "📦"}</div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge tone={isTaken ? "taken" : item.type === "giving" ? "giving" : "seeking"}>
                {isTaken ? "Alındı" : item.type === "giving" ? "Veriyor" : "Arıyor"}
              </Badge>
              {item.type === "giving" && !isTaken && (
                <Badge tone={item.price ? "default" : "giving"}>
                  {item.price ? `${item.price} TL` : "Bedava"}
                </Badge>
              )}
              <span className="text-xs text-stone-400">{item.category}</span>
            </div>
            <h3 className={`font-semibold text-stone-900 ${isTaken ? "line-through decoration-stone-300 text-stone-400" : ""}`}>
              {item.title}
            </h3>
            {item.description && (
              <p className="text-sm text-stone-500 mt-1">{item.description}</p>
            )}
            <div className="flex items-center gap-3 mt-2 text-xs text-stone-400 flex-wrap">
              {item.location && (
                <span className="flex items-center gap-1"><MapPin size={12} /> {item.location}</span>
              )}
              <span className="flex items-center gap-1"><Clock size={12} /> {timeAgo(item.created_at)}</span>
            </div>
            <p className="text-xs text-stone-500 mt-1.5">
              İletişim: <span className="font-medium text-stone-700">{item.contact}</span>
            </p>
          </div>
        </div>
        <button
          onClick={() => onToggleTaken(item)}
          className={`shrink-0 p-2 rounded-full transition-colors ${
            isTaken ? "bg-stone-100 text-stone-400 hover:bg-stone-200" : "bg-stone-50 text-stone-400 hover:bg-emerald-50 hover:text-emerald-600"
          }`}
          title={isTaken ? "Tekrar aktif yap" : "Alındı olarak işaretle"}
        >
          <Check size={16} />
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loadError, setLoadError] = useState("");

  const fetchListings = async () => {
    setLoading(true);
    setLoadError("");
    const { data, error } = await supabase
      .from("listings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) {
      console.error(error);
      setLoadError("İlanlar yüklenemedi. Sayfayı yenilemeyi dene.");
    } else {
      setItems(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchListings();

    // Realtime: başka biri ilan ekleyince/güncelleyince anında görün
    const channel = supabase
      .channel("listings-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "listings" }, () => {
        fetchListings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleAdd = async ({ photoFile, ...data }) => {
    setSubmitting(true);

    let photo_url = null;
    if (photoFile) {
      const ext = photoFile.name.split(".").pop() || "jpg";
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(path, photoFile);
      if (uploadError) {
        console.error(uploadError);
        setSubmitting(false);
        alert("Fotoğraf yüklenemedi. İlanı fotoğrafsız tekrar dene ya da farklı bir görsel seç.");
        return;
      }
      const { data: publicUrlData } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);
      photo_url = publicUrlData?.publicUrl || null;
    }

    const { error } = await supabase.from("listings").insert([{ ...data, photo_url }]);
    setSubmitting(false);
    if (error) {
      console.error(error);
      alert("İlan yayınlanamadı. Tekrar dene.");
      return;
    }
    setShowForm(false);
    fetchListings();
  };

  const handleToggleTaken = async (item) => {
    const newStatus = item.status === "taken" ? "active" : "taken";
    const { error } = await supabase
      .from("listings")
      .update({ status: newStatus })
      .eq("id", item.id);
    if (error) {
      console.error(error);
      return;
    }
    fetchListings();
  };

  const filtered = useMemo(() => {
    return items
      .filter((it) => filter === "all" || it.type === filter)
      .filter((it) => categoryFilter === "all" || it.category === categoryFilter)
      .filter((it) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return it.title.toLowerCase().includes(q) || it.description?.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === "taken" ? 1 : -1;
        return new Date(b.created_at) - new Date(a.created_at);
      });
  }, [items, filter, categoryFilter, query]);

  const activeCount = items.filter((i) => i.status !== "taken").length;

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-2xl mx-auto px-4 pb-28">
        <header className="pt-8 pb-6">
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-xl bg-stone-900 flex items-center justify-center shrink-0">
              <Package size={18} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Eşya Panosu</h1>
          </div>
          <p className="text-sm text-stone-500 pl-11">
            {loading ? "Yükleniyor…" : `${activeCount} aktif ilan · semtte el değiştiren eşyalar`}
          </p>
        </header>

        <div className="space-y-3 mb-5">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="İlanlarda ara…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-stone-800"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {[
              { key: "all", label: "Hepsi" },
              { key: "giving", label: "Veriyor" },
              { key: "seeking", label: "Arıyor" },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  filter === f.key ? "bg-stone-900 text-white" : "bg-white text-stone-500 border border-stone-200"
                }`}
              >
                {f.label}
              </button>
            ))}
            <div className="w-px bg-stone-200 shrink-0 mx-0.5" />
            <button
              onClick={() => setCategoryFilter("all")}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                categoryFilter === "all" ? "bg-stone-900 text-white" : "bg-white text-stone-500 border border-stone-200"
              }`}
            >
              Tüm kategoriler
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategoryFilter(c)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === c ? "bg-stone-900 text-white" : "bg-white text-stone-500 border border-stone-200"
                }`}
              >
                {CATEGORY_ICONS[c]} {c}
              </button>
            ))}
          </div>
        </div>

        {loadError && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm flex items-center justify-between">
            {loadError}
            <button onClick={fetchListings} className="p-1.5 rounded-full hover:bg-red-100">
              <RefreshCw size={14} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-stone-400 text-sm">Yükleniyor…</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-stone-400 text-sm">
              {items.length === 0 ? "Henüz ilan yok. İlk ilanı sen paylaş." : "Bu filtreye uyan ilan yok."}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item) => (
              <ListingCard key={item.id} item={item} onToggleTaken={handleToggleTaken} />
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => setShowForm(true)}
        className="fixed bottom-6 right-6 sm:right-1/2 sm:translate-x-[17rem] w-14 h-14 rounded-full bg-stone-900 text-white shadow-lg shadow-stone-900/20 flex items-center justify-center hover:bg-stone-800 transition-colors"
        aria-label="Yeni ilan ekle"
      >
        <Plus size={24} />
      </button>

      {showForm && (
        <NewListingForm onSubmit={handleAdd} onClose={() => setShowForm(false)} submitting={submitting} />
      )}
    </div>
  );
}
