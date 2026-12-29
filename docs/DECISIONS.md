# Karar günlüğü

Yeni kararlar en üste. Her satır: tarih, karar, neden.

| Tarih | Karar | Neden |
|---|---|---|
| 2026-12-29 | Puanlama kuralı: her ölçümün üç eşiği var (`full` 100, `good` 80, `zero` 0 puan, arası doğrusal); bir ölçütün puanı en kötü ölçümününkidir ve açıklama o ölçümden gelir | Her puan tek cümleyle açıklanabilsin; eşikler koda dokunmadan `src/curriculum/drills.json` içinde değişsin |
| 2026-12-29 | İlk toleranslar tahmindir (ör. beat kayması 10 / 25 / 100 ms, bas zamanlaması 0,1 / 0,5 / 8 vuruş); FLX4 ile gerçek denemelerden sonra ayarlanacak | Hazır bir ölçü kaynağı bulunmadı; bass swap ağırlıkları prototipteki 30/45/25 |
| 2026-12-29 | Puanlama TypeScript + Vitest ile yazıldı; Vite, MIDI sayfasıyla birlikte eklenecek. Prototip derlemesiz kalır | Henüz derlenecek bir ekran yok |
| 2026-11-17 | Tasarımdaki 5 ekran derlemesiz, tıklanabilir prototip olarak kuruldu (`index.html` + `src/ui/`); v0 `legacy/` altına taşındı. Vite + TypeScript, MIDI/puanlama kodu yazılırken (yapım sırası 1–3) kurulacak | Akışı FLX4 gelmeden görmek; bilgisayarda Node yok, prototip için gerekmiyor |
| 2026-11-17 | REVIEW madde 9–12 prototipte çözüldü: "Örneği dinle" kütüphaneye kadar kapalı, B2B'de duraklat/bitir, drill'de sonuç kartı deneme sırasında gizli, ortak `.sr-only` sınıfı | Tasarımdaki küçük açıklar koda taşınmasın |
| 2026-11-17 | Proje bilgisi depoda toplanır (`docs/`); gereksinimlerin ana kopyası `docs/REQUIREMENTS.md`, Sheets tablosu takip görünümü olarak senkron tutulur | Tek doğru kaynak; her oturum aynı yerden başlar |
| 2026-11-17 | Keşif bölümü tasarıma eklendi: tür, hot list, aktif setler, resmi oynatıcı, mağaza linki, sete uyum sütunu | 1001Tracklists benzeri keşif + bizim uyum farkımız |
| 2026-11-17 | Ürünün merkezi: AI koç + AI B2B partneri; seviyeli müfredat, FLX4 ile ölçülen drill'ler | Kullanıcının asıl hayali; aramalarda boş görünen alan |
| 2026-11-17 | AI partner üç katmanda yapılır: seçen → çalan → değerlendiren | Kolaydan zora; her katman tek başına kullanılabilir |
| 2026-11-17 | Sesi dinleyip yargılayan AI şimdilik kapsam dışı | Araştırma düzeyi; MIDI + beat grid ölçümü yeterli |
| 2026-11-17 | Şarkı analizi için önce Rekordbox XML kullanılır | Kendi analizimizi yazmaktan aylarca kısa; FLX4 ile Rekordbox geliyor |
| 2026-11-17 | Set planlayıcıya yeni özellik eklenmez | v0 yeterli; odak antrenman |
| 2026-11-17 | Depo private, lisans yok | Erken aşama; tüm haklar saklı. CV için ileride public yapılabilir |
| 2026-11-17 | Ad: Handover (depo `mertkarabiyik/handover`) | DJ'ler arası devir anı; "Geçiş"in karşılığı. Genel kelime olduğu için alan adında ek gerekecek |
| 2026-11-16 | Supabase projesi `gecis` açıldı, şema kuruldu, sonra duraklatıldı | Hesaplar aşamasına kadar gerek yok |
| 2026-11-16 | Yol haritası aşamalı, her aşamanın geçiş şartı var | Altyapı kullanıcıdan önce gelmesin |
| 2026-11-16 | Arayüz TR/EN/DE | Kullanıcı yalnız Türkçe istemedi |
| 2026-11-16 | Müzik lisansı alınmaz; kullanıcının kendi dosyaları, resmi embed'ler ve mağaza linkleri | Bireysel geliştirici için lisans gerçekçi değil |
| 2026-11-16 | Startup değil, süresi sınırlı proje olarak yürütülür (Şubat 2027 setine kadar) | Pazar küçük, doğrulama yok; CV ve kendi kullanım değeri kesin |
