# [GORUNTUX] Faz 2: X video mp4 cozumleme yardimcilari (app.py'den cikarildi).
# Saf/durumsuz: yalniz builtin kullanir (import gerekmez). api_x_video route'u app.py'de kalir.


# ---- [MOBIL VIDEO INDIR] X video cozumleyici (iPhone Kisayolu + mobil web icin) --------------------
# Masaustu eklentisi sunucusuz calisir; ancak iOS'ta eklenti/chrome.downloads yok. Mobil icin ayni
# syndication beynini sunucu-tarafinda kullaniyoruz (sunucu-sunucu => CORS yok). TOKEN: cdn.syndication
# ANY bos-olmayan token'i kabul ediyor (garbage test: HTTP 200), bu yuzden V8 base36 taklidi GEREKMEZ.
# Gizlilik: yalniz PUBLIC tweet id'si Twitter CDN'ine gider; kullanici kimligi/cerezi GONDERILMEZ.
def _x_syn_token(tweet_id):
    # Plausible/deterministik, bos-olmayan token (id tabanli base36). Gecerlilik icin dogru olmasi sart degil.
    try:
        x = (int(tweet_id) // 1000) + 1
    except Exception:
        return "a"
    D = "0123456789abcdefghijklmnopqrstuvwxyz"
    s = ""
    while x > 0:
        s = D[x % 36] + s
        x //= 36
    return s or "a"
def _x_syn_best_mp4(variants):
    best, bb = None, -1
    for v in (variants or []):
        if not isinstance(v, dict):
            continue
        ct = v.get("content_type") or v.get("type")
        uu = v.get("url") or v.get("src")
        if ct == "video/mp4" and uu and (v.get("bitrate") or 0) > bb:
            bb = v.get("bitrate") or 0
            best = uu
    return best
def _x_syn_media_urls(j):
    # Tek bir tweet-sozlugundeki (ana VEYA quoted) her videonun en yuksek bitrate mp4'u.
    out = []
    if not isinstance(j, dict):
        return out
    md = j.get("mediaDetails") or (j.get("extended_entities") or {}).get("media") or []
    for m in md:
        vi = m.get("video_info") if isinstance(m, dict) else None
        if vi and vi.get("variants"):
            b = _x_syn_best_mp4(vi["variants"])
            if b and b not in out:
                out.append(b)
    if not out:
        vid = j.get("video") or {}
        if vid.get("variants"):
            b = _x_syn_best_mp4(vid["variants"])
            if b:
                out.append(b)
    return out
def _x_syn_video_list(j):
    # ANA tweet videosu ONCELIKLI. Ana tweet'te video yoksa ALINTI (quoted) tweet'in videosuna
    # dus -> mobil paylasimda cogu zaman alinti videosu indirilmek istenir (ornek: alinti-RT).
    out = _x_syn_media_urls(j)
    if not out and isinstance(j, dict):
        out = _x_syn_media_urls(j.get("quoted_tweet") or {})
    return out
