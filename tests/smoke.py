#!/usr/bin/env python3
"""Smoke-тести інтерфейсу на зібраному сайті (dist/).

Запуск: npm run build && python3 tests/smoke.py
Потрібні: pip install playwright, Chrome (/usr/bin/google-chrome або PLAYWRIGHT_CHROME).
Supabase у тестах може бути недоступний: перевіряємо, що сторінки працюють і без бекенду.
"""
import html as html_mod
import asyncio, json, os, re, subprocess, sys, time, glob
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(__file__), '..', 'dist')
PORT = 4471
B = f'http://localhost:{PORT}'
CHROME = os.environ.get('PLAYWRIGHT_CHROME', '/usr/bin/google-chrome')
PAGES = ['/', '/about/', '/projects/', '/news/', '/news/druha-zustrich-klubu/', '/events/', '/events/tretia-zustrich/',
         '/gallery/', '/gallery/persha-zustrich/', '/members/', '/members/lars-vestbjerg/', '/support/', '/join/',
         '/contacts/', '/reviews/', '/feedback/', '/brand/', '/lions/', '/privacy/', '/login/', '/account/', '/admin/', '/news/post/?slug=x']
results = []

def check(name, ok, detail=''):
    results.append((name, ok, detail))
    print(('PASS ' if ok else 'FAIL ') + name + (f' : {detail}' if detail and not ok else ''))

def links_ok():
    bad = []
    for f in glob.glob(ROOT + '/**/*.html', recursive=True):
        for href in re.findall(r'(?:href|src)="([^"#?]+)', open(f, encoding='utf-8').read()):
            if href.startswith(('http', 'mailto:', 'tel:', 'data:', 'webcal:')): continue
            t = os.path.join(ROOT, href.lstrip('/'))
            if not (os.path.isfile(t) or os.path.isfile(os.path.join(t, 'index.html'))): bad.append((f.replace(ROOT, ''), href))
    check('внутрішні посилання цілі', not bad, str(bad[:5]))

async def main():
    links_ok()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for lang in ['', '/uk', '/da']:
            for vw, vh, kind in [(1280, 900, 'desktop'), (375, 812, 'mobile')]:
                ctx = await b.new_context(viewport={'width': vw, 'height': vh}, is_mobile=kind == 'mobile', has_touch=kind == 'mobile')
                pg = await ctx.new_page()
                errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                # порушення Content-Security-Policy браузер пише в консоль, а не як pageerror
                pg.on('console', lambda m: errs.append(m.text) if 'Content Security Policy' in m.text or 'Content-Security-Policy' in m.text else None)
                for path in PAGES:
                    if lang == '/da' and path == '/admin/': continue  # адмінка лише EN і UK
                    url = B + lang + path
                    r = await pg.goto(url)
                    await pg.wait_for_timeout(250)
                    ok = r is not None and r.status == 200
                    sw = await pg.evaluate('document.documentElement.scrollWidth')
                    hl = await pg.get_attribute('html', 'lang')
                    check(f'{kind} {lang or "/en"}{path}', ok and sw <= vw and hl == (lang[1:] if lang else 'en'), f'status={r and r.status} scrollWidth={sw} lang={hl}')
                check(f'{kind} {lang or "/en"} без JS-помилок', not errs, '; '.join(errs[:3]))
                await ctx.close()
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        # перемикач мови зберігає сторінку
        await pg.goto(B + '/members/oleksiy-druhov/'); await pg.click('header [data-lang-switch]'); await pg.wait_for_timeout(700)
        check('перемикач мови EN → UK', pg.url.endswith('/uk/members/oleksiy-druhov/') and await pg.get_attribute('html', 'lang') == 'uk', pg.url)
        await pg.click('header [data-lang-switch="da"]'); await pg.wait_for_timeout(700)
        check('перемикач мови UK → DA', pg.url.endswith('/da/members/oleksiy-druhov/') and await pg.get_attribute('html', 'lang') == 'da', pg.url)
        da_links = await pg.eval_on_selector_all('header [data-lang-switch]', 'els => els.map((a) => a.getAttribute("data-lang-switch") + " " + new URL(a.href).pathname)')
        check('перемикач на данській: EN і UA на ту саму сторінку', '/members/oleksiy-druhov/' in ' '.join(da_links) and any(x.startswith('uk /uk/members/oleksiy-druhov/') for x in da_links), str(da_links))
        # данська версія: інтерфейс і дані перекладені
        await pg.goto(B + '/da/'); 
        da_txt = await pg.inner_text('body')
        check('данська: головна сторінка данською', 'Til tjeneste for løvens by' in da_txt and 'Arrangementer' in da_txt and 'Serving the city of the lion' not in da_txt, da_txt[:200])
        # події: перемикання вигляду і підписка
        await pg.goto(B + '/events/'); await pg.click('[data-view=cal]'); await pg.wait_for_timeout(200)
        check('події: календар відкривається', await pg.is_visible('[data-pane=cal]') and await pg.is_hidden('[data-pane=list]'))
        days = await pg.eval_on_selector_all('[data-pane=cal] ul.sm\\:hidden', "uls => uls.map(u => [...u.querySelectorAll('[data-day]')].map(a => +a.dataset.day))")
        check('події: список місяця на телефоні за датою (дні народження і події разом)', len(days) > 0 and all(d == sorted(d) for d in days), str(days))
        await pg.click('[data-view=list]'); await pg.click('[data-sub] summary'); await pg.wait_for_timeout(150)
        hrefs = await pg.eval_on_selector_all('[data-sub] a', 'els => els.map(e => e.href)')
        check('події: меню підписки', len(hrefs) == 3 and hrefs[1].startswith('webcal://') and 'calendar.google.com' in hrefs[0], str(hrefs))
        # галерея: lightbox
        await pg.goto(B + '/gallery/druha-zustrich/'); await pg.click('[data-index="0"]'); await pg.wait_for_timeout(300)
        check('галерея: lightbox відкривається', await pg.get_attribute('[data-lightbox]', 'data-open') == 'true')
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(150)
        check('галерея: наступне фото', '2' in (await pg.inner_text('[data-lb-caption]')))
        inside = []
        for key in ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']:
            await pg.keyboard.press(key)
            inside.append(await pg.evaluate("!!document.activeElement.closest('[data-lightbox]')"))
        check('галерея: Tab і Shift+Tab не виходять з переглядача', all(inside), str(inside))
        await pg.keyboard.press('Escape')
        # новина з кількома фото: обкладинка і фото під текстом відкриваються в тому самому переглядачі
        await pg.goto(B + '/news/podarunky-sviatoho-mykolaia/'); await pg.click('[data-post-photos] [data-index="1"]'); await pg.wait_for_timeout(300)
        check('новина: переглядач фото відкривається', await pg.get_attribute('[data-lightbox]', 'data-open') == 'true')
        cap = await pg.inner_text('[data-lb-caption]')
        check('новина: фото 2 з 4', '2' in cap and '4' in cap, cap)
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(150)
        check('новина: гортання до обкладинки', (await pg.inner_text('[data-lb-caption]')).startswith('Photo 1'))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
        check('новина: переглядач закривається', await pg.get_attribute('[data-lightbox]', 'data-open') == 'false')
        # підтримка: копіювання номера картки
        await pg.goto(B + '/support/')
        check('підтримка: номер банки', '4874 1000 3541 7933' in await pg.inner_text('[data-card]'))
        # «Обрати файли»: input прихований (sr-only), тож обводку фокусу з клавіатури показує сама кнопка
        await pg.goto(B + '/feedback/'); await pg.wait_for_timeout(300)
        off = await pg.evaluate("(() => { const i = document.querySelector('label.btn > input[type=file]'); i.disabled = false; for (let e = i; e; e = e.parentElement) e.hidden = false; return getComputedStyle(i.parentElement).outlineStyle })()")
        await pg.keyboard.press('Tab')
        await pg.focus('label.btn > input[type=file]')
        on = await pg.evaluate("getComputedStyle(document.querySelector('label.btn:has(> input[type=file])')).outlineStyle")
        check('побажання: видимий фокус на «Обрати файли»', off == 'none' and on == 'solid', f'{off} -> {on}')
        # форма побажань відкривається порожньою, навіть зі старим посиланням ?page=
        await pg.goto(B + '/feedback/?page=%2Fabout%2F'); await pg.wait_for_timeout(500)
        vals = [await pg.input_value(f'[data-feedback-form] [name={n}]') for n in ('page', 'message', 'name', 'email')]
        check('побажання: поля порожні', vals == ['', '', '', ''], str(vals))
        # вхід: форма є, без пароля
        await pg.goto(B + '/login/'); await pg.wait_for_timeout(500)
        check('вхід: форма email', await pg.is_visible('[data-login] input[type=email]') and await pg.locator('input[type=password]').count() == 0)
        # повернення після входу: лише адреси цього сайту (захист від open redirect)
        stored = {}
        for nxt in ['/uk/feedback/', '/%5Cevil.com', '//evil.com', '/%09/evil.com', 'https://evil.com']:
            await pg.evaluate("localStorage.removeItem('llp.next')")
            await pg.goto(B + '/login/?next=' + nxt); await pg.wait_for_timeout(200)
            stored[nxt] = await pg.evaluate("(JSON.parse(localStorage.getItem('llp.next') || 'null') || {}).to || null")
        check('вхід: next лише на сторінки сайту', stored['/uk/feedback/'] == '/uk/feedback/' and all(v is None for k, v in stored.items() if k != '/uk/feedback/'), str(stored))
        # (кабінет теж перевіряє next тією самою функцією safeNext: tests/unit.test.mjs)
        # службові сторінки в чужому iframe не показуються (clickjacking): батьківську сторінку без CSP підставляємо через route
        await pg.route(f'{B}/__framer', lambda r: r.fulfill(content_type='text/html', body=f'<iframe id="f" src="{B}/admin/" width="800" height="600"></iframe>'))
        await pg.goto(f'{B}/__framer'); await pg.wait_for_timeout(1500)
        fr = next((x for x in pg.frames if x.url.endswith('/admin/')), None)
        check('адмінка в iframe прихована', fr is not None and await fr.evaluate('getComputedStyle(document.documentElement).display') == 'none', str([x.url for x in pg.frames]))
        # те саме після переходу ClientRouter усередині iframe (без перезавантаження): /about/ → /login/
        await pg.route(f'{B}/__framer2', lambda r: r.fulfill(content_type='text/html', body=f'<iframe src="{B}/about/" width="800" height="600"></iframe>'))
        await pg.goto(f'{B}/__framer2'); await pg.wait_for_timeout(1200)
        fr = next((x for x in pg.frames if x.url.endswith('/about/')), None)
        shown = fr is not None and await fr.evaluate('getComputedStyle(document.documentElement).display') != 'none'
        if fr: await fr.evaluate("document.querySelector('header [data-auth-chip]').click()"); await pg.wait_for_timeout(1200)
        fr = next((x for x in pg.frames if x.url.endswith('/login/')), None)
        check('вхід в iframe прихований і після переходу ClientRouter', shown and fr is not None and await fr.evaluate('getComputedStyle(document.documentElement).display') == 'none', str([x.url for x in pg.frames]))
        # адмінка без входу: доступ закрито
        await pg.goto(B + '/admin/'); await pg.wait_for_timeout(1500)
        check('адмінка без входу закрита', await pg.is_hidden('[data-app]'))
        # шапка: напівпрозоре тло лише разом із розмиттям, інакше текст сторінки (вкладки адмінки, заголовки) проступає крізь меню під час прокручування.
        # Мінімізатор CSS з пари backdrop-filter / -webkit-backdrop-filter в одному правилі лишає одну властивість, тож перевіряємо і зібраний CSS
        # (префіксна потрібна Safari до 18, у Chrome її не видно).
        hdr = await pg.evaluate("(() => { const cs = getComputedStyle(document.querySelector('.site-header')); return { blur: cs.backdropFilter || 'none', bg: cs.backgroundColor }; })()")
        solid = '/' not in hdr['bg'] and not hdr['bg'].startswith('rgba')
        check('шапка: напівпрозоре тло лише з розмиттям', 'blur(' in hdr['blur'] or solid, str(hdr))
        css = ''.join(open(f, encoding='utf-8').read() for f in glob.glob(ROOT + '/_astro/*.css'))
        check('шапка: розмиття в зібраному CSS для всіх браузерів', bool(re.search(r'\.site-header\{[^}]*(?<!-webkit-)backdrop-filter:', css))
              and bool(re.search(r'\.site-header\{[^}]*-webkit-backdrop-filter:', css)))
        # hero на головній: прокручувана анімація. Без vite.build.cssTarget (astro.config.mjs) мінімізатор зливав animation-timeline
        # у скорочений запис animation, який браузери відкидають, і слово та силует лишалися нерухомими.
        # Ближній шар силуету під час прокручування піднімається: смуга .hero-skyline-base має закривати тло hero під ним,
        # інакше між білим силуетом і наступним розділом видно темну смугу.
        check('hero: animation-timeline у зібраному CSS окремою властивістю', bool(re.search(r'\.hero-word\{[^}]*animation-timeline:scroll\(', css)))
        await pg.goto(B + '/'); await pg.wait_for_timeout(1200)
        await pg.evaluate('window.scrollTo(0, 400)'); await pg.wait_for_timeout(400)
        hero = await pg.evaluate("""(() => {
            const word = document.querySelector('.hero-word'), box = document.querySelector('.hero').getBoundingClientRect();
            const el = document.elementFromPoint(innerWidth / 2, box.bottom - 8);
            return { stretch: getComputedStyle(word).fontStretch, covered: !!(el && el.closest('.hero-skyline-base, .hero-skyline-near')), under: el ? el.tagName + '.' + (el.getAttribute('class') || '') : '' };
        })()""")
        check('hero: слово змінюється під час прокручування', hero['stretch'] != '100%', str(hero))
        check('hero: під ближнім силуетом немає темної смуги', hero['covered'], str(hero))
        # регулярні зустрічі з коду мають бути в розкладі і тоді, коли події беруться з бази
        if time.strftime('%Y-%m-%d') < '2027-06-17':
            reg = glob.glob(ROOT + '/events/zustrich-20*') and glob.glob(ROOT + '/uk/events/zustrich-20*')
            check('події: регулярні зустрічі в розкладі', bool(reg) and 'zustrich-20' in open(os.path.join(ROOT, 'events', 'index.html'), encoding='utf-8').read())
        # помічник сайту: база знань без службових сторінок; віджет (якщо увімкнено) працює і безпечно показує відповідь
        kn_path = os.path.join(ROOT, 'chat-knowledge.json')
        kn = json.load(open(kn_path, encoding='utf-8')) if os.path.isfile(kn_path) else {'pages': []}
        kn_urls = [x['url'] for x in kn['pages']]
        check('помічник: база знань зібрана', len(kn_urls) > 10 and {x['lang'] for x in kn['pages']} == {'en', 'uk', 'da'}, str(len(kn_urls)))
        check('помічник: без службових сторінок і закритих подій', not [u for u in kn_urls if re.search(r'/(admin|account|login)/', u)]
              and not any('data-visibility="members"' in x['text'] for x in kn['pages']))
        noindex = [u for u in kn_urls if 'name="robots" content="noindex"' in open(os.path.join(ROOT, *[x for x in re.sub(r'^https?://[^/]+/', '', u).split('/') if x], 'index.html'), encoding='utf-8').read()]
        check('помічник: без сторінок, закритих від пошуковиків (noindex)', not noindex, str(noindex))
        if 'data-chat' in open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read():
            check('помічник: немає на службових сторінках', 'data-chat' not in open(os.path.join(ROOT, 'admin', 'index.html'), encoding='utf-8').read())
            async def fake_chat(r):
                await r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'content-type': 'application/json'},
                                body=json.dumps({'answer': 'Деталі: [Події](/uk/events/) і [x](javascript:alert(1)) <img src=x onerror=alert(1)>\n- пункт'}))
            await pg.route('**/functions/v1/*', fake_chat)
            await pg.goto(B + '/uk/about/'); await pg.click('[data-chat-open]'); await pg.wait_for_timeout(150)
            check('помічник: вікно відкривається з фокусом у полі', await pg.is_visible('[data-chat-panel]') and await pg.evaluate('document.activeElement && document.activeElement.id') == 'chat-input')
            check('помічник: на комп’ютері вікно не модальне, сторінка активна', await pg.get_attribute('[data-chat-panel]', 'aria-modal') == 'false'
                  and await pg.evaluate("document.querySelectorAll('[inert]').length") == 0 and await pg.is_hidden('[data-chat-backdrop]'))
            await pg.click('[data-q]'); await pg.wait_for_timeout(500)
            links = await pg.eval_on_selector_all('[data-chat-log] a', 'els => els.map(a => a.getAttribute("href"))')
            check('помічник: відповідь без HTML, лише безпечні посилання', links == [B + '/uk/events/'] and await pg.locator('[data-chat-log] img').count() == 0
                  and await pg.locator('[data-chat-log] li').count() == 1, str(links))
            await pg.goto(B + '/uk/events/'); await pg.wait_for_timeout(400)
            check('помічник: розмова зберігається між сторінками', await pg.is_visible('[data-chat-panel]') and await pg.locator('.chat-user').count() == 1)
            # невдале запитання повертається в поле, а після повторної відправки в журналі лише один раз
            async def fail_chat(r):
                await r.fulfill(status=503, headers={'access-control-allow-origin': '*', 'content-type': 'application/json'}, body='{"error":"unavailable"}')
            await pg.unroute('**/functions/v1/*'); await pg.route('**/functions/v1/*', fail_chat)
            await pg.fill('[data-chat-input]', 'Повтор'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
            failed = await pg.input_value('[data-chat-input]') == 'Повтор' and await pg.locator('.chat-err').count() == 1
            await pg.unroute('**/functions/v1/*'); await pg.route('**/functions/v1/*', fake_chat)
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
            check('помічник: повтор після помилки без дубля запитання', failed and await pg.locator('.chat-user').count() == 2
                  and await pg.locator('.chat-err').count() == 0 and await pg.locator('.chat-user', has_text='Повтор').count() == 1)
            await pg.focus('[data-chat-input]'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
            check('помічник: Esc закриває вікно', await pg.is_hidden('[data-chat-panel]'))
            await pg.evaluate("sessionStorage.removeItem('llp.chat')")
            await pg.unroute('**/functions/v1/*')
            # телефон: вікно модальне (фокус усередині, сторінка неактивна й не прокручується), закривається дотиком до затемнення
            mctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
            mp = await mctx.new_page()
            await mp.route('**/functions/v1/*', fake_chat)
            await mp.goto(B + '/uk/about/'); await mp.click('[data-chat-open]'); await mp.wait_for_timeout(150)
            state_js = "({modal: document.querySelector('[data-chat-panel]').getAttribute('aria-modal'), locked: document.documentElement.classList.contains('chat-locked'), mainInert: !!document.querySelector('main')?.closest('[inert]'), inerts: document.querySelectorAll('[inert]').length})"
            st = await mp.evaluate(state_js)
            check('помічник на телефоні: модальне вікно, сторінка неактивна і не прокручується', st['modal'] == 'true' and st['locked'] and st['mainInert'] and await mp.is_visible('[data-chat-backdrop]'), str(st))
            inside = []
            for _ in range(12):
                await mp.keyboard.press('Tab'); inside.append(await mp.evaluate("document.querySelector('[data-chat-panel]').contains(document.activeElement)"))
            await mp.focus('[data-chat-close]'); await mp.keyboard.press('Shift+Tab')
            inside.append(await mp.evaluate("document.querySelector('[data-chat-panel]').contains(document.activeElement)"))
            check('помічник на телефоні: Tab і Shift+Tab не виходять за вікно', all(inside), str(inside))
            await mp.mouse.click(195, 40); await mp.wait_for_timeout(150)
            st = await mp.evaluate(state_js)
            check('помічник на телефоні: дотик до затемнення закриває вікно, фокус на кнопці', await mp.is_hidden('[data-chat-panel]') and not st['locked'] and st['inerts'] == 0
                  and await mp.evaluate("document.activeElement && document.activeElement.hasAttribute('data-chat-open')"), str(st))
            await mp.click('[data-chat-open]'); await mp.click('[data-q]'); await mp.wait_for_timeout(500)
            await mp.click('[data-chat-log] a'); await mp.wait_for_timeout(800)
            st = await mp.evaluate(state_js)
            check('помічник на телефоні: після переходу за посиланням вікно закрите, сторінка активна, розмова збережена',
                  '/uk/events/' in mp.url and await mp.is_hidden('[data-chat-panel]') and not st['locked'] and st['inerts'] == 0
                  and await mp.evaluate("JSON.parse(sessionStorage.getItem('llp.chat')).messages.length") == 2, f'{mp.url} {st}')
            # зовнішнє посилання відкривається в новій вкладці: на цій сторінці вікно лишається відкритим і модальним
            async def ext_chat(r):
                await r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'content-type': 'application/json'},
                                body=json.dumps({'answer': 'Див. [Lions International](https://www.lionsclubs.org/)'}))
            await mp.unroute('**/functions/v1/*'); await mp.route('**/functions/v1/*', ext_chat)
            await mp.click('[data-chat-open]'); await mp.fill('[data-chat-input]', 'Lions'); await mp.keyboard.press('Enter'); await mp.wait_for_timeout(500)
            await mp.evaluate("document.addEventListener('click', (e) => e.preventDefault(), { once: true })")
            await mp.click('[data-chat-log] a[target="_blank"]'); await mp.wait_for_timeout(150)
            st = await mp.evaluate(state_js)
            check('помічник на телефоні: зовнішнє посилання не знімає модальний режим з відкритого вікна',
                  await mp.is_visible('[data-chat-panel]') and st['modal'] == 'true' and st['locked'] and st['mainInert'], str(st))
            await mctx.close()
        # SEO: hreflang і canonical
        html = open(os.path.join(ROOT, 'uk', 'about', 'index.html'), encoding='utf-8').read()
        check('hreflang en/uk/da/x-default', all(f'hreflang="{x}"' in html for x in ['en', 'uk', 'da', 'x-default']))
        # адреси сторінок зі скісною рискою (без неї GitHub Pages дає 301), опис до 160 символів, без повторів заголовків
        seo_pages = [f for f in glob.glob(ROOT + '/**/index.html', recursive=True) if 'noindex' not in open(f, encoding='utf-8').read()]
        bad_urls, long_desc, titles = [], [], {}
        for f in seo_pages:
            h = open(f, encoding='utf-8').read()
            bad_urls += [u for u in re.findall(r'<link rel="(?:canonical|alternate)"[^>]* href="([^"]+)"', h) if not u.endswith('/')]
            d = re.search(r'<meta name="description" content="([^"]*)"', h)
            if not d or len(html_mod.unescape(d.group(1))) > 160: long_desc.append(os.path.relpath(f, ROOT))
            t = re.search(r'<title>(.*?)</title>', h).group(1)
            rel = os.path.relpath(f, ROOT)
            titles.setdefault((rel.split(os.sep)[0] if rel.split(os.sep)[0] in ('uk', 'da') else 'en', t), []).append(rel)
        sitemap = open(os.path.join(ROOT, 'sitemap.xml'), encoding='utf-8').read()
        bad_urls += [u for u in re.findall(r'(?:<loc>|href=")(https?://[^<"]+)', sitemap) if not u.endswith('/')]
        check('SEO: canonical, hreflang і sitemap зі скісною рискою', not bad_urls, str(bad_urls[:3]))
        check('SEO: опис сторінки є і не довший за 160 символів', not long_desc, str(long_desc[:3]))
        no_slash = sorted({(os.path.relpath(f, ROOT), h) for f in glob.glob(ROOT + '/**/*.html', recursive=True) for h in re.findall(r'<a\b[^>]* href="(/[^"?#]*)', open(f, encoding='utf-8').read()) if not h.endswith('/') and not re.search(r'\.[a-z0-9]+$', h)})
        check('SEO: внутрішні посилання зі скісною рискою (без зайвих 301)', not no_slash, str(no_slash[:3]))
        robots = open(os.path.join(ROOT, 'robots.txt'), encoding='utf-8').read().splitlines()
        check('SEO: robots.txt закриває лише /news/post, а не новини на «post»', all(f'Disallow: {l}/news/post/$' in robots and f'Disallow: {l}/news/post' not in robots for l in ('', '/uk', '/da')))
        gen = [f for f in glob.glob(ROOT + '/**/events/*/index.html', recursive=True) if 'content="noindex, follow"' in open(f, encoding='utf-8').read()]
        gen_urls = ['/' + os.path.relpath(os.path.dirname(f), ROOT).replace(os.sep, '/') + '/' for f in gen]
        check('SEO: шаблонні зустрічі noindex і не в sitemap, але в розкладі', all('/events/zustrich-20' in u for u in gen_urls) and not [u for u in gen_urls if f'{u}</loc>' in sitemap]
              and all(u in open(os.path.join(ROOT, *u.split('/')[1:-2], 'index.html'), encoding='utf-8').read() for u in gen_urls), str(gen_urls[:3]))
        site_ld = lambda *p: [x for x in map(json.loads, re.findall(r'<script type="application/ld\+json">(.*?)</script>', open(os.path.join(ROOT, *p, 'index.html'), encoding='utf-8').read(), re.S)) if x.get('@type') == 'WebSite']
        homes = [site_ld(*p) for p in ([], ['uk'], ['da'])]
        check('SEO: назва сайту (WebSite) на головних, а не на внутрішніх сторінках', all(len(h) == 1 and h == homes[0] and 'Lions Club' in h[0]['name'] and h[0]['url'].endswith('.com/') for h in homes) and not site_ld('about'), str(homes))
        mods = re.findall(r'<lastmod>([^<]*)</lastmod>', sitemap)
        check('SEO: lastmod у sitemap коректні', all(re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ', m) for m in mods), str(mods[:3]))
        dup_titles = {t: v for t, v in titles.items() if len(v) > 1}
        check('SEO: заголовки сторінок не повторюються в межах мови', not dup_titles, str(list(dup_titles.items())[:2]))
        # безпека збірки: CSP на кожній сторінці без 'unsafe-inline' для скриптів; JSON-LD без "<"
        all_html = glob.glob(ROOT + '/**/*.html', recursive=True)
        no_csp = [os.path.relpath(f, ROOT) for f in all_html if not re.search(r'http-equiv="Content-Security-Policy" content="[^"]*script-src (?![^";]*unsafe-inline)', open(f, encoding='utf-8').read())]
        check('CSP на всіх сторінках', not no_csp, str(no_csp[:3]))
        bad_ld = []
        for f in all_html:
            for body in re.findall(r'<script type="application/ld\+json">(.*?)</script>', open(f, encoding='utf-8').read(), flags=re.S):
                try: json.loads(body)
                except ValueError: bad_ld.append(os.path.relpath(f, ROOT))
                if '<' in body: bad_ld.append(os.path.relpath(f, ROOT))
        check('JSON-LD коректний і екранований', not bad_ld, str(bad_ld[:3]))
        # події лише для членів клубу не потрапляють у статичний HTML
        members_only = [os.path.relpath(f, ROOT) for f in glob.glob(ROOT + '/**/events/**/*.html', recursive=True) if 'data-visibility="members"' in open(f, encoding='utf-8').read()]
        check('закриті події не в статичному HTML', not members_only, str(members_only[:3]))
        # без довгих тире у видимому тексті
        dashes = [f for f in glob.glob(ROOT + '/**/*.html', recursive=True) if re.search('[\\u2014\\u2013]', re.sub(r'<script.*?</script>', '', open(f, encoding='utf-8').read(), flags=re.S))]
        check('без довгих тире', not dashes, str(dashes[:3]))
        # типові граматичні огріхи у видимому тексті: подвійна крапка, пробіл перед розділовим знаком,
        # подвійні пробіли, «Lions Club» з великої C у загальному значенні, неузгоджене «4 членів»
        typos = []
        for f in glob.glob(ROOT + '/**/*.html', recursive=True):
            txt = re.sub(r'<(script|style).*?</\1>', '', open(f, encoding='utf-8').read(), flags=re.S)
            txt = re.sub(r'<[^>]+>', '', txt)
            for pat in [r'[^.\s]\.\.(?!\.)', r'\w \s*[,.;:!?](?=\s)', r'\b[234] членів\b', r'\b1 photos\b', r'photo\(s\)']:
                m = re.search(pat, txt)
                if m: typos.append((os.path.relpath(f, ROOT), m.group(0)))
        check('без типових граматичних огріхів', not typos, str(typos[:3]))
        await b.close()
    failed = [r for r in results if not r[1]]
    print(f'\n{len(results) - len(failed)}/{len(results)} passed')
    sys.exit(1 if failed else 0)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    asyncio.run(main())
finally:
    srv.terminate()
