from __future__ import annotations

from pathlib import Path
import json
import unittest

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'


class SecuritySmokeTests(unittest.TestCase):
    def test_built_html_has_accessible_root_and_no_inline_secrets(self):
        html = (DIST / 'index.html').read_text(encoding='utf-8')
        self.assertIn('<html lang="en">', html)
        self.assertIn('name="description"', html)
        self.assertIn('id="root"', html)
        self.assertNotIn('GEMINI_API_KEY=', html)

    def test_bundled_app_contains_safety_copy_and_source_links(self):
        bundles = list((DIST / 'assets').glob('*.js'))
        self.assertTrue(bundles)
        text = '\n'.join(path.read_text(encoding='utf-8') for path in bundles)
        for marker in ['decision-support demo', 'NO ROUTE VALIDATION', 'OpenStreetMap']:
            self.assertIn(marker.lower(), text.lower())
        self.assertIn('np.usembassy.gov/natural-disaster-alert', text)
        self.assertIn('reuters.com/business/environment/nepal-urges-villagers', text)

    def test_build_generates_only_same_origin_app_assets(self):
        html = (DIST / 'index.html').read_text(encoding='utf-8')
        self.assertIn('/assets/', html)
        self.assertNotIn('localhost', html)
        self.assertNotIn('VITE_GEMINI_API_KEY', html)

    def test_security_headers_and_static_app_host_configuration(self):
        config = (ROOT / 'firebase.json').read_text(encoding='utf-8')
        parsed = json.loads(config)
        headers = parsed['hosting']['headers'][0]['headers']
        keys = {item['key'].lower(): item['value'] for item in headers}
        self.assertIn('content-security-policy', keys)
        self.assertIn("object-src 'none'", keys['content-security-policy'])
        self.assertEqual(keys['x-content-type-options'], 'nosniff')
        self.assertEqual(keys['x-frame-options'], 'DENY')

    def test_no_accidental_secret_material_in_tracked_source(self):
        forbidden = ['AIzaSy', 'sk-ant-', '-----BEGIN PRIVATE KEY-----']
        for folder in (ROOT / 'src', ROOT / 'public'):
            for path in folder.rglob('*'):
                if path.is_file() and path.suffix.lower() in {'.js', '.jsx', '.css', '.html', '.json', '.svg'}:
                    text = path.read_text(encoding='utf-8')
                    for marker in forbidden:
                        self.assertNotIn(marker, text, f'suspicious credential marker in {path.relative_to(ROOT)}')

    def test_site_manifest_has_no_extra_html_documents(self):
        pages = list(DIST.rglob('*.html'))
        self.assertEqual([p.relative_to(DIST).as_posix() for p in pages], ['index.html'])
