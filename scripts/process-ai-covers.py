import os, glob
from PIL import Image

BRAIN_DIR = r"C:\Users\admin\.gemini\antigravity\brain\69cd51a2-9711-4c3d-b702-8810c8b17d02"
OUT_DIR = os.path.join(os.getcwd(), "public", "assets", "game-covers")
os.makedirs(OUT_DIR, exist_ok=True)

MAP = {
    "chess": "chess_3d_thumbnail_*.jpg",
    "quan": "o_an_quan_thumbnail_*.jpg",
    "tienlen": "tien_len_mien_nam_thumbnail_*.jpg",
    "poker": "poker_hub_thumbnail_*.jpg",
    "elementia": "elementia_thumbnail_*.jpg",
    "baibip": "bai_bip_thumbnail_*.jpg",
    "meono": "meo_no_thumbnail_*.jpg",
    "scoundrel": "scoundrel_thumbnail_*.jpg",
    "typhu": "co_ty_phu_thumbnail_*.jpg",
    "cangua": "co_ca_ngua_thumbnail_*.jpg",
    "khaihoang": "khai_hoang_thumbnail_*.jpg",
    "lanhdia": "lanh_dia_thumbnail_*.jpg",
    "battran": "bat_tran_thumbnail_*.jpg",
    "masoi": "werewolf_thumbnail_*.jpg",
    "hosomat": "ho_so_mat_thumbnail_*.jpg",
    "bowling": "bowling_thumbnail_*.jpg",
}

def crop_16_10(im):
    w, h = im.size
    target_ratio = 16 / 10
    cur_ratio = w / h
    if cur_ratio > target_ratio:
        new_w = int(round(h * target_ratio))
        left = (w - new_w) // 2
        return im.crop((left, 0, left + new_w, h))
    else:
        new_h = int(round(w / target_ratio))
        top = (h - new_h) // 2
        return im.crop((0, top, w, top + new_h))

done = 0
for game_id, pattern in MAP.items():
    matches = sorted(glob.glob(os.path.join(BRAIN_DIR, pattern)))
    if not matches:
        print(f"MISSING: {game_id}")
        continue
    src = matches[-1]
    im = Image.open(src).convert("RGB")
    cropped = crop_16_10(im)
    img960 = cropped.resize((960, 600), Image.Resampling.LANCZOS)
    img480 = cropped.resize((480, 300), Image.Resampling.LANCZOS)
    p960 = os.path.join(OUT_DIR, f"{game_id}.webp")
    p480 = os.path.join(OUT_DIR, f"{game_id}-480.webp")
    img960.save(p960, "WEBP", quality=86, method=6)
    img480.save(p480, "WEBP", quality=84, method=6)
    print(f"OK {game_id}: {os.path.getsize(p960)//1024}KB (960) / {os.path.getsize(p480)//1024}KB (480)")
    done += 1

print(f"Processed {done}/{len(MAP)} AI covers.")
