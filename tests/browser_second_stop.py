"""Exercise the complete two-store flow at the deployed project subpath."""
def check_second_stop(browser, base):
    errors = []
    for width in (320, 390, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 930})
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base)
        page.locator('a.whole-list').click()
        page.locator('#shop').wait_for()
        assert page.locator('link[rel="canonical"]').get_attribute('href') == 'https://coolcode.ca/basketmath/second-grocery-stop.html'
        assert [page.inner_text('#cost-'+key) for key in ['a','b','split']] == ['$27.45','$26.83','$25.22']
        assert '$1.61' in page.inner_text('#decision')
        assert '$2.86' in page.inner_text('#threshold')
        assert page.locator('#stops h3').count() == 2
        assert page.locator('#stops label').count() == 4
        page.locator('#stops input').first.check()
        assert page.locator('#stops input').first.is_checked()
        page.fill('#hourly', '18')
        assert '$1.39 less' in page.inner_text('#decision')
        assert page.locator('#stops h3').count() == 1
        page.select_option('#plan', 'split')
        assert page.inner_text('#list-total') == 'Total $28.22'
        page.fill('#hourly', '0')
        page.click('#add')
        assert page.locator('#list-body').is_hidden()
        new = page.locator('.item').last
        new.locator('[data-field=name]').fill('<img src=x> Oats')
        new.locator('[data-field=need]').fill('900')
        new.locator('[data-field=unit]').select_option('g')
        for field in new.locator('[data-field=size]').all():
            field.fill('400')
        for field in new.locator('[data-field=price]').all():
            field.fill('2')
        assert page.locator('#stops img').count() == 0
        assert '3 × 400 g' in page.inner_text('#stops')
        assert page.inner_text('#list-total') == 'Total $31.22'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined})")
        page.click('#copy')
        assert '<img src=x> Oats' in page.input_value('#manual')
        assert 'Total $31.22' in page.input_value('#manual')
        page.emulate_media(media='print')
        assert page.locator('.editor').is_hidden()
        assert page.locator('#stops').is_visible()
        page.emulate_media(media='screen')
        new.locator('.remove').click()
        assert page.inner_text('#list-total') == 'Total $25.22'
        page.on('dialog', lambda d: d.accept())
        page.click('#clear')
        assert page.locator('.item').count() == 1
        assert page.locator('#totals').is_hidden()
        page.click('#reset')
        assert page.locator('.item').count() == 4
        assert not page.evaluate("Object.values(localStorage).some(x=>x.includes('Oats'))")
        page.close()
    assert not errors, errors
