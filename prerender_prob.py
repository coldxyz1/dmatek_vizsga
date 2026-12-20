# Injects the seeded first practice problem (same markup renderProblem produces) into index.html's #homeProb.
import asyncio, re, sys
from playwright.async_api import async_playwright
SITE, URL = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(URL + '#/kartyak'); await pg.wait_for_timeout(800)
        html = await pg.evaluate("""(()=>{const d=document.createElement('div');document.body.appendChild(d);
            EXT.renderProblem(d, Gen.make('komb-lotto', 2026), {next:()=>{}, onResult:()=>{}}); return d.innerHTML})()""")
        await b.close()
    html = html.replace('<article class="prob"', '<article class="prob" data-pre=""', 1)
    idx = open(SITE + '/index.html', encoding='utf8').read()
    new, n = re.subn(r'(<div id="homeProb" class="pr-body">)[\s\S]*?(</div>\s*</section>\s*<section class="sheet nx")', lambda m: m.group(1) + html + m.group(2), idx, count=1)
    assert n == 1, 'homeProb not found'
    open(SITE + '/index.html', 'w', encoding='utf8').write(new); print('injected', len(html))
asyncio.run(main())
