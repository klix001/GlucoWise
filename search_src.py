import os, re

for root, dirs, files in os.walk('src'):
    for f in files:
        if f.endswith(('.ts', '.tsx', '.js', '.jsx')):
            p = os.path.join(root, f)
            with open(p, 'r', encoding='utf-8', errors='ignore') as fp:
                text = fp.read()
                # Check for localStorage, window.crypto, location, etc.
                for k in ['localStorage', 'sessionStorage', 'crypto.subtle', 'window.location', 'navigator.userAgent']:
                    if k in text:
                        print(f'{p}: contains {k}')
