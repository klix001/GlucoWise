"""
GlucoWise Android APK Bundler (Production Native Wrapper)
Deterministic zero-expansion DEX relocation and API 28 compliance for Android & BlueStacks.
"""
import os
import sys
import struct
import zlib
import hashlib
import zipfile
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw
from inline_html import inline_web_bundle

def generate_icons(output_dir):
    os.makedirs(output_dir, exist_ok=True)
    sizes = {
        'mdpi': 108,
        'hdpi': 162,
        'xhdpi': 216,
        'xxhdpi': 324,
        'xxxhdpi': 432
    }
    
    for name, size in sizes.items():
        img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        
        # Rounded base
        r = size // 5
        teal = (8, 127, 140, 255)
        margin = size // 8
        draw.rounded_rectangle([margin, margin, size - margin, size - margin], radius=r, fill=teal)
        
        # Drop shape
        cx, cy = size // 2, size // 2
        drop_w = size // 3
        drop_h = size // 2
        
        top = (cx, cy - drop_h // 2)
        left = (cx - drop_w // 2, cy + drop_h // 3)
        right = (cx + drop_w // 2, cy + drop_h // 3)
        
        draw.chord([cx - drop_w//2, cy - drop_h//6, cx + drop_w//2, cy + drop_h//2], 0, 180, fill=(20, 184, 166, 255))
        draw.polygon([top, left, right], fill=(56, 189, 248, 255))
        
        # ECG Pulse line
        line_w = max(2, size // 30)
        p1 = (cx - size//5, cy + size//12)
        p2 = (cx - size//10, cy + size//12)
        p3 = (cx - size//20, cy - size//10)
        p4 = (cx, cy + size//8)
        p5 = (cx + size//20, cy - size//16)
        p6 = (cx + size//10, cy + size//12)
        p7 = (cx + size//5, cy + size//12)
        draw.line([p1, p2, p3, p4, p5, p6, p7], fill=(255, 255, 255, 255), width=line_w)
        
        # Sparkle
        star_x = cx + size//4
        star_y = cy - size//4
        sw = max(2, size // 25)
        draw.ellipse([star_x - sw, star_y - sw, star_x + sw, star_y + sw], fill=(254, 240, 138, 255))
        
        img.save(os.path.join(output_dir, f'ic_launcher_foreground_{name}.png'))

def patch_classes3_dex(dex_bytes):
    dex = bytearray(dex_bytes)
    orig_len = len(dex)
    assert orig_len == 34572, f"Expected 34572 bytes, got {orig_len}"

    s1 = 'file:///android_asset/index.html' # 32 chars
    s2 = 'icu.zhuzhiliao.ai'               # 17 chars

    s1_bytes = bytes([len(s1)]) + s1.encode('utf-8') + b'\x00' # 34 bytes
    s2_bytes = bytes([len(s2)]) + s2.encode('utf-8') + b'\x00' # 19 bytes
    assert len(s1_bytes) + len(s2_bytes) == 53

    # Replace the 53 bytes at 29255 (old string 424 and 425)
    dex[29255 : 29255 + 53] = s1_bytes + s2_bytes
    assert len(dex) == orig_len

    s1_off = 29255
    s2_off = 29255 + len(s1_bytes) # 29289

    # Update string_ids
    string_ids_size, string_ids_off = struct.unpack('<II', dex[56:64])
    old_string_offsets = [struct.unpack('<I', dex[string_ids_off + i*4 : string_ids_off + (i+1)*4])[0] for i in range(string_ids_size)]

    # 378 is the insertion point for s1 (between f$3 and fileChooserCallback)
    new_string_offsets = []
    for i in range(378):
        new_string_offsets.append(old_string_offsets[i])
    new_string_offsets.append(s1_off)
    for i in range(378, 424):
        new_string_offsets.append(old_string_offsets[i])
    new_string_offsets.append(s2_off)
    for i in range(426, string_ids_size):
        new_string_offsets.append(old_string_offsets[i])

    assert len(new_string_offsets) == string_ids_size

    for i, off in enumerate(new_string_offsets):
        struct.pack_into('<I', dex, string_ids_off + i*4, off)

    def map_str_idx(idx):
        if idx < 378:
            return idx
        elif idx == 424:
            return 378
        elif 378 <= idx < 424:
            return idx + 1
        elif idx == 425:
            return 425
        else:
            return idx

    # Update metadata string references:
    field_ids_size, field_ids_off = struct.unpack('<II', dex[80:88])
    for i in range(field_ids_size):
        name_idx = struct.unpack('<I', dex[field_ids_off + i*8 + 4 : field_ids_off + i*8 + 8])[0]
        struct.pack_into('<I', dex, field_ids_off + i*8 + 4, map_str_idx(name_idx))

    method_ids_size, method_ids_off = struct.unpack('<II', dex[88:96])
    for i in range(method_ids_size):
        name_idx = struct.unpack('<I', dex[method_ids_off + i*8 + 4 : method_ids_off + i*8 + 8])[0]
        struct.pack_into('<I', dex, method_ids_off + i*8 + 4, map_str_idx(name_idx))

    # Bytecode const-string instructions
    for p in [8470, 10476, 12250, 12712]:
        s_idx = struct.unpack('<H', dex[p+2:p+4])[0]
        new_s = map_str_idx(s_idx)
        struct.pack_into('<H', dex, p+2, new_s)

    # Static values in BuildConfig and MainActivity
    for off in [33929, 33938]:
        val = struct.unpack('<H', dex[off:off+2])[0]
        if val == 424:
            struct.pack_into('<H', dex, off, 378)

    # Recompute SHA1 and Adler32 checksums
    dex[12:32] = hashlib.sha1(dex[32:]).digest()
    dex[8:12] = struct.pack('<I', zlib.adler32(dex[12:]) & 0xffffffff)

    return bytes(dex)

def build_apk(template_apk_path, dist_dir, output_apk_path):
    print(f'==> Building GlucoWise Android APK from {dist_dir}...')
    
    # 0. Inline web assets
    print('==> Inlining web bundle with safe storage polyfills and offline font isolation...')
    inlined_html = inline_web_bundle(dist_dir)
    inlined_path = Path(dist_dir) / 'index.html'
    with open(inlined_path, 'w', encoding='utf-8') as f:
        f.write(inlined_html)
        
    temp_dir = Path('tools/build_tmp')
    temp_dir.mkdir(parents=True, exist_ok=True)
    
    icon_dir = temp_dir / 'icons'
    generate_icons(icon_dir)
    
    old_pkg = 'icu.zhuzhiliao.web.android'
    new_pkg = 'com.glucowise.healthapp.ai'
    
    unsigned_apk = temp_dir / 'unsigned.apk'
    
    with zipfile.ZipFile(template_apk_path, 'r') as zin:
        manifest = bytearray(zin.read('AndroidManifest.xml'))
        arsc = bytearray(zin.read('resources.arsc'))
        dex = zin.read('classes3.dex')
        
        # Patch package name in manifest
        manifest = manifest.replace(old_pkg.encode('utf-16le'), new_pkg.encode('utf-16le'))
        
        # Set targetSdkVersion to 28 (Android 9 Pie)
        # Enables setAllowFileAccess by default, prevents API 30+ file:// blocks and API 37 permission crashes
        struct.pack_into('<I', manifest, 3896, 28)
        
        # Patch resources.arsc
        arsc = arsc.replace(old_pkg.encode('utf-16le'), new_pkg.encode('utf-16le'))
        pos = arsc.find('竹知了'.encode('utf-8'))
        if pos != -1:
            arsc[pos-2:pos+9] = b'\x09\x09GlucoWise'
            
        # Patch classes3.dex with strict zero-expansion MUTF-8 relocation
        patched_dex = patch_classes3_dex(dex)
        
        # Map icon files
        icon_replacements = {
            'res/drawable-mdpi-v4/ic_launcher_foreground.png': icon_dir / 'ic_launcher_foreground_mdpi.png',
            'res/drawable-hdpi-v4/ic_launcher_foreground.png': icon_dir / 'ic_launcher_foreground_hdpi.png',
            'res/drawable-xhdpi-v4/ic_launcher_foreground.png': icon_dir / 'ic_launcher_foreground_xhdpi.png',
            'res/drawable-xxhdpi-v4/ic_launcher_foreground.png': icon_dir / 'ic_launcher_foreground_xxhdpi.png',
            'res/drawable-xxxhdpi-v4/ic_launcher_foreground.png': icon_dir / 'ic_launcher_foreground_xxxhdpi.png',
        }
        
        with zipfile.ZipFile(unsigned_apk, 'w', compression=zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                if item.filename == 'AndroidManifest.xml':
                    zout.writestr(item, manifest)
                elif item.filename == 'resources.arsc':
                    zout.writestr(item, arsc)
                elif item.filename == 'classes3.dex':
                    zout.writestr(item, patched_dex)
                elif item.filename in icon_replacements and icon_replacements[item.filename].exists():
                    with open(icon_replacements[item.filename], 'rb') as ic:
                        zout.writestr(item, ic.read())
                elif item.filename.startswith('META-INF/'):
                    continue
                else:
                    zout.writestr(item, zin.read(item.filename))
                    
            # Embed web assets into assets/
            dist_path = Path(dist_dir)
            for f in dist_path.rglob('*'):
                if f.is_file():
                    rel_path = f.relative_to(dist_path).as_posix()
                    arcname = f'assets/{rel_path}'
                    with open(f, 'rb') as web_f:
                        zout.writestr(arcname, web_f.read(), compress_type=zipfile.ZIP_DEFLATED)
                        
    print('==> Signing APK with v2 + v3 signatures using persistent debug key...')
    os.makedirs(os.path.dirname(output_apk_path), exist_ok=True)
    
    key_file = Path('tools/debug_key.pem')
    cert_file = Path('tools/debug_key.crt')
    if not key_file.exists() or not cert_file.exists():
        subprocess.run(['sign-apk', 'generate-key', str(key_file), str(cert_file)], check=True)
        
    subprocess.run([
        'sign-apk', 'sign', '--v2', '--v3',
        '--key', str(key_file), '--cert', str(cert_file),
        str(unsigned_apk), str(output_apk_path)
    ], check=True)
    
    print(f'==> Successfully built signed APK: {output_apk_path}')
    res = subprocess.run(['sign-apk', 'verify', str(output_apk_path)], capture_output=True, text=True)
    print(res.stdout)

if __name__ == '__main__':
    template = 'tools/template.apk'
    dist = 'dist'
    out = sys.argv[1] if len(sys.argv) > 1 else 'dist-apk/GlucoWise.apk'
    build_apk(template, dist, out)
