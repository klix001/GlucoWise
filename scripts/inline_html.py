import re
from pathlib import Path

def inline_web_bundle(dist_dir: str) -> str:
    dist = Path(dist_dir)
    html_file = dist / 'index.html'
    
    with open(html_file, 'r', encoding='utf-8') as f:
        html = f.read()
        
    # Find CSS file
    css_files = list(dist.glob('assets/*.css'))
    css_content = ''
    if css_files:
        with open(css_files[0], 'r', encoding='utf-8') as f:
            css_content = f.read()
        # Remove blocking network @import for fonts when running offline in WebView
        css_content = re.sub(r'@import\s+["\']https?://fonts\.googleapis\.com[^"\']+["\'];?', '', css_content)
        html = re.sub(r'<link[^>]+rel=["\']stylesheet["\'][^>]*>', f'<style>\n{css_content}\n</style>', html)
        
    # Find JS file
    js_files = list(dist.glob('assets/*.js'))
    js_content = ''
    if js_files:
        with open(js_files[0], 'r', encoding='utf-8') as f:
            js_content = f.read()
        html = re.sub(r'<script[^>]+src=["\'][^"\']+\.js["\'][^>]*></script>', '', html)
        
    # Robust polyfill for file:// scheme: storage, crypto, unhandledrejection, and visual error reporting
    polyfill = """
<script>
(function() {
  // 1. Safe in-memory storage polyfills
  var memStorage = {};
  function makeStorage() {
    return {
      getItem: function(k) { return memStorage.hasOwnProperty(k) ? memStorage[k] : null; },
      setItem: function(k, v) { memStorage[k] = String(v); },
      removeItem: function(k) { delete memStorage[k]; },
      clear: function() { memStorage = {}; },
      key: function(i) { return Object.keys(memStorage)[i] || null; },
      get length() { return Object.keys(memStorage).length; }
    };
  }

  try {
    var k = '__glu_test__';
    window.localStorage.setItem(k, k);
    window.localStorage.removeItem(k);
  } catch(e) {
    try {
      Object.defineProperty(window, 'localStorage', { value: makeStorage(), configurable: true, writable: true });
    } catch(err) {}
  }

  try {
    var s = '__glu_test_s__';
    window.sessionStorage.setItem(s, s);
    window.sessionStorage.removeItem(s);
  } catch(e) {
    try {
      Object.defineProperty(window, 'sessionStorage', { value: makeStorage(), configurable: true, writable: true });
    } catch(err) {}
  }

  // 2. Crypto subtle mock for offline file:// context
  if (!window.crypto) {
    try { window.crypto = {}; } catch(e) {}
  }
  if (window.crypto && !window.crypto.subtle) {
    try {
      window.crypto.subtle = {
        digest: function(algo, data) {
          // Fast fallback SHA-256 stub returning 32 zero bytes
          return Promise.resolve(new Uint8Array(32).buffer);
        }
      };
    } catch(e) {}
  }

  // 3. Global error overlay (catches both sync errors and async promise rejections)
  function showFatalError(title, msg) {
    var errBox = document.getElementById('glu-err-box');
    if (!errBox) {
      errBox = document.createElement('div');
      errBox.id = 'glu-err-box';
      errBox.style = 'position:fixed;bottom:0;left:0;right:0;background:#991b1b;color:#fff;padding:12px;font-size:12px;z-index:999999;max-height:50vh;overflow:auto;font-family:monospace;border-top:2px solid #f87171;';
      document.body ? document.body.appendChild(errBox) : document.documentElement.appendChild(errBox);
    }
    errBox.innerHTML += '<div><b>' + title + ':</b> ' + msg + '</div>';
  }

  window.addEventListener('error', function(e) {
    showFatalError('Error', e.message || String(e.error));
  });

  window.addEventListener('unhandledrejection', function(e) {
    showFatalError('Unhandled Promise Rejection', e.reason ? (e.reason.message || String(e.reason)) : 'Unknown rejection');
  });
})();
</script>
"""

    splash_ui = """
<div id="root">
  <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;background:#054f57;color:white;font-family:sans-serif;padding:20px;text-align:center;">
    <div style="width:64px;height:64px;background:#087f8c;border-radius:16px;display:flex;align-items:center;justify-content:center;margin-bottom:16px;box-shadow:0 10px 25px rgba(0,0,0,0.3);">
      <svg width="40" height="40" viewBox="0 0 64 64" fill="none">
        <path d="M32 12C32 12 18 29.5 18 39.5C18 47.5 24.3 53 32 53C39.7 53 46 47.5 46 39.5C46 29.5 32 12 32 12Z" fill="#38bdf8"/>
        <path d="M22 40H26L28.5 33L32 46L35.5 35L37.5 40H42" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>
    <h1 style="font-size:24px;font-weight:700;margin:0 0 8px 0;letter-spacing:0.5px;">GlucoWise</h1>
    <p style="font-size:14px;color:#99f6e4;margin:0 0 20px 0;">Intelligent Health Platform</p>
    <div style="width:32px;height:32px;border:3px solid rgba(255,255,255,0.2);border-top-color:#38bdf8;border-radius:50%;animation:glu-spin 1s linear infinite;"></div>
    <style>@keyframes glu-spin { to { transform: rotate(360deg); } }</style>
  </div>
</div>
"""

    # Inject polyfill into <head>
    html = html.replace('</head>', f'{polyfill}\n</head>')

    # Inject splash and inline script
    replacement = f'{splash_ui}\n<script>\n{js_content}\n</script>'
    html = html.replace('<div id="root"></div>', replacement)

    return html

if __name__ == '__main__':
    result = inline_web_bundle('dist')
    out_file = Path('dist/index.html')
    with open(out_file, 'w', encoding='utf-8') as f:
        f.write(result)
    print(f'Successfully inlined assets into {out_file} ({len(result):,} characters)')
