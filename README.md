# Kıraç 3B harita (zombi oyunu için)

Kıraç, Esenyurt'un gerçek sokak, bina ve arazi verisiyle kurulmuş 3B haritası.

- `site/`: çalışan harita (index.html, harita.js, veri dosyaları)
- `araclar/hazirla.py`: ham veriyi haritanın kullandığı dosyalara çevirir
- `veri/`: ham veri. `.github/workflows` içindeki görevler indirir

Kaynaklar: OpenStreetMap ve Microsoft (Overture Maps, ODbL), GlobalBuildingAtlas TU Münih (CC BY-NC 4.0, ticari kullanıma kapalı), Mapzen Terrain Tiles. 3B motor: three.js (MIT).

## Kargo oyunu

- `site/surus.js`: araba modeli, sürüş fiziği, çarpışma, kamera, ses
- `site/kargo.js`: vardiya, paketler, yol tarifi, mini harita, büyük harita, geliştirmeler
- `site/trafik.js`: trafik, sollama, rakip kuryeler
- `site/araclar.js`: Doblo, motosiklet, kamyonet ve trafik arabalarının modelleri
- `araclar/araba.py`: araba modelini ve ses kayıtlarını hazırlar (sesler BigSoundBank, CC0)
- `araclar/blender_esya.py`: sokak eşyalarını Blender'da modeller (`esya/esya.blend` Blender ile açılır)
- `araclar/gorsel.py`: HDRI gökyüzü ve yüzey dokularını hazırlar (Poly Haven, CC0)

## Yayınlama (Cloudflare)

`wrangler.jsonc` hazır, `site` klasörü olduğu gibi yayınlanır. Derleme komutu yok, dağıtım komutu `npx wrangler deploy`.
