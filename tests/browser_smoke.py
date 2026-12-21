"""Check real purchase calculations, private save/import and mobile UI at a project path."""
from functools import partial
from browser_second_stop import check_second_stop
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import shutil
import tempfile
import threading
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

def main():
    screenshots = ROOT / 'browser-checks'
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / 'dist', Path(temporary) / 'basketmath')
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
                browser = p.chromium.launch(executable_path=executable) if executable else p.chromium.launch()
                page = browser.new_page(viewport={'width':1280,'height':1000})
                errors, requests = [], []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.on('request', lambda request: requests.append(request.url))
                page.goto(f'http://127.0.0.1:{server.server_port}/basketmath/')
                assert page.locator('[data-result="0"] .total').inner_text().startswith('$6.98')
                assert page.locator('[data-result="1"] .total').inner_text().startswith('$8.00')
                assert 'Lowest checkout' in page.locator('[data-result="0"]').inner_text()
                assert 'Lowest unit price' in page.locator('[data-result="1"]').inner_text()
                assert page.locator('#checkout-bars b').all_text_contents()==['$6.98','$8.00']
                assert page.evaluate('localStorage.length') == 0
                first=page.locator('[data-option="0"]')
                first.locator('[data-field="price"]').fill('')
                assert page.locator('[data-result="0"]').count()==0
                assert '1 of 2' in page.locator('#result-count').inner_text()
                assert page.locator('#checkout-bars b').all_text_contents()==['$8.00']
                first.locator('[data-field="price"]').fill('3.49')
                page.locator('#need-unit').select_option('L')
                assert page.locator('[data-result]').count()==0
                page.locator('#need-unit').select_option('kg')
                page.locator('#add').click()
                third=page.locator('[data-option="2"]')
                third.locator('[data-field="name"]').fill('<img src=x onerror=alert(1)>')
                third.locator('[data-field="price"]').fill('3.00')
                third.locator('[data-field="quantity"]').fill('1')
                third.locator('[data-field="deal"]').select_option('bogo')
                result=page.locator('[data-result="2"]')
                assert result.locator('.total').inner_text().startswith('$3.00')
                assert '1 paid + 1 free' in result.inner_text()
                assert page.locator('img').count()==0
                page.locator('#take-free').uncheck()
                assert 'more free pack' in result.inner_text()
                page.locator('#save').click()
                assert 'Saved on this device' in page.locator('#storage-status').inner_text()
                page.locator('#sample').click()
                assert page.locator('[data-option]').count()==2
                page.locator('#load').click()
                assert page.locator('[data-option]').count()==3
                assert page.locator('[data-option="2"] [data-field="name"]').input_value().startswith('<img')
                with page.expect_download() as download_info:
                    page.locator('#export').click()
                exported=json.loads(Path(download_info.value.path()).read_text())
                assert len(exported['options'])==3
                page.locator('#import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
                expect(page.locator('#storage-status')).to_contain_text('Import failed')
                assert page.locator('[data-option]').count()==3
                page.locator('#blank').click()
                page.locator('#import').set_input_files({'name':'comparison.json','mimeType':'application/json','buffer':json.dumps(exported).encode()})
                expect(page.locator('#storage-status')).to_contain_text('Imported 3 options.')
                expect(page.locator('[data-option]')).to_have_count(3)
                page.locator('#forget').click()
                assert page.evaluate('localStorage.length')==0
                page.locator('#sample').click()
                page.locator('#rh-family').fill('Actual oats')
                page.locator('#rh-date').fill('2026-01-01')
                page.locator('#rh-store').fill('Store')
                page.locator('#rh-quantity').fill('1000')
                page.locator('#rh-paid').fill('4.00')
                page.locator('#rh-confirmed').check()
                page.locator('#rh-form button[type="submit"]').click()
                assert '1 recorded purchases' in page.locator('#rh-count').inner_text()
                page.locator('#rh-date').fill('2026-02-01')
                page.locator('#rh-quantity').fill('800')
                page.locator('#rh-confirmed').check()
                page.locator('#rh-form button[type="submit"]').click()
                assert '+25%' in page.locator('#rh-changes').inner_text()
                page.locator('#rh-save').click()
                page.locator('#rh-clear').click()
                page.locator('#rh-load').click()
                assert '2 recorded purchases' in page.locator('#rh-count').inner_text()
                own='coolcode:basketmath:receipt-history:v1'
                old='coolcode:undefined:receipt-history:v1'
                saved=page.evaluate('key=>localStorage.getItem(key)',own)
                assert saved and page.evaluate('key=>localStorage.getItem(key)',old) is None
                page.evaluate('([key,value])=>localStorage.setItem(key,value)',[old,saved])
                page.locator('#rh-recover').evaluate('el=>el.click()')
                assert '2 recorded purchases' in page.locator('#rh-count').inner_text()
                page.locator('#rh-forget').click()
                assert page.evaluate('key=>localStorage.getItem(key)',own) is None
                assert page.evaluate('key=>localStorage.getItem(key)',old)==saved
                page.screenshot(path=str(screenshots/'desktop.png'),full_page=True)
                page.set_viewport_size({'width':390,'height':844})
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                assert page.locator('[data-result="0"] .total').inner_text().startswith('$6.98')
                page.screenshot(path=str(screenshots/'mobile.png'),full_page=True)
                page.locator('#need-unit').select_option('g')
                page.fill('#need-quantity','500')
                first.locator('[data-field="price"]').fill('4')
                second=page.locator('[data-option="1"]')
                second.locator('[data-field="deal"]').select_option('regular')
                second.locator('[data-field="price"]').fill('6')
                second.locator('[data-field="quantity"]').fill('500')
                second.locator('[data-field="inner"]').fill('2')
                page.fill('#use-limit','600')
                assert 'Lowest per unit used' in page.inner_text('[data-result="0"]')
                assert '750 g' in page.inner_text('[data-result="1"]')
                assert '$1.00 / 100 g used' in page.inner_text('[data-result="1"]')
                page.fill('#use-limit','750')
                assert page.get_by_text('Lowest per unit used',exact=True).count()==2
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.fill('#use-limit','400')
                assert page.locator('[data-result]').count()==0
                page.click('#sample')
                assert page.input_value('#use-limit')==''
                assert not errors, errors
                assert all(url.startswith(f'http://127.0.0.1:{server.server_port}/') or url.startswith('blob:') for url in requests), requests
                # Exercise the direct search landing page in a fresh browser context.
                case_page = browser.new_page(viewport={'width': 390, 'height': 844})
                case_page.route('https://**/*', lambda route: route.abort())
                recipe_url = f'http://127.0.0.1:{server.server_port}/basketmath/'
                case_page.goto(recipe_url + '#recipe=1200&unit=g')
                expect(case_page.locator('#sample-notice')).to_contain_text('From RecipeMath')
                expect(case_page.locator('#need-quantity')).to_have_value('1200')
                expect(case_page.locator('#need-unit')).to_have_value('g')
                expect(case_page.locator('[data-result="0"] .total')).to_contain_text('$11.70')
                expect(case_page.locator('[data-result="1"] .total')).to_contain_text('$6.00')
                assert case_page.url == recipe_url
                assert case_page.evaluate('localStorage.length') == 0
                case_page.reload()
                expect(case_page.locator('#need-quantity')).to_have_value('1')
                case_page.goto(f'http://127.0.0.1:{server.server_port}/basketmath/buy-two-get-one-free.html')
                case_page.wait_for_function("() => {const q=s=>document.querySelector(s);return q('#need-quantity').value==='1.2' && q('[data-result=\"1\"] .total').textContent.includes('6.00');}")
                assert case_page.locator('link[rel="canonical"]').get_attribute('href') == 'https://coolcode.ca/basketmath/buy-two-get-one-free.html'
                assert case_page.locator('h1').inner_text() in case_page.title()
                assert case_page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                # The fictional summary is available without JS. Interactive results follow actual doses.
                case_page.goto(f'http://127.0.0.1:{server.server_port}/basketmath/compare-egg-carton-prices.html')
                expect(case_page.locator('#need-unit')).to_have_value('each')
                expect(case_page.locator('[data-result="0"] .total')).to_contain_text('$4.80')
                expect(case_page.locator('[data-result="1"] .rate')).to_contain_text('$0.375')
                case_page.locator('#need-quantity').fill('36')
                expect(case_page.locator('[data-result="0"] .total')).to_contain_text('$14.40')
                expect(case_page.locator('[data-result="1"] .total')).to_contain_text('$13.50')
                case_page.get_by_role('button', name='Load example').click()
                expect(case_page.locator('#need-quantity')).to_have_value('12')
                for slug, heading, value in [
                    ('laundry-cost-per-load', 'Laundry Detergent Cost per Load', '$8.40'),
                    ('pet-food-cost-per-day', 'Pet Food Cost per Day', '$18.00'),
                ]:
                    url = f'http://127.0.0.1:{server.server_port}/basketmath/{slug}.html'
                    case_page.goto(url)
                    expect(case_page.get_by_role('heading', level=1)).to_have_text(heading)
                    expect(case_page.locator('output').first).to_contain_text(value)
                    assert case_page.locator('link[rel="canonical"]').get_attribute('href') == f'https://coolcode.ca/basketmath/{slug}.html'
                    assert case_page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    if slug == 'laundry-cost-per-load':
                        option = case_page.locator('fieldset').first
                        option.locator('[name=unit]').select_option('each')
                        option.locator('[name=size]').fill('24')
                        option.locator('[name=dose]').fill('2')
                        expect(option.locator('output')).to_contain_text('$25.20 at checkout')
                        expect(option.locator('[data-dose-unit]')).to_have_text('pieces per load')
                        option.locator('[name=dose]').fill('0')
                        expect(option.locator('output')).to_contain_text('greater than zero')
                        case_page.get_by_role('button', name='Reset example').click()
                        expect(option.locator('output')).to_contain_text('$8.40 at checkout')
                    static = browser.new_page(java_script_enabled=False, viewport={'width':320, 'height':720})
                    static.goto(url)
                    expect(static.get_by_role('heading',name='Worked example with invented prices')).to_be_visible()
                    assert static.locator('a[href="./"]').count() >= 1
                    assert static.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    static.close()
                shelf = browser.new_page(viewport={'width':320,'height':720})
                shelf.goto(f'http://127.0.0.1:{server.server_port}/basketmath/unit-price.html')
                expect(shelf.get_by_role('heading',name='Which package costs less per unit?')).to_be_visible()
                rows = shelf.locator('#packages fieldset')
                expect(shelf.locator('#packages input[name=price]').first).to_have_value('')
                shelf.click('#try-example')
                expect(shelf.locator('#verdict')).to_have_text('Package B has the lowest unit price.')
                assert shelf.locator('#shelf-bars b').all_text_contents()==['$0.70','$0.60']
                expect(shelf.locator('#try-example')).to_be_hidden()
                expect(rows.nth(1)).to_have_class('panel lowest')
                shelf.locator('nav a[aria-current]').first.click()
                expect(rows.nth(1).get_by_label('Price ($)')).to_have_value('4.50')
                for row, price, size in [(rows.nth(0),'3.50','500'),(rows.nth(1),'4.50','750')]:
                    row.get_by_label('Price ($)').fill(price)
                    row.get_by_label('Package size').fill(size)
                expect(shelf.locator('#verdict')).to_have_text('Package B has the lowest unit price.')
                shelf.locator('#basis').select_option('volume')
                for row, price, size, unit in [(rows.nth(0),'1.50','500','mL'),(rows.nth(1),'6','2','L')]:
                    row.get_by_label('Price ($)').fill(price)
                    row.get_by_label('Package size').fill(size)
                    row.get_by_label('Size unit').select_option(unit)
                expect(shelf.locator('#verdict')).to_contain_text('tie for the lowest')
                assert shelf.locator('#packages .lowest').count()==2
                expect(rows.nth(0).locator('output')).to_have_text('$3.00 per litre')
                rows.nth(2).get_by_label('Price ($)').fill('2.00')
                expect(shelf.locator('#verdict')).to_contain_text('unfinished')
                assert shelf.locator('#packages .lowest').count()==0
                rows.nth(2).get_by_label('Package size').fill('1')
                rows.nth(2).get_by_label('Size unit').select_option('L')
                expect(shelf.locator('#verdict')).to_contain_text('Package C has the lowest')
                shelf.locator('#basis').select_option('sheets')
                rows.nth(0).get_by_label('Price ($)').fill('3')
                rows.nth(0).get_by_label('Package size').fill('480')
                expect(rows.nth(0).locator('output')).to_have_text('$0.00625 per sheet')
                shelf.locator('#basis').select_option('mass')
                expect(shelf.locator('#verdict')).to_have_text('Package B has the lowest unit price.')
                assert shelf.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert shelf.evaluate('localStorage.length') == 0
                for width in [390, 1280]:
                    tab = browser.new_page(viewport={'width':width,'height':840})
                    tab.goto(f'http://127.0.0.1:{server.server_port}/basketmath/unit-price.html')
                    tab.evaluate('''sessionStorage.setItem("coolcode:basketmath:priceatlas:v1", JSON.stringify({
                      version:1,created:Date.now(),product:"Block cheese",area:"British Columbia",month:"2026-10",
                      base:{price:"7.41",quantity:"500",unit:"g"},offer:{price:"6.49",quantity:"400",unit:"g"}
                    }))''')
                    tab.goto(f'http://127.0.0.1:{server.server_port}/basketmath/#priceatlas')
                    expect(tab.locator('#sample-notice')).to_contain_text('British Columbia average · 2026-10')
                    expect(tab.locator('[data-result="1"] .total')).to_contain_text('$12.98')
                    assert tab.evaluate('sessionStorage.length + localStorage.length') == 0
                    assert tab.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    tab.reload()
                    expect(tab.locator('#sample-notice')).to_contain_text('invented')
                    tab.close()
                check_second_stop(browser, f'http://127.0.0.1:{server.server_port}/basketmath/')
                browser.close()
            print('Browser checks passed: exact totals, promotions, stale-result removal, safe labels, private save/import/export, extra options and mobile layout')
        finally: server.shutdown()

if __name__ == '__main__': main()
