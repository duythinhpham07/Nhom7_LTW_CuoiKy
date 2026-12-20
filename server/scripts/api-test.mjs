import jwt from 'jsonwebtoken';

const BASE = process.env.API_URL ?? 'http://localhost:5000/api';
let passed = 0;
let failed = 0;

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const type = res.headers.get('content-type') ?? '';
  const data = type.includes('json') ? await res.json() : await res.arrayBuffer();
  return { status: res.status, data, type };
};

const expect = (name, actual, expected, extra = '') => {
  if (actual === expected) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}: nhận ${actual}, mong đợi ${expected} ${extra}`);
  }
};

const login = async (email) => (await call('POST', '/auth/login', { body: { email, password: '123456' } })).data.token;

console.log('Xác thực');
expect('Sai mật khẩu → 401', (await call('POST', '/auth/login', { body: { email: 'chutro@rentora.vn', password: 'sai' } })).status, 401);
expect('Thiếu email → 400', (await call('POST', '/auth/login', { body: { password: '1' } })).status, 400);
const owner = await login('chutro@rentora.vn');
const owner2 = await login('chutro2@rentora.vn');
const tenant = await login('nguoithue@rentora.vn');
expect('Không token → 401', (await call('GET', '/properties')).status, 401);
expect('Người thuê gọi API chủ trọ → 403', (await call('GET', '/properties', { token: tenant })).status, 403);
const payload = JSON.parse(Buffer.from(owner.split('.')[1], 'base64url').toString());
expect('Payload JWT chỉ có sub, role, iat, exp', Object.keys(payload).sort().join(','), 'exp,iat,role,sub');
const reg = await call('POST', '/auth/register', { body: { name: 'Test', email: 'chutro@rentora.vn', phone: '0911111111', password: '123456', role: 'owner' } });
expect('Đăng ký trùng email → 409', reg.status, 409);
const invalidPhone = await call('POST', '/auth/register', {
  body: {
    name: 'Test',
    email: `test-phone-${Date.now()}@example.com`,
    phone: '12345',
    password: '123456',
    role: 'owner',
  },
});
expect('Đăng ký sai số điện thoại → 400', invalidPhone.status, 400);
console.log('Đổi mật khẩu');

const passwordTestId = Date.now();
const passwordTestEmail = `khoa-test-${passwordTestId}@example.com`;
const initialPassword = 'KhoaOld2026!';
const updatedPassword = 'KhoaNew2026!';

const passwordTestReg = await call('POST', '/auth/register', {
  body: {
    name: 'Kiểm thử đổi mật khẩu',
    email: passwordTestEmail,
    phone: `09${String(passwordTestId).slice(-8)}`,
    password: initialPassword,
    role: 'owner',
  },
});

if (passwordTestReg.status < 200 || passwordTestReg.status >= 300) {
  throw new Error(`Tạo tài khoản kiểm thử thất bại: ${passwordTestReg.status}`);
}

const passwordTestLogin = await call('POST', '/auth/login', {
  body: {
    email: passwordTestEmail,
    password: initialPassword,
  },
});

const passwordTestToken = passwordTestLogin.data.token;

if (!passwordTestToken) {
  throw new Error('Không lấy được JWT của tài khoản kiểm thử');
}

const wrongPassword = await call('PATCH', '/auth/me/password', {
  token: passwordTestToken,
  body: {
    currentPassword: 'MatKhauSai',
    newPassword: updatedPassword,
  },
});

expect('Đổi mật khẩu sai mật khẩu hiện tại → 400', wrongPassword.status, 400);

const changedPassword = await call('PATCH', '/auth/me/password', {
  token: passwordTestToken,
  body: {
    currentPassword: initialPassword,
    newPassword: updatedPassword,
  },
});

expect('Đổi mật khẩu thành công → 200', changedPassword.status, 200);

const loginNewPassword = await call('POST', '/auth/login', {
  body: {
    email: passwordTestEmail,
    password: updatedPassword,
  },
});

expect('Đăng nhập bằng mật khẩu mới → 200', loginNewPassword.status, 200);

console.log('Khách xem phòng');
const listings = await call('GET', '/listings?minPrice=2000000&maxPrice=4000000&sort=price_asc&limit=5');
expect('Lọc phòng trống → 200', listings.status, 200);
expect('Kết quả nằm trong khoảng giá', listings.data.items.every((r) => r.price >= 2000000 && r.price <= 4000000), true);
const byArea = await call('GET', '/listings?sort=area_asc&limit=30');
expect('Sắp xếp diện tích tăng dần',
  byArea.status === 200 &&
  byArea.data.items.length > 1 &&
  byArea.data.items.every((r, i, items) => i === 0 || r.area >= items[i - 1].area),
  true);
const areaRange = await call('GET', '/listings?minArea=18&maxArea=20&limit=30');
expect('Lọc diện tích từ 18 đến 20 m²',
  areaRange.status === 200 &&
  areaRange.data.items.length > 0 &&
  areaRange.data.items.every((r) => r.area >= 18 && r.area <= 20),
  true);
const q = await call('GET', '/listings?q=xuân thủy');
expect('Tìm theo tên dãy (regex)', q.data.items.length > 0 && q.data.items.every((r) => r.property.name.includes('Xuân Thủy')), true);
const nearNeu = (r) => r.property.nearSchools.some((s) => s.name === 'Đại học Kinh tế Quốc dân');
const byAlias = await call('GET', '/listings?q=neu&limit=30');
expect('Tìm theo viết tắt trường (NEU)', byAlias.data.items.length > 0 && byAlias.data.items.every(nearNeu), true);
const bySchool = await call('GET', `/listings?school=${encodeURIComponent('Đại học Kinh tế Quốc dân')}&limit=30`);
expect('Lọc phòng gần một trường', bySchool.data.items.length > 0 && bySchool.data.items.every(nearNeu), true);
const stats = await call('GET', '/listings/stats');
expect('Thống kê công khai → 200', stats.status, 200);
expect('Thống kê có danh sách trường gần phòng trống', stats.data.schools.length > 0 && stats.data.schools.every((s) => s.count > 0 && s.short), true);
const otherFacade = stats.data.facadeOptions.find((o) => o._id !== stats.data.facade._id);
const facadeRes = await call('GET', `/listings/facade/${otherFacade._id}`);
expect('Xem mặt tiền dãy trọ khác → đúng dãy đó', facadeRes.status === 200 && facadeRes.data.name === otherFacade.name && facadeRes.data.rooms.length > 0, true);
expect('Mặt tiền không lộ chủ trọ', facadeRes.data.owner === undefined, true);
expect('Mặt tiền mã sai → 400', (await call('GET', '/listings/facade/abc')).status, 400);
expect('Mặt tiền dãy không tồn tại → 404', (await call('GET', '/listings/facade/000000000000000000000000')).status, 404);
console.log('Liên hệ');
const leadRoom = (await call('GET', '/listings?limit=1')).data.items[0];
const contactBody = {
  room: leadRoom._id,
  name: 'Khách kiểm thử',
  phone: `09${String(Date.now()).slice(-8)}`,
  message: 'Muốn hẹn xem phòng',
};

const firstLead = await call('POST', '/leads', { body: contactBody });
expect('Gửi liên hệ phòng trống → 201', firstLead.status, 201);

const duplicateLead = await call('POST', '/leads', { body: contactBody });
expect('Gửi liên hệ trùng → 409', duplicateLead.status, 409);

const leadOccupiedRoom = (await call('GET', '/rooms?status=occupied&limit=1', { token: owner })).data.items[0];
const occupiedLead = await call('POST', '/leads', {
  body: { ...contactBody, room: leadOccupiedRoom._id },
});
expect('Liên hệ phòng đang thuê → 404', occupiedLead.status, 404);
console.log('Dãy trọ');

const propertyBody = { name: 'Dãy kiểm thử', address: 'Số 1 ngõ 2 Kim Mã', district: 'Ba Đình', electricPrice: 3500, waterPrice: 25000 };
expect('Quận không thuộc Hà Nội → 400', (await call('POST', '/properties', { token: owner, body: { ...propertyBody, district: 'Quận 1' } })).status, 400);
expect('Huyện ngoài 12 quận → 400', (await call('POST', '/properties', { token: owner, body: { ...propertyBody, district: 'Gia Lâm' } })).status, 400);
const dupSchools = [{ name: 'Đại học Ngoại thương', distance: 300 }, { name: 'Đại học Ngoại thương', distance: 500 }];
expect('Một trường chọn hai lần → 400', (await call('POST', '/properties', { token: owner, body: { ...propertyBody, nearSchools: dupSchools } })).status, 400);
expect('Trường không có trong danh sách → 400', (await call('POST', '/properties', { token: owner, body: { ...propertyBody, nearSchools: [{ name: 'Đại học Oxford', distance: 300 }] } })).status, 400);
const createdProperty = await call('POST', '/properties', { token: owner, body: { ...propertyBody, nearSchools: [{ name: 'Đại học Ngoại thương', distance: '1500' }] } });
expect('Tạo dãy có trường gần → 201', createdProperty.status, 201);
expect('Lưu khoảng cách dạng số', createdProperty.data.property?.nearSchools?.[0]?.distance, 1500);
if (createdProperty.data.property) await call('DELETE', `/properties/${createdProperty.data.property._id}`, { token: owner });

console.log('Hợp đồng');
const rooms = (await call('GET', '/rooms?status=occupied&limit=1', { token: owner })).data.items;
const occupiedRoom = rooms[0];
const tenants = (await call('GET', '/tenants', { token: owner })).data.items;
const freeTenant = tenants.find((t) => !t.activeContract);
const dup = await call('POST', '/contracts', {
  token: owner,
  body: { room: occupiedRoom._id, tenant: freeTenant._id, startDate: '2026-12-01', endDate: '2027-12-01', startElectric: 0, startWater: 0 },
});
expect('Tạo hợp đồng vào phòng đang thuê → 409', dup.status, 409, dup.data.message);
const otherRoom = (await call('GET', '/rooms?limit=1', { token: owner2 })).data.items[0];
expect('Chủ trọ A xem phòng của chủ trọ B → 403', (await call('GET', `/rooms/${otherRoom._id}`, { token: owner })).status, 403);

console.log('Chỉ số điện nước');
const now = new Date();
const lastPeriod = new Date(now.getFullYear(), now.getMonth() - 1, 1);
const period = `${lastPeriod.getFullYear()}-${String(lastPeriod.getMonth() + 1).padStart(2, '0')}`;
const sheet = (await call('GET', `/readings?period=${period}`, { token: owner })).data;
expect('Bảng nhập có dữ liệu', sheet.rows.length > 0, true);
const bad = await call('POST', '/readings/bulk', {
  token: owner,
  body: {
    period,
    rows: sheet.rows.slice(0, 3).map((r, i) => ({
      room: r.room._id,
      electricNew: i === 0 ? r.electricOld - 5 : r.electricOld + 100,
      waterNew: i === 1 ? '' : r.waterOld + 4,
    })),
  },
});
expect('Chỉ số mới < cũ → 400', bad.status, 400);
expect('Lỗi gắn đúng dòng', Boolean(bad.data.errors?.[sheet.rows[0].room._id]?.electricNew) && Boolean(bad.data.errors?.[sheet.rows[1].room._id]?.waterNew), true);
const good = await call('POST', '/readings/bulk', {
  token: owner,
  body: { period, rows: sheet.rows.map((r) => ({ room: r.room._id, electricNew: r.electricOld + 120, waterNew: r.waterOld + 5 })) },
});
expect('Lưu chỉ số hợp lệ → 200', good.status, 200, good.data.message);

console.log('Hóa đơn');
const gen = await call('POST', '/invoices/generate', { token: owner, body: { period } });
expect('Phát hành hóa đơn → 201', gen.status, 201, gen.data.message);
const gen2 = await call('POST', '/invoices/generate', { token: owner, body: { period } });
expect('Phát hành lần 2 cùng tháng → 409', gen2.status, 409);
const relock = await call('POST', '/readings/bulk', {
  token: owner,
  body: { period, rows: [{ room: sheet.rows[0].room._id, electricNew: sheet.rows[0].electricOld + 130, waterNew: sheet.rows[0].waterOld + 5 }] },
});
expect('Sửa chỉ số khi đã có hóa đơn → 400', relock.status, 400);

const mine = (await call('GET', '/invoices', { token: tenant })).data;
expect('Người thuê chỉ thấy hóa đơn của mình', mine.items.every((i) => i.tenant.email === 'nguoithue@rentora.vn'), true);
const others = (await call('GET', '/invoices?limit=50', { token: owner })).data.items.find((i) => i.tenant.email !== 'nguoithue@rentora.vn');
const forbidden = await call('GET', `/invoices/${others._id}`, { token: tenant });
expect('Người thuê gọi thẳng hóa đơn phòng khác → 403', forbidden.status, 403, forbidden.data.message);
expect('Người thuê tải PDF phòng khác → 403', (await call('GET', `/invoices/${others._id}/pdf`, { token: tenant })).status, 403);
const pdf = await call('GET', `/invoices/${mine.items[0]._id}/pdf`, { token: tenant });
expect('PDF hóa đơn của mình → 200', pdf.status, 200);
expect('Trả về application/pdf', pdf.type, 'application/pdf');
const detail = (await call('GET', `/invoices/${others._id}`, { token: owner })).data.invoice;
const sum = detail.lines.reduce((s, l) => s + l.amount, 0);
expect('Tổng = tổng các khoản', sum, detail.total);
const unpaid = (await call('GET', '/invoices?status=unpaid&limit=1', { token: owner })).data.items[0];
expect('Đánh dấu đã thu → 200', (await call('PATCH', `/invoices/${unpaid._id}/pay`, { token: owner, body: { paymentMethod: 'cash' } })).status, 200);
expect('Thu lần 2 → 409', (await call('PATCH', `/invoices/${unpaid._id}/pay`, { token: owner, body: { paymentMethod: 'cash' } })).status, 409);

console.log('Thống kê (Aggregation)');
const revenue = (await call('GET', '/stats/revenue', { token: owner })).data;
expect('Doanh thu 12 tháng', revenue.series.length, 12);
const debtors = await call('GET', '/stats/debtors', { token: owner });
expect('Danh sách phòng nợ → 200', debtors.status, 200);
expect('Có phòng nợ', debtors.data.items.length > 0, true);

console.log('Yêu cầu sửa chữa');
const created = await call('POST', '/requests', {
  token: tenant,
  body: { title: 'Ổ cắm cạnh giường bị lỏng', description: 'Cắm sạc vào hay bị tuột, có tia lửa nhỏ', category: 'electric' },
});
expect('Người thuê gửi yêu cầu → 201', created.status, 201);
const reqId = created.data.request._id;
expect('Nhảy cóc Mới → Xong → 409', (await call('PATCH', `/requests/${reqId}/status`, { token: owner, body: { status: 'done' } })).status, 409);
expect('Mới → Đang xử lý → 200', (await call('PATCH', `/requests/${reqId}/status`, { token: owner, body: { status: 'in_progress' } })).status, 200);
expect('Chủ trọ khác đổi trạng thái → 403', (await call('PATCH', `/requests/${reqId}/status`, { token: owner2, body: { status: 'done' } })).status, 403);

console.log('Bảo mật');
const tampered = owner.slice(0, -4) + (owner.endsWith('AAAA') ? 'BBBB' : 'AAAA');
expect('Token bị sửa chữ ký → 401', (await call('GET', '/properties', { token: tampered })).status, 401);
const expired = jwt.sign({ sub: payload.sub, role: 'owner' }, process.env.JWT_SECRET ?? 'dev-memory-secret-chi-dung-khi-chay-thu', { expiresIn: -60 });
const expiredRes = await call('GET', '/properties', { token: expired });
expect('Token hết hạn → 401', expiredRes.status, 401);
expect('Báo lỗi hết hạn phiên', /hết hạn/.test(expiredRes.data.message), true, expiredRes.data.message);
expect('Đăng ký vai trò admin → 400', (await call('POST', '/auth/register', { body: { name: 'Hacker', email: 'x@y.vn', phone: '0912345678', password: '123456', role: 'admin' } })).status, 400);
expect('NoSQL injection ở email → 400', (await call('POST', '/auth/login', { body: { email: { $ne: null }, password: '123456' } })).status, 400);
const profile = await call('PATCH', '/auth/me', { token: tenant, body: { name: 'Nguyễn Thu Hà', phone: '0987654321', role: 'owner' } });
expect('Gửi kèm role khi sửa hồ sơ không đổi được quyền', (await call('GET', '/properties', { token: tenant })).status, 403, `PATCH /auth/me → ${profile.status}`);
expect('limit quá lớn bị chặn ở 30', (await call('GET', '/listings?limit=100000')).data.pagination.limit, 30);
expect('page âm về trang 1', (await call('GET', '/listings?page=-5')).data.pagination.page, 1);
expect('Ký tự regex trong ô tìm không gây lỗi', (await call('GET', '/listings?q=(.*+[')).status, 200);
expect('Lỗi có cấu trúc { message }', typeof (await call('GET', '/invoices/abc', { token: owner })).data.message, 'string');

const upload = async (name, type, bytes) => {
  const form = new FormData();
  form.append('images', new Blob([bytes], { type }), name);
  const res = await fetch(`${BASE}/uploads`, { method: 'POST', headers: { Authorization: `Bearer ${tenant}` }, body: form });
  return { status: res.status, data: await res.json() };
};
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fe0d0ef4560000000049454e44ae426082', 'hex');
expect('Tải ảnh PNG thật → 201', (await upload('anh.png', 'image/png', PNG)).status, 201);
expect('File chữ đổi đuôi .jpg → 400', (await upload('virus.jpg', 'image/jpeg', Buffer.from('MZ day khong phai anh'))).status, 400);
expect('File PDF → 400', (await upload('a.pdf', 'application/pdf', Buffer.from('%PDF-1.4'))).status, 400);
expect('Ảnh quá 3 MB → 413', (await upload('big.png', 'image/png', Buffer.concat([PNG, Buffer.alloc(3.2 * 1024 * 1024)]))).status, 413);

const publicListing = (await call('GET', '/listings?limit=30')).data.items;
const publicJson = JSON.stringify(publicListing) + JSON.stringify((await call('GET', `/listings/${publicListing[0]._id}`)).data);
expect('API công khai không lộ email, mật khẩu, người thuê', /passwordHash|@rentora\.vn|"tenant"/.test(publicJson), false);
expect('API công khai chỉ trả phòng trống', publicListing.every((r) => r.status === undefined || r.status === 'vacant'), true);

console.log('Đồng thời (race condition)');
const statuses = (results) => results.map((r) => r.status).sort().join(',');
const stamp = Date.now();
const newTenants = await Promise.all(
  [1, 2, 3].map((i) =>
    call('POST', '/tenants', { token: owner, body: { name: `Người thử ${i}`, email: `race${stamp}${i}@rentora.vn`, phone: `09${String(stamp).slice(-7)}${i}`.slice(0, 10) } }),
  ),
);
expect('Tạo 3 người thuê thử → 201', statuses(newTenants), '201,201,201', JSON.stringify(newTenants.map((r) => r.data.message)));
const [t1, t2, t3] = newTenants.map((r) => r.data.tenant?._id ?? r.data.user?._id);
const vacant = (await call('GET', '/rooms?status=vacant&limit=3', { token: owner })).data.items;
const contractBody = (room, tenantId) => ({ room, tenant: tenantId, startDate: '2026-12-05', endDate: '2027-12-05', startElectric: 0, startWater: 0 });
const sameRoom = await Promise.all([
  call('POST', '/contracts', { token: owner, body: contractBody(vacant[0]._id, t1) }),
  call('POST', '/contracts', { token: owner, body: contractBody(vacant[0]._id, t2) }),
]);
expect('2 hợp đồng cùng lúc vào 1 phòng: 1 thành công, 1 bị 409', statuses(sameRoom), '201,409', JSON.stringify(sameRoom.map((r) => r.data.message)));
const sameTenant = await Promise.all([
  call('POST', '/contracts', { token: owner, body: contractBody(vacant[1]._id, t3) }),
  call('POST', '/contracts', { token: owner, body: contractBody(vacant[2]._id, t3) }),
]);
expect('1 người thuê ký 2 phòng cùng lúc: 1 thành công, 1 bị 409', statuses(sameTenant), '201,409', JSON.stringify(sameTenant.map((r) => r.data.message)));
const roomStates = await Promise.all(vacant.map((r) => call('GET', `/rooms/${r._id}`, { token: owner })));
expect('Chỉ 2 phòng chuyển sang đang thuê', roomStates.filter((r) => r.data.room.status === 'occupied').length, 2);

const target = (await call('GET', '/invoices?status=unpaid&limit=1', { token: owner })).data.items[0];
const pays = await Promise.all(Array.from({ length: 5 }, () => call('PATCH', `/invoices/${target._id}/pay`, { token: owner, body: { paymentMethod: 'transfer' } })));
expect('Thu tiền 5 lần cùng lúc: đúng 1 lần thành công', pays.filter((r) => r.status === 200).length, 1);

const reissue = (await call('GET', `/invoices?status=unpaid&period=${period}&limit=50`, { token: owner })).data.items.find((i) => i.period === period);
expect('Hủy 1 hóa đơn kỳ vừa phát hành → 200', (await call('DELETE', `/invoices/${reissue._id}`, { token: owner })).status, 200);
const gens = await Promise.all([1, 2, 3].map(() => call('POST', '/invoices/generate', { token: owner, body: { period } })));
expect('Phát hành 3 lần cùng lúc: 1 thành công, 2 bị 409', statuses(gens), '201,409,409', JSON.stringify(gens.map((r) => r.data.message)));
const afterGen = (await call('GET', `/invoices?period=${period}&limit=100`, { token: owner })).data.items.filter((i) => String(i.room._id ?? i.room) === String(reissue.room._id ?? reissue.room));
expect('Phòng đó chỉ còn đúng 1 hóa đơn trong kỳ', afterGen.length, 1);

console.log('Khác');
expect('API không tồn tại → 404', (await call('GET', '/khong-co')).status, 404);
expect('ObjectId sai → 400', (await call('GET', '/invoices/abc', { token: owner })).status, 400);

console.log('Danh sách người thuê');
const tenantPage = async (query) => (await call('GET', `/tenants${query}`, { token: owner })).data;
const [allTenants, livingTenants, unassignedTenants] = await Promise.all([
  tenantPage(''),
  tenantPage('?living=yes'),
  tenantPage('?living=no'),
]);
expect('Mặc định lấy tối đa 100 người', allTenants.pagination.limit, 100);
expect('Danh sách không chứa mật khẩu băm', allTenants.items.every((t) => !('passwordHash' in t)), true);
expect('Đang ở có hợp đồng', livingTenants.items.length > 0 && livingTenants.items.every((t) => !!t.activeContract), true);
expect('Chưa có phòng trả về null', unassignedTenants.items.length > 0 && unassignedTenants.items.every((t) => t.activeContract === null), true);
expect('Tổng hai nhóm bằng toàn bộ danh sách', livingTenants.pagination.total + unassignedTenants.pagination.total, allTenants.pagination.total);

const searchGroup = `?q=race${stamp}&limit=1`;
const firstLiving = await tenantPage(`${searchGroup}&living=yes`);
const nextLiving = await tenantPage(`${searchGroup}&living=yes&page=2`);
const firstFree = await tenantPage(`${searchGroup}&living=no`);
expect('Trang đầu có một người đang ở', firstLiving.items.length, 1);
expect('Trang hai có người đang ở còn lại', nextLiving.items[0]?._id, t3);
expect('Hai trang không trùng người', firstLiving.items[0]?._id !== nextLiving.items[0]?._id, true);
expect('Lọc trước khi phân trang tìm được người chưa có phòng', firstFree.items[0]?.activeContract, null);
expect('Tổng người theo từ khóa trên mọi trang', firstFree.summary.total, 3);
expect('Số người đang ở theo từ khóa trên mọi trang', firstFree.summary.living, 2);
expect('Nhóm đang ở có hai trang', nextLiving.pagination.totalPages, 2);

const sharedEmail = `shared${stamp}@rentora.vn`;
const sharedTenant = await call('POST', '/tenants', {
  token: owner,
  body: { name: 'Người thuê thử', email: sharedEmail, phone: `08${String(stamp).slice(-8)}` },
});
expect('Chủ thứ nhất tạo người thuê', sharedTenant.status, 201);
const secondRoom = (await call('GET', '/rooms?status=vacant&limit=1', { token: owner2 })).data.items[0];
const secondContract = await call('POST', '/contracts', {
  token: owner2,
  body: contractBody(secondRoom._id, sharedTenant.data.tenant._id),
});
expect('Chủ thứ hai ký hợp đồng với người thuê vừa tạo', secondContract.status, 201);
const sharedList = await call('GET', `/tenants?q=${encodeURIComponent(sharedEmail)}`, { token: owner });
expect('Chủ thứ nhất vẫn tìm thấy người thuê', sharedList.data.items[0]?.email, sharedEmail);
expect('Chủ thứ nhất không thấy hợp đồng của chủ thứ hai', sharedList.data.items[0]?.activeContract, null);

console.log(`\n${passed} đạt, ${failed} lỗi`);
process.exit(failed ? 1 : 0);
