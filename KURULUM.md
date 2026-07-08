# Eşya Panosu — Kurulum ve Yayınlama Rehberi

Toplam süre: ~30-45 dakika. Sıfır maliyet.

---

## ADIM 1: Supabase (veritabanı) — 10 dk

1. https://supabase.com → GitHub hesabınla ücretsiz kayıt ol.
2. "New project" → isim: `esya-panosu`, bölge: `eu-central-1 (Frankfurt)` (Türkiye'ye en yakın), güçlü bir DB şifresi belirle (bir yere not et).
3. Proje açılınca sol menüden **SQL Editor** → "New query" → aşağıdaki SQL'i yapıştır ve **Run**:

```sql
-- İlanlar tablosu
create table listings (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('giving', 'seeking')),
  title text not null,
  category text not null,
  description text default '',
  location text default '',
  contact text not null,
  status text not null default 'active' check (status in ('active', 'taken')),
  created_at timestamptz not null default now()
);

-- Herkese açık okuma/yazma (üyeliksiz MVP için)
alter table listings enable row level security;

create policy "herkes okuyabilir" on listings
  for select using (true);

create policy "herkes ekleyebilir" on listings
  for insert with check (true);

create policy "herkes durum güncelleyebilir" on listings
  for update using (true);

-- Realtime'ı aç (yeni ilan anında görünsün)
alter publication supabase_realtime add table listings;
```

4. Sol menüden **Project Settings → API**:
   - `Project URL` değerini kopyala
   - `anon public` key değerini kopyala

> Not: Bu MVP'de herkes ekleme/güncelleme yapabiliyor (üyelik yok). Bu bilinçli bir tercih —
> sürtünmesiz başlamak için. Spam olursa sonraki adımda basit doğrulama ekleriz.

---

## ADIM 2: Projeyi bilgisayarında çalıştır — 10 dk

Gereksinim: Node.js 18+ (https://nodejs.org)

```bash
cd esya-panosu
npm install
```

Proje klasöründe `.env` dosyası oluştur (`.env.example`'ı kopyala) ve doldur:

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbG...
```

Çalıştır:

```bash
npm run dev
```

Tarayıcıda `http://localhost:5173` aç → bir test ilanı gir → Supabase'de
**Table Editor → listings** tablosunda satırı gör. Çalışıyorsa devam.

---

## ADIM 3: Vercel'e yayınla — 10 dk

1. Projeyi GitHub'a yükle:

```bash
git init
git add .
git commit -m "ilk sürüm"
# GitHub'da boş repo aç (esya-panosu), sonra:
git remote add origin https://github.com/KULLANICI_ADIN/esya-panosu.git
git push -u origin main
```

2. https://vercel.com → GitHub ile giriş → "Add New Project" → `esya-panosu` reposunu seç.
3. **Environment Variables** bölümüne iki değişkeni ekle:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy** → 1-2 dk sonra `esya-panosu.vercel.app` gibi bir linkin olur.

Bu linki telefonda aç, bir ilan gir, başka bir cihazdan da görüldüğünü doğrula. Bitti.

---

## ADIM 4 (deploy'dan hemen sonra): Cold start

- Kendin 3-5 GERÇEK ilan gir (elinde vermek istediğin ne varsa).
- Linki önce 3-5 güvendiğin arkadaşına at, onlar da birer ilan girsin.
- Pano boş görünmeden kimseye toplu duyuru yapma — boş pano ölü pano izlenimi verir.

## Bilinen sınırlar (bilinçli olarak v1'de yok)

- Fotoğraf yükleme → v2 (Supabase Storage ile kolay eklenir)
- Üyelik/giriş → v2 (spam olursa)
- İlan silme → şimdilik "alındı" işaretleme yeterli
- Otomatik eski ilan temizliği → v2

Bir sorunla karşılaşırsan hata mesajını kopyala, birlikte çözeriz.
