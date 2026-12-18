import assert from 'node:assert/strict';
import { _android } from 'playwright-core';

const { ANDROID_SERIAL, CBMS_TEST_PASSWORD, CBMS_DISPOSABLE_DB } = process.env;
assert(
  ANDROID_SERIAL?.startsWith('emulator-') && CBMS_TEST_PASSWORD && CBMS_DISPOSABLE_DB === 'yes',
  'Requires a disposable database, emulator and test password. See README.',
);
const host = process.env.CBMS_TAILSCALE_IP ?? 'localhost';
const origin = 'http://' + host + ':4200/';
const devices = await _android.devices();
try {
  const device = devices.find((d) => d.serial() === ANDROID_SERIAL);
  assert(device, 'Emulator not found');
  const view = await device.webView({ pkg: 'vn.id.nhhun2005', timeout: 10000 });
  const page = await view.page();
  page.setDefaultTimeout(8000);
  await page.waitForURL(origin + 'login', { timeout: 10000 });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).first().waitFor();
  const field = (id) => page.locator('#' + id);
  const confirm = async (name) => {
    await button(name).click();
    await button('Xác nhận').click();
  };
  async function menu(name) {
    await page.locator('.mobile-menu summary').click();
    await page.getByRole('link', { name, exact: true }).click();
  }
  async function logout() {
    await page.locator('.mobile-menu summary').click();
    await confirm('Đăng xuất');
    await field('login-phone').waitFor();
  }
  async function login(index, landing, forbidden) {
    await field('login-phone').fill('090000000' + index);
    await field('login-password').fill(CBMS_TEST_PASSWORD);
    await button('Đăng nhập').click();
    await page.waitForURL(origin + landing, { timeout: 8000 });
    for (const path of forbidden) {
      const status = await page.evaluate(
        async (path) =>
          (
            await fetch('http://' + location.hostname + ':8080/api/v1/' + path, {
              credentials: 'include',
            })
          ).status,
        path,
      );
      assert.equal(status, 403, path);
    }
  }
  async function choose(id, prefix) {
    const option = field(id).locator('option').filter({ hasText: prefix });
    await field(id).selectOption(await option.getAttribute('value'));
  }
  await login(2, 'manage/orders', ['roles/page', 'statistics/months']);
  await page.getByText('Tạo đơn hàng', { exact: true }).click();
  await choose('new-order-customer', '0922222222');
  await field('new-order-address').selectOption({ label: '12 QA' });
  await field('width-0').fill('2');
  await field('height-0').fill('3');
  await page.locator('button[type=submit]').click();
  await button('Hủy đơn hàng').waitFor();
  const id = new URL(page.url()).pathname.split('/').pop();
  assert.match(id, /^[a-f0-9-]{36}$/);
  for (const [role, name] of [
    ['SEWER', 'Thợ may'],
    ['INSTALLER', 'Thợ lắp đặt'],
  ]) {
    await field('assign-role').selectOption(role);
    await choose('assign-user', name + ' ·');
    await button('Phân công').click();
    await page.getByText(name + ' · ' + name, { exact: true }).waitFor();
  }
  await logout();
  await login(3, 'employee/work', ['customers/page', 'roles/page']);
  await menu('Nhập và xuất kho');
  await choose('stock-material', 'QA Cotton ·');
  assert.equal(await field('stock-supplier').count(), 0);
  await field('stock-order').selectOption(id);
  await field('stock-quantity').fill('6');
  await confirm('Lưu xuất kho');
  await text('Đã ghi nhận biến động kho.');
  await menu('Công việc của tôi');
  const work = () => page.locator('a[href="/employee/work/' + id + '"]').click();
  await work();
  await confirm('Bắt đầu may');
  await confirm('Đánh dấu may xong');
  await text('May xong');
  assert.equal(await button('Bắt đầu lắp').count(), 0);
  await logout();
  await login(4, 'employee/work', ['materials/page', 'invoices/page']);
  await work();
  await confirm('Bắt đầu lắp');
  await confirm('Xác nhận hoàn thành');
  await text('Hoàn thành');
  await logout();
  const request = async () => {
    const response = await fetch(
      'http://127.0.0.1:8080/api/v1/public/orders/' + id + '/invoice-request',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0922222222' }),
      },
    );
    assert(response.ok);
    return (await response.json()).data.id;
  };
  const requestId = await request();
  assert(requestId);
  assert.equal(await request(), requestId);
  await login(2, 'manage/orders', []);
  await menu('Hóa đơn');
  const row = page.locator('tr').filter({ hasText: id.slice(0, 8) });
  await row.getByRole('button', { name: 'Lập hóa đơn' }).click();
  await field('invoice-discount').fill('10');
  await confirm('Xác nhận hóa đơn');
  await row.getByText('Đã xuất').waitFor();
  const detail = page.locator('section').filter({ hasText: id });
  await detail.getByText(/600[.,]000/).waitFor();
  await detail.getByText(/594[.,]000/).waitFor();
  await logout();
  await login(1, 'manage/dashboard', []);
  await text('Tổng quan cửa hàng');
  await page.reload();
  await text('Tổng quan cửa hàng');
  await menu('Thống kê');
  await field('statistics-group').selectOption({ label: 'Nhân viên' });
  await page.locator('tr').filter({ hasText: 'Thợ may' }).waitFor();
  await page.locator('tr').filter({ hasText: 'Thợ lắp đặt' }).waitFor();
  await logout();
  console.log('Four-role Android workflow passed.');
} finally {
  await Promise.all(devices.map((device) => device.close()));
}
