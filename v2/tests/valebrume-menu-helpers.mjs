// Open the real retractable menu before interacting with a destination.
export async function openWorldTab(page,tab,click=loc=>loc.click()){
 const toggle=page.locator('[data-vb-menu-toggle]')
 if(await toggle.getAttribute('aria-expanded')!=='true')await click(toggle)
 await click(page.locator('[data-vb-nav] [data-vb-tab="'+tab+'"]'))
}
