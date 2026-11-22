import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

// Uses the existing local Playwright installation; no app dependency is required.
const { chromium } = await import(
  pathToFileURL(process.env.PLAYWRIGHT_MODULE).href
)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const context = await browser.newContext({
  viewport: { width: 375, height: 812 },
})
const page = await context.newPage()
page.setDefaultTimeout(15000)
page.setDefaultNavigationTimeout(20000)
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const email = process.env.LEDGER_BROWSER_EMAIL
const password = 'Browser-test-only-47!'
assert.ok(email?.endsWith('@example.test'))
await mkdir('artifacts/ledger', { recursive: true })
const base = 'http://localhost:5173'

try {
  await page.goto(`${base}/register`)
  await page.getByLabel('Full Name').fill('Ledger Browser Test')
  await page.getByLabel('Email Address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm Password', { exact: true }).fill(password)
  await page
    .getByRole('button', { name: 'Create Account', exact: true })
    .click()
  await page.waitForURL('**/login', { timeout: 20000 })
  await page.getByLabel('Email Address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Log In', exact: true }).click()
  await page.waitForURL('**/dashboard')
  await page
    .getByRole('heading', { name: 'Total Utang', exact: true })
    .waitFor()
  await page.getByRole('link', { name: 'Customers', exact: true }).click()
  await page
    .getByRole('link', { name: 'Add Customer', exact: true })
    .first()
    .click()
  await page.getByLabel('Customer Name', { exact: true }).fill('Juan Dela Cruz')
  await page.getByLabel('Phone Number').fill('09171234567')
  await page.getByRole('button', { name: 'Save Customer' }).click()
  await page.waitForURL(/\/customers\/\d+$/)
  const customerUrl = page.url()
  const customerId = Number(customerUrl.split('/').pop())
  await page.getByText('₱0.00', { exact: true }).waitFor()
  await page
    .getByRole('link', { name: 'Add Utang', exact: true })
    .last()
    .click()
  await page.getByLabel('Utang Amount').fill('160.00')
  await page.getByLabel('Due Date').fill('2020-01-01')
  await page.getByLabel('Notes').fill('Groceries')
  await page.getByRole('button', { name: 'Save Utang' }).click()
  await page.waitForURL(customerUrl)
  await page.getByText('₱160.00', { exact: true }).waitFor()
  await page.getByRole('link', { name: 'Record Payment', exact: true }).click()
  await page.getByLabel('Payment Amount').fill('100.00')
  await page.getByLabel('Notes').fill('Cash payment')
  await page
    .getByRole('button', { name: 'Record Payment', exact: true })
    .click()
  await page.waitForURL(customerUrl)
  await page.getByText('₱60.00', { exact: true }).waitFor()
  await page.reload()
  await page.getByText('₱60.00', { exact: true }).waitFor()
  await page.getByText('Groceries', { exact: true }).waitFor()
  await page.getByText('Cash payment', { exact: true }).waitFor()

  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const path of [
      `/customers/${customerId}`,
      '/customers',
      `/payments/new?customer=${customerId}`,
      '/transactions',
      '/dashboard',
      `/customers/${customerId}/edit`,
      '/utang/new',
    ]) {
      await page.goto(`${base}${path}`)
      await page.locator('.ledger-main').waitFor()
      await page.locator('.ledger-skeleton').waitFor({ state: 'detached' })
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        true,
        `Overflow: ${width} ${path}`,
      )
      if (path === `/customers/${customerId}` || path === '/dashboard')
        await page.screenshot({
          path: `artifacts/ledger/${width}-${path === '/dashboard' ? 'dashboard' : 'customer'}.png`,
          fullPage: true,
        })
    }
  }

  await page.getByRole('button', { name: 'Log out', exact: true }).click()
  await page.waitForURL('**/login')
  await page.goto(customerUrl)
  await page.waitForURL('**/login')
  await page.getByLabel('Email Address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Log In', exact: true }).click()
  await page.waitForURL('**/dashboard')
  await page.goto(customerUrl)
  await page.getByText('₱60.00', { exact: true }).waitFor()

  const rejected = await page.evaluate(async (id) => {
    const { default: api } = await import('/src/api/axios.ts')
    try {
      await api.post('/api/transactions', {
        customer_id: id,
        type: 'PAYMENT',
        amount: '100.00',
        request_id: crypto.randomUUID(),
      })
      return 201
    } catch (error) {
      return error.response?.status
    }
  }, customerId)
  assert.equal(rejected, 422)
  await page.getByRole('link', { name: 'Record Payment', exact: true }).click()
  await page.getByLabel('Payment Amount').fill('60.00')
  await page
    .getByRole('button', { name: 'Record Payment', exact: true })
    .click()
  await page.waitForURL(customerUrl)
  await page.getByText('₱0.00', { exact: true }).waitFor()
  await page.getByRole('link', { name: 'Edit Customer', exact: true }).click()
  await page
    .getByLabel('Customer Name', { exact: true })
    .fill('Juan Dela Cruz Updated')
  await page.getByRole('button', { name: 'Save Customer' }).click()
  await page.waitForURL(customerUrl)
  await page
    .getByRole('heading', { name: 'Juan Dela Cruz Updated', exact: true })
    .waitFor()
  await page
    .getByRole('button', { name: 'Archive Customer', exact: true })
    .click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Archive Customer', exact: true })
    .click()
  await page.getByText('Archived', { exact: true }).waitFor()
  await page.getByText('Cash payment', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    JSON.stringify({
      passed: true,
      customerId,
      email,
      widths: [375, 768, 1024, 1440],
      checks:
        'registration, login, customer create, utang, partial payment, refresh, logout/login, overpayment rejection, full payment, edit, archive, overflow',
    }),
  )
} catch (error) {
  await page.screenshot({ path: 'artifacts/ledger/failure.png', fullPage: true })
  console.error('Failed at', page.url(), await page.locator('body').innerText())
  throw error
} finally {
  await browser.close()
}
