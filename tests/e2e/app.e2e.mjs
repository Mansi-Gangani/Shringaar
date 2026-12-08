import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { PORT, start } from '../harness/emulator.mjs'

const SHOTS = new URL('./screenshots/', import.meta.url).pathname
await mkdir(SHOTS, { recursive: true })
const api = await start()
const web = await preview({ build: { outDir: 'dist-e2e' }, preview: { port: 4179, strictPort: true, host: '127.0.0.1' }, logLevel: 'warn' })
const APP = 'http://127.0.0.1:4179'
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['camera'] })
const page = await context.newPage()
page.setDefaultTimeout(12_000)
const problems = []
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(m.text()) })

let passed = 0, current = ''
const step = async (name, fn) => {
  current = name
  await fn()
  passed++; console.log(`PASS  ${name}`)
}
const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
const label = (name, scope = page) => scope.getByLabel(name, { exact: true })
const heading = (name) => page.getByRole('heading', { name, exact: true }).waitFor()
const toast = async (text) => { await page.getByText(text, { exact: true }).first().waitFor() }
const go = (path) => page.goto(APP + path)
const side = (name) => page.locator('aside').getByRole('link', { name, exact: true }).click()
const mailLink = async (email, type) => {
  const all = await (await fetch(`http://127.0.0.1:${PORT}/__mail?email=${email}`)).json()
  return all.filter((m) => m.type === type).at(-1).link
}
const stat = (name) => page.locator(`[data-stat="${name}"]`).innerText()
const today = () => page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })

/** A solid garment-coloured PNG with a transparent surround, drawn in the browser. */
async function photo(color, w = 500, h = 500) {
  const data = await page.evaluate(([color, w, h]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(w * 0.18, h * 0.12, w * 0.64, h * 0.76)
    return c.toDataURL('image/png').split(',')[1]
  }, [color, w, h])
  return { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
}
/** An opaque photo: a plain cream backdrop with a navy garment in the middle. */
async function backdropPhoto() {
  const data = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 600
    const x = c.getContext('2d'); x.fillStyle = '#efe6d8'; x.fillRect(0, 0, 600, 600); x.fillStyle = '#1f3a56'; x.fillRect(150, 100, 300, 400)
    return c.toDataURL('image/png').split(',')[1]
  })
  return { name: 'on-bed.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
}
const cornerAlpha = () => page.evaluate(async () => {
  const img = document.querySelector('img[alt="Selected clothing preview"]'); await img.decode()
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, 1, 1).data[3]
})
async function addItem({ name, category, sub, color, hex, occasions = ['Casual'], mannequin = true }) {
  await go('/app/wardrobe/new')
  await page.getByLabel('Clothing image').setInputFiles(await photo(hex))
  await label('Name').fill(name)
  await label('Category').selectOption(category)
  await label('Subcategory').selectOption(sub)
  await label('Primary colour').selectOption({ label: color[0].toUpperCase() + color.slice(1) })
  for (const o of occasions) await button(o).click()
  if (mannequin) await page.getByLabel('Mannequin preview (optional)').selectOption('builtin')
  await button('Save item').click()
  await heading(name)
}

try {
  await step('landing page renders and protected routes redirect to login', async () => {
    await go('/'); await heading('Your Wardrobe. Your Creativity. Your Style.')
    await page.screenshot({ path: `${SHOTS}landing.png`, fullPage: true })
    await go('/app/wardrobe'); await heading('Welcome back'); assert.match(page.url(), /\/login/)
  })
  await step('a failed OAuth redirect shows the provider message on the login page', async () => {
    await go('/app?error=access_denied&error_description=Provider+is+not+enabled')
    await page.getByRole('alert').filter({ hasText: 'Provider is not enabled' }).waitFor()
  })
  await step('visitors can look around a sample wardrobe, but using features asks them to log in', async () => {
    await go('/explore'); await heading('Take a look around')
    await page.getByRole('listitem').filter({ hasText: 'White Cotton Tee' }).waitFor()
    await button('Tops').click(); assert.equal(await page.getByRole('listitem').filter({ hasText: 'Blue Straight Jeans' }).count(), 0)
    await page.screenshot({ path: `${SHOTS}explore-wardrobe.png` })
    await button('Add Clothing').click(); const d = page.getByRole('dialog'); await d.getByRole('heading', { name: 'Log in to try this' }).waitFor()
    await d.getByRole('link', { name: 'Create free account' }).waitFor(); await button('Keep looking around', d).click()
    await page.getByRole('tab', { name: 'Outfit Studio' }).click(); await page.getByRole('img', { name: /Mannequin wearing the College day look/ }).waitFor()
    await button('Office').click(); await page.getByRole('img', { name: /Office look/ }).waitFor()
    await page.screenshot({ path: `${SHOTS}explore-studio.png` })
    await page.getByRole('tab', { name: 'Suggestions' }).click(); await page.getByTestId('sample-suggestion').first().waitFor()
    await button('Save Outfit').first().click(); await page.getByRole('dialog').getByRole('heading', { name: 'Log in to try this' }).waitFor(); await button('Keep looking around', page.getByRole('dialog')).click()
    await page.getByRole('tab', { name: 'Planner' }).click(); await button('Add outfit').first().click()
    await page.getByRole('dialog').getByRole('link', { name: 'Log in' }).click(); await heading('Welcome back')
    assert.equal(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('sample')).length), 0)
  })
  await step('registration validates input, creates the account and asks for verification', async () => {
    await go('/register'); await button('Create account').click(); await page.getByText('Enter your name', { exact: true }).waitFor()
    await label('Full name').fill('Asha Rao'); await label('Email').fill('asha@example.com')
    await label('Password').fill('wardrobe123'); await label('Confirm password').fill('wardrobe123')
    await button('Create account').click(); await heading('Verify your email')
    await go('/login'); await label('Email').fill('asha@example.com'); await label('Password').fill('wardrobe123'); await button('Log in').click()
    await page.getByText('Verify your email address before signing in.').waitFor()
  })
  await step('email verification link signs the user in (imitated email)', async () => {
    // Re-request so the code verifier matches this browser.
    await go('/verify-email'); await label('Email').fill('asha@example.com'); await button('Resend verification email').click(); await toast('Verification email sent')
    await page.goto(await mailLink('asha@example.com', 'signup'))
    await heading('Email verified'); await page.getByRole('link', { name: 'Open SHRINGAAR' }).click(); await heading('Welcome, Asha')
  })
  await step('session survives refresh; logout and login work', async () => {
    await page.reload(); await heading('Welcome, Asha')
    await button('Log out').click(); await heading('Welcome back')
    await go('/app'); await heading('Welcome back')
    await label('Email').fill('asha@example.com'); await label('Password').fill('wrong-pass1'); await button('Log in').click()
    await page.getByText('Incorrect email or password.').waitFor()
    await label('Password').fill('wardrobe123'); await button('Log in').click(); await heading('Welcome, Asha')
  })
  await step('password reset flow sets a new password (imitated email)', async () => {
    await button('Log out').click(); await heading('Welcome back')
    await go('/forgot-password'); await label('Email').fill('asha@example.com'); await button('Send reset link').click()
    await page.getByRole('status').filter({ hasText: 'reset link' }).waitFor()
    await page.goto(await mailLink('asha@example.com', 'recovery')); await heading('Set a new password')
    await label('New password').fill('newpassword456'); await label('Confirm new password').fill('newpassword456'); await button('Update password').click()
    await heading('Welcome, Asha'); await button('Log out').click(); await heading('Welcome back')
    await label('Email').fill('asha@example.com'); await label('Password').fill('newpassword456'); await button('Log in').click(); await heading('Welcome, Asha')
  })
  await step('empty states show zero real figures', async () => {
    assert.equal(await stat('Wardrobe items'), '0'); assert.equal(await stat('Saved outfits'), '0')
    await side('Wardrobe'); await page.getByText('Your wardrobe is empty').waitFor()
    await side('Statistics'); await page.getByText('No statistics yet').waitFor()
  })
  await step('upload validation rejects unsupported files', async () => {
    await go('/app/wardrobe/new')
    await page.getByLabel('Clothing image').setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') })
    await page.getByText('Only JPG, PNG and WEBP images are supported.').waitFor()
  })
  await step('adds clothing with image upload', async () => {
    await addItem({ name: 'White Tee', category: 'tops', sub: 't-shirts', color: 'white', hex: '#eeeeee', occasions: ['Casual', 'College'] })
    await addItem({ name: 'Blue Jeans', category: 'bottoms', sub: 'jeans', color: 'blue', hex: '#3f76c4', occasions: ['Casual', 'College'] })
    await addItem({ name: 'Black Sneakers', category: 'footwear', sub: 'sneakers', color: 'black', hex: '#222222' })
    await addItem({ name: 'Red Leggings', category: 'bottoms', sub: 'leggings', color: 'red', hex: '#c5332f', occasions: ['Sports'], mannequin: false })
    await page.locator('img[alt="Red Leggings"]').first().waitFor()
  })
  await step('search, filters, sort and list view use database data', async () => {
    await go('/app/wardrobe'); await page.getByText('4 items', { exact: true }).waitFor()
    await label('Search wardrobe').fill('jean'); await page.getByText('1 item match your filters').or(page.getByText('1 item matches your filters')).waitFor()
    await label('Search wardrobe').fill('100%, (x) "q"'); await page.getByText('No matching items').waitFor()
    await button('Clear filters').click(); await button('Filters').click()
    await label('Category').selectOption('bottoms'); await page.getByText(/^2 items/).waitFor()
    await label('Colour').selectOption('red'); await page.getByText(/^1 item/).waitFor()
    await button('Clear filters').click(); await label('Occasion').selectOption('college'); await page.getByText(/^2 items/).waitFor()
    await button('Clear filters').click(); await label('Sort by').selectOption('name')
    await page.waitForFunction(() => document.querySelector('main ul h3')?.textContent === 'Black Sneakers')
    await button('list view').click(); await button('grid view').click()
  })
  await step('edits an item and the change persists after refresh', async () => {
    await page.getByRole('link', { name: /White Tee/ }).click(); await page.getByRole('link', { name: 'Edit', exact: true }).click()
    await label('Name').waitFor(); assert.equal(await label('Subcategory').inputValue(), 't-shirts')
    await label('Name').fill('Cloud White Tee'); await label('Description (optional)').fill('Soft cotton'); await button('Save changes').click()
    await heading('Cloud White Tee'); await page.reload(); await heading('Cloud White Tee'); await page.getByText('Soft cotton').waitFor()
  })
  await step('deletes an item after confirmation', async () => {
    await go('/app/wardrobe'); await page.getByRole('link', { name: /Red Leggings/ }).click()
    await button('Delete').click(); await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
    await toast('Item deleted'); await page.getByText('3 items', { exact: true }).waitFor()
  })

  const nodes = () => page.evaluate(() => window.Konva?.stages.at(-1)?.find('Image').map((n) => ({ x: n.x() / n.getStage().width(), y: n.y() / n.getStage().height(), w: n.width() / n.getStage().width(), r: n.rotation(), px: n.getStage().width() })))
  const close = (a, b) => { assert.equal(a.length, b.length); a.forEach((n, i) => { for (const k of ['x', 'y', 'w', 'r']) assert.ok(Math.abs(n[k] - b[i][k]) < 0.005, `${k}: ${n[k]} vs ${b[i][k]}`) }) }
  let saved
  await step('flat-lay: add, drag, resize, rotate, layer, undo/redo, replace', async () => {
    await go('/app/studio/flatlay'); await heading('Flat-Lay Outfit Builder')
    for (const name of ['Cloud White Tee', 'Blue Jeans', 'Black Sneakers']) await page.getByRole('button', { name: new RegExp(`^${name}`) }).first().click()
    await page.waitForFunction(() => window.Konva?.stages.at(-1)?.find('Image').length === 3)
    const canvas = page.getByTestId('flatlay-canvas'); await canvas.scrollIntoViewIfNeeded()
    const box = await canvas.boundingBox(); const before = await nodes(); const top = before[2]
    // Mouse drag of the front-most item
    await page.mouse.move(box.x + top.x * box.width, box.y + top.y * box.height); await page.mouse.down()
    await page.mouse.move(box.x + 0.7 * box.width, box.y + 0.75 * box.height, { steps: 12 }); await page.mouse.up()
    let now = await nodes(); assert.ok(Math.abs(now[2].x - 0.7) < 0.03 && Math.abs(now[2].y - 0.75) < 0.03, 'drag moved item')
    // Resize with the transformer's bottom-right handle
    const handle = await page.evaluate(() => { const a = window.Konva?.stages.at(-1)?.findOne('.bottom-right').getAbsolutePosition(); return a })
    const b2 = await canvas.boundingBox()
    await page.mouse.move(b2.x + handle.x, b2.y + handle.y); await page.mouse.down(); await page.mouse.move(b2.x + handle.x - 40, b2.y + handle.y - 40, { steps: 8 }); await page.mouse.up()
    const resized = await nodes(); assert.ok(resized[2].w < now[2].w - 0.02, 'handle resized item')
    // Rotate with the transformer's rotate handle
    const rot = await page.evaluate(() => window.Konva?.stages.at(-1)?.findOne('.rotater').getAbsolutePosition())
    const b3 = await canvas.boundingBox()
    await page.mouse.move(b3.x + rot.x, b3.y + rot.y); await page.mouse.down(); await page.mouse.move(b3.x + rot.x + 60, b3.y + rot.y + 20, { steps: 8 }); await page.mouse.up()
    assert.ok(Math.abs((await nodes())[2].r) > 5, 'handle rotated item')
    await button('Rotate right').click(); await button('Larger').click()
    const edited = await nodes()
    await button('Undo').click(); assert.notDeepEqual(await nodes(), edited); await button('Redo').click(); close(await nodes(), edited)
    await button('Send backward').click(); assert.ok(Math.abs((await nodes())[1].x - edited[2].x) < 0.005, 'layer moved back')
    await button('Bring forward').click(); close(await nodes(), edited)
    await button('Replace').click(); await page.getByRole('button', { name: /^Blue Jeans/ }).first().click(); await button('Undo').click()
    await button('Clear').click(); await page.waitForFunction(() => window.Konva?.stages.at(-1)?.find('Image').length === 0); await button('Undo').click()
    await button('Background #f7e7ce').click()
    await page.waitForFunction(() => window.Konva?.stages.at(-1)?.find('Image').length === 3)
    saved = await nodes()
    await page.screenshot({ path: `${SHOTS}flatlay.png` })
    await button('Preview').click(); await page.getByRole('img', { name: 'Preview of your composition' }).waitFor(); await button('Close').click()
  })
  let flatUrl
  await step('flat-lay: saves and reopens with positions preserved, also on a phone-sized screen', async () => {
    await button('Save outfit').click(); const d = page.getByRole('dialog')
    await label('Title', d).fill('Campus Casual'); await label('Occasion (optional)', d).selectOption('college'); await button('Save outfit', d).click()
    await heading('Campus Casual'); flatUrl = new URL(page.url()).pathname
    await page.locator('img[alt="Preview of Campus Casual"]').waitFor()
    await page.getByRole('link', { name: 'Edit', exact: true }).click(); await heading('Editing: Campus Casual')
    await page.waitForFunction(() => window.Konva?.stages.at(-1)?.find('Image').length === 3); close(await nodes(), saved)
    await page.setViewportSize({ width: 390, height: 844 }); await page.reload()
    await page.waitForFunction(() => window.Konva?.stages.at(-1)?.find('Image').length === 3 && window.Konva?.stages.at(-1).width() < 400)
    const small = await nodes(); close(small, saved); assert.ok(small[0].px < saved[0].px)
    await page.screenshot({ path: `${SHOTS}flatlay-mobile.png`, fullPage: true })
    await page.setViewportSize({ width: 1280, height: 900 })
  })
  await step('mannequin: compatibility is explained; slots equip, remove, reset and save', async () => {
    await addItem({ name: 'Photo Only Shirt', category: 'tops', sub: 'shirts', color: 'navy', hex: '#1f3a56', mannequin: false })
    await go('/app/studio/mannequin'); await heading('Virtual Mannequin Editor')
    await page.getByText('1 item(s) cannot be visualised here', { exact: false }).waitFor()
    assert.ok(await page.getByRole('button', { name: /Photo Only Shirt/ }).isDisabled())
    for (const name of ['Cloud White Tee', 'Blue Jeans', 'Black Sneakers']) await page.getByRole('button', { name: new RegExp(`^${name}`) }).click()
    await button('Remove Blue Jeans').click(); await page.getByRole('button', { name: /^Blue Jeans/ }).click()
    await button('Reset').click(); assert.ok(await button('Save outfit').isDisabled())
    for (const name of ['Cloud White Tee', 'Blue Jeans', 'Black Sneakers']) await page.getByRole('button', { name: new RegExp(`^${name}`) }).click()
    await page.locator('img[alt="Mannequin wearing the selected items"][data-ready="true"]').waitFor()
    await page.screenshot({ path: `${SHOTS}mannequin.png`, fullPage: true })
    await button('Save outfit').click(); const d = page.getByRole('dialog'); await label('Title', d).fill('Mannequin Look'); await button('Save outfit', d).click()
    await heading('Mannequin Look'); await page.getByRole('link', { name: 'Edit', exact: true }).click(); await heading('Editing: Mannequin Look')
    assert.equal(await page.locator('button[aria-pressed="true"]').filter({ hasText: /Tee|Jeans|Sneakers/ }).count(), 3)
  })
  await step('saved outfits: favourite, filter, search, sort', async () => {
    await go('/app/outfits'); await button('Add Campus Casual to favourites').click(); await button('Remove Campus Casual from favourites').waitFor()
    await button('Favourites').click(); assert.equal(await page.locator('main article').count(), 1); await button('Favourites').click()
    await label('Filter by editor mode').selectOption('mannequin'); await page.getByRole('heading', { name: 'Mannequin Look' }).waitFor(); assert.equal(await page.locator('main article').count(), 1)
    await label('Filter by editor mode').selectOption(''); await label('Filter by occasion').selectOption('college'); assert.equal(await page.locator('main article').count(), 1)
    await label('Filter by occasion').selectOption(''); await label('Sort outfits').selectOption('oldest'); assert.equal(await page.locator('main article h3').first().innerText(), 'Campus Casual')
    await label('Search outfits').fill('manne'); assert.equal(await page.locator('main article').count(), 1)
  })
  await step('suggestions use owned items, respect occasion and colour, and can be saved', async () => {
    await go('/app/recommendations'); await label('Occasion', page.locator('form')).selectOption('formal'); await button('Generate outfits').click()
    await page.getByText('No complete outfit found').waitFor()
    await label('Occasion', page.locator('form')).selectOption('casual'); await button('Shuffle').click()
    const card = page.getByTestId('suggestion').first(); await card.waitFor()
    for (const name of await card.locator('li span').allInnerTexts()) assert.ok(['Cloud White Tee', 'Blue Jeans', 'Black Sneakers', 'Photo Only Shirt'].includes(name))
    await button('Save Outfit', card).click(); await toast('Outfit saved')
  })
  await step('planner: assign, block duplicates, edit, remove; planning never counts as wear', async () => {
    await go('/app/planner'); const date = await today(); const day = () => page.locator(`[data-day="${date}"]`)
    await day().getByRole('button', { name: /^Plan an outfit/ }).click(); let d = page.getByRole('dialog')
    await label('Outfit', d).selectOption({ label: 'Campus Casual' }); await label('Note (optional)', d).fill('Lecture day'); await button('Save plan', d).click()
    await day().getByText('Lecture day').waitFor()
    await go(flatUrl); await button('Plan').click(); d = page.getByRole('dialog'); await button('Save plan', d).click()
    await toast('That date already has an outfit. Edit or remove it first.'); await button('Close', d).click()
    await go('/app/planner'); await day().getByRole('button', { name: /^Edit plan/ }).click(); d = page.getByRole('dialog')
    await label('Note (optional)', d).fill('Seminar day'); await button('Save plan', d).click(); await day().getByText('Seminar day').waitFor()
    await day().getByRole('button', { name: /^Remove plan/ }).click(); await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click()
    await day().getByRole('button', { name: /^Plan an outfit/ }).click(); d = page.getByRole('dialog')
    await label('Outfit', d).selectOption({ label: 'Campus Casual' }); await button('Save plan', d).click(); await day().getByText('Campus Casual').waitFor()
    await button('Month').click(); await page.getByRole('button', { name: /: Campus Casual\. Open week/ }).waitFor(); await button('Week').click()
    await go('/app/statistics'); assert.equal(await stat('Recorded wears'), '0')
  })
  await step('wear tracking and statistics match the records', async () => {
    await go('/app/planner'); await button('Mark worn').click(); await page.getByText('Worn', { exact: true }).waitFor()
    await go('/app/statistics'); assert.equal(await stat('Recorded wears'), '1'); assert.equal(await stat('Wardrobe items'), '4'); assert.equal(await stat('Outfits'), '3'); assert.equal(await stat('Favourite outfits'), '1')
    await page.screenshot({ path: `${SHOTS}statistics.png`, fullPage: true })
    await go(flatUrl); await heading('Campus Casual'); await button('Already recorded').waitFor()
    await page.getByRole('link', { name: /Blue Jeans/ }).getByText('Worn 1×').waitFor()
    await page.getByRole('button', { name: /^Remove wear record/ }).click(); await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click()
    await page.getByRole('link', { name: /Blue Jeans/ }).getByText('Worn 0×').waitFor(); await button('Mark worn').click(); await toast('Marked as worn')
  })
  await step('optional style question: answer once, change on profile, clothing of the other section is hidden', async () => {
    await go('/app'); await page.getByRole('region', { name: 'Style category question' }).waitFor()
    await button('Womenswear').click(); await toast('Saved. You can change this on your profile.')
    await page.reload(); await heading('Welcome, Asha')
    assert.equal(await page.getByRole('region', { name: 'Style category question' }).count(), 0)
    await go('/app/wardrobe/new'); await label('Category').selectOption('bottoms')
    const subs = await label('Subcategory').locator('option').allTextContents()
    assert.ok(subs.includes('Skirts') && subs.includes('Jeans'), 'womenswear sees skirts and shared types')
    assert.ok(!subs.includes('Bermuda Shorts'), 'womenswear does not see menswear types')
    await go('/app/profile'); assert.equal(await label('Style category (optional)').inputValue(), 'female')
    await label('Style category (optional)').selectOption('male'); await button('Save profile').click(); await toast('Profile saved')
    await page.reload(); assert.equal(await label('Style category (optional)').inputValue(), 'male')
    await go('/app/wardrobe/new'); await label('Category').selectOption('bottoms')
    const male = await label('Subcategory').locator('option').allTextContents()
    assert.ok(male.includes('Jeans') && male.includes('Bermuda Shorts') && !male.includes('Skirts'), 'menswear hides womenswear types')
  })
  await step('profile, avatar, preferences and theme persist', async () => {
    await go('/app/profile'); await label('Full name').fill('Asha R'); await label('Your style, in your words').fill('Earthy and relaxed'); await button('Save profile').click(); await toast('Profile saved')
    await page.locator('input[type="file"]').setInputFiles(await photo('#cf9853')); await toast('Avatar updated')
    await page.getByRole('button', { name: 'Olive' }).click(); await button('Travel').click(); await button('Save preferences').click(); await toast('Preferences saved')
    await button('Dark theme').click(); await page.waitForFunction(() => document.documentElement.classList.contains('dark')); await page.waitForTimeout(500)
    await page.evaluate(() => localStorage.removeItem('shringaar-theme')); await page.reload()
    await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
    assert.equal(await label('Full name').inputValue(), 'Asha R')
    assert.equal(await page.getByRole('button', { name: 'Olive' }).getAttribute('aria-pressed'), 'true')
    await go('/app'); await heading('Welcome, Asha'); assert.equal(await stat('Saved outfits'), '3'); await page.locator('img[alt="Your avatar"]').waitFor()
    await page.waitForTimeout(800); await page.screenshot({ path: `${SHOTS}dashboard-dark.png`, fullPage: true })
    await button('Light theme').click(); await page.waitForTimeout(800); await page.screenshot({ path: `${SHOTS}dashboard.png`, fullPage: true })
  })
  await step('delete an outfit: plans go, wear history stays', async () => {
    await go(flatUrl); await button('Delete').click(); await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click(); await toast('Outfit deleted')
    await go('/app/statistics'); await page.getByText('Campus Casual (deleted)').waitFor()
  })
  await step('week plan: fills free days, skips planned days, saves to the planner', async () => {
    await go('/app/recommendations'); await label('Occasion', page.getByRole('region', { name: 'Plan my week' })).selectOption('casual')
    await button('Plan my week').click(); await page.getByTestId('week-day').first().waitFor()
    const days = await page.getByTestId('week-day').count(); assert.ok(days >= 1 && days <= 7)
    await page.getByRole('button', { name: /^Save \d+ outfits? to my planner$/ }).click(); await page.getByText(/outfits? added to your planner/).first().waitFor()
    await go('/app/planner'); await page.locator('[data-day]').first().waitFor()
    assert.ok(await page.getByText(/casual look/i).count() >= 1, 'saved outfits appear in the planner')
  })
  await step('photos: automatic background removal, undo, camera capture and permission handling', async () => {
    await go('/app/wardrobe/new')
    await page.getByLabel('Clothing image').setInputFiles(await backdropPhoto())
    await page.getByText(/^Background removed/).waitFor(); assert.equal(await cornerAlpha(), 0)
    await label('Remove background automatically').uncheck(); assert.equal(await cornerAlpha(), 255)
    await label('Remove background automatically').check(); await page.getByText(/^Background removed/).waitFor()
    // A busy or matching photo keeps the original and says why.
    await page.getByLabel('Clothing image').setInputFiles({ name: 'flat.png', mimeType: 'image/png', buffer: Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 100; c.height = 100; const x = c.getContext('2d'); x.fillStyle = '#eee'; x.fillRect(0, 0, 100, 100); return c.toDataURL('image/png').split(',')[1] }), 'base64') })
    await page.getByText(/original photo is kept/).waitFor()
    // Camera: explanation first, then the browser prompt (auto-allowed here), then capture.
    await button('Take photo').click(); const d = page.getByRole('dialog')
    await d.getByRole('heading', { name: 'Allow camera access?' }).waitFor(); await d.getByText(/Nothing is recorded/).waitFor()
    await button('Continue', d).click()
    await d.getByLabel('Camera preview').waitFor(); await page.waitForFunction(() => document.querySelector('video')?.videoWidth > 0)
    await button('Take photo', d).click(); await d.getByAltText('Photo you just took').waitFor()
    await button('Use this photo', d).click(); await d.waitFor({ state: 'detached' })
    await label('Name').fill('Camera Tee'); await label('Category').selectOption('tops'); await label('Subcategory').selectOption('t-shirts')
    await label('Primary colour').selectOption({ label: 'White' }); await button('Casual').click(); await button('Save item').click(); await heading('Camera Tee')
    // Denied permission explains how to fix it and offers the file upload instead.
    await go('/app/wardrobe/new')
    await page.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError')) })
    await button('Take photo').click(); await button('Continue', page.getByRole('dialog')).click()
    await page.getByRole('alert').filter({ hasText: 'Camera access was blocked' }).waitFor()
    await button('Close', page.getByRole('dialog')).first().click()
  })
  await step('Indian wear: ethnic category with saree, lehenga and salwar; shows in the wardrobe', async () => {
    await go('/app/wardrobe/new'); await label('Category').selectOption('ethnic')
    const all = await label('Subcategory').locator('option').allTextContents()
    for (const s of ['Saree', 'Lehenga', 'Salwar Suit', 'Kurta', 'Sherwani']) assert.ok(all.includes(s), `${s} is available`)
    await addItem({ name: 'Maroon Silk Saree', category: 'ethnic', sub: 'saree', color: 'maroon', hex: '#7b1f33', occasions: ['Festive'], mannequin: false })
    await go('/app/wardrobe'); await button('Filters').click(); await label('Category').selectOption('ethnic'); await page.getByText('Maroon Silk Saree').waitFor()
    // Optional details: suggestions plus free text, shown on the item and searchable.
    await go('/app/wardrobe/new'); await page.getByLabel('Clothing image').setInputFiles(await photo('#c5332f'))
    await label('Name').fill('Patola Lehenga'); await label('Category').selectOption('ethnic'); await label('Subcategory').selectOption('lehenga'); await label('Primary colour').selectOption({ label: 'Red' })
    await label('Type or cut').fill('Mermaid / fishtail'); await label('Weave or craft').fill('Patan Patola'); await label('Fabric').fill('Silk'); await button('Bridal').click()
    await button('Save item').click(); await heading('Patola Lehenga')
    await page.getByText('Patan Patola').first().waitFor(); await page.getByText('Mermaid / fishtail').waitFor(); await page.getByText('Bridal', { exact: true }).waitFor()
    await go('/app/wardrobe'); await label('Search wardrobe').fill('patan'); await page.getByText('Patola Lehenga').waitFor()
  })
  await step('no horizontal overflow on phone, tablet, laptop and desktop', async () => {
    const outfitHref = await (async () => { await go('/app/outfits'); await page.locator('main article a').first().waitFor(); return page.locator('main article a').first().getAttribute('href') })()
    await go('/app/wardrobe'); await page.locator('main ul a').first().waitFor(); const itemHref = await page.locator('main ul a').first().getAttribute('href')
    const routes = ['/', '/about', '/features', '/how-it-works', '/contact', '/privacy', '/terms', '/app', '/app/wardrobe', '/app/wardrobe/new', itemHref, `${itemHref}/edit`, '/app/studio', '/app/studio/mannequin', '/app/studio/flatlay', '/app/outfits', outfitHref, '/app/planner', '/app/recommendations', '/app/statistics', '/app/profile', '/app/settings']
    const bad = []
    for (const [w, h] of [[320, 700], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h })
      for (const r of routes) {
        await go(r); await page.locator('h1').first().waitFor(); await page.waitForTimeout(250)
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        if (over > 0) bad.push(`${r} @${w}: ${over}px`)
        if (w === 390 && ['/app', '/app/planner', '/app/wardrobe'].includes(r)) { await page.waitForTimeout(600); await page.screenshot({ path: `${SHOTS}mobile${r.replaceAll('/', '-')}.png` }) }
      }
    }
    assert.deepEqual(bad, [])
    await page.setViewportSize({ width: 1280, height: 900 })
  })
  await step('a second user sees nothing of the first, even by direct URL', async () => {
    await go('/app/wardrobe'); await page.locator('main ul a').first().waitFor(); const itemHref = await page.locator('main ul a').first().getAttribute('href')
    await button('Log out').click(); await heading('Welcome back')
    await go('/register'); await label('Full name').fill('Bilal'); await label('Email').fill('bilal@example.com'); await label('Password').fill('wardrobe123'); await label('Confirm password').fill('wardrobe123'); await label('Style category (optional)').selectOption('male')
    await button('Create account').click(); await heading('Verify your email'); await page.goto(await mailLink('bilal@example.com', 'signup')); await heading('Email verified')
    await go('/app'); await heading('Welcome, Bilal'); assert.equal(await stat('Wardrobe items'), '0'); assert.equal(await stat('Saved outfits'), '0')
    assert.equal(await page.getByRole('region', { name: 'Style category question' }).count(), 0, 'sign-up choice means no question on the dashboard')
    await go('/app/profile'); assert.equal(await label('Style category (optional)').inputValue(), 'male')
    await go('/app')
    await go(itemHref); await page.getByText('Item not found').waitFor()
  })
  await step('account deletion removes the account', async () => {
    await go('/app/settings'); await button('Delete my account').click(); const d = page.getByRole('dialog'); await label('Type DELETE to confirm', d).fill('DELETE'); await button('Delete account permanently', d).click()
    await heading('Welcome back'); await label('Email').fill('bilal@example.com'); await label('Password').fill('wardrobe123'); await button('Log in').click(); await page.getByText('Incorrect email or password.').waitFor()
  })
  await step('no unexpected browser errors', async () => { assert.deepEqual(problems, []) })
  console.log(`\n${passed} browser workflows passed (local test server, not Supabase Cloud)`)
} catch (e) {
  console.error(`\nFAIL  ${current}\n${e.message}\nURL: ${page.url()}\n${problems.join('\n')}`)
  await page.screenshot({ path: `${SHOTS}failure.png`, fullPage: true })
  process.exitCode = 1
} finally {
  await browser.close(); await web.close(); await api.close()
}
