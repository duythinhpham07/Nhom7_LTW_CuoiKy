import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import type { Types } from 'mongoose';
import { User } from '../src/models/User.js';
import { Property } from '../src/models/Property.js';
import { Room } from '../src/models/Room.js';
import { Contract } from '../src/models/Contract.js';
import { MeterReading } from '../src/models/MeterReading.js';
import { Invoice } from '../src/models/Invoice.js';
import { MaintenanceRequest } from '../src/models/MaintenanceRequest.js';
import { Lead } from '../src/models/Lead.js';
import { buildInvoiceLines, dueDateFor } from '../src/services/billing.js';
import { currentPeriod, shiftPeriod } from '../src/utils/helpers.js';

const rand = (() => {
  let seed = 20261204;
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();
const between = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];
const pickMany = <T>(list: T[], count: number) => [...list].sort(() => rand() - 0.5).slice(0, count);

const MAIN_PHOTOS = ['p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08', 'p09', 'p10', 'p12', 'p20', 'p21'];
const KITCHEN_PHOTOS = ['p11', 'p13', 'p14', 'p15'];
const BATH_PHOTOS = ['p16', 'p17', 'p18', 'p19'];
const AMENITIES = [
  'Điều hòa',
  'Nóng lạnh',
  'Wifi',
  'Vệ sinh khép kín',
  'Gác xép',
  'Ban công',
  'Bếp riêng',
  'Tủ lạnh',
  'Máy giặt chung',
  'Chỗ để xe',
  'Giờ giấc tự do',
  'Thang máy',
];

const FAMILY = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô', 'Dương', 'Lý'];
const MIDDLE = ['Văn', 'Thị', 'Minh', 'Thu', 'Đức', 'Ngọc', 'Quang', 'Hải', 'Thanh', 'Gia'];
const GIVEN = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Hiếu', 'Hoa', 'Huy', 'Khánh', 'Linh', 'Long', 'Mai', 'Nam', 'Ngân', 'Phong', 'Quân', 'Thảo', 'Trang', 'Tú', 'Vy', 'Yến'];
const HOMETOWNS = ['Nam Định', 'Thái Bình', 'Nghệ An', 'Thanh Hóa', 'Hải Dương', 'Bắc Ninh', 'Phú Thọ', 'Hưng Yên', 'Hà Nam', 'Ninh Bình'];

const toSlug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.');

const seasonFactor = (period: string) => {
  const month = Number(period.slice(5));
  return [0, 0.8, 0.75, 0.8, 0.95, 1.25, 1.45, 1.5, 1.45, 1.2, 1, 0.85, 0.85][month];
};

interface PropertySeed {
  name: string;
  address: string;
  district: string;
  description: string;
  electricMode: 'flat' | 'tiered';
  electricPrice: number;
  waterPrice: number;
  serviceFee: number;
  paymentDay: number;
  bankInfo: string;
  floors: number;
  perFloor: number;
  basePrice: number;
  baseArea: number;
}

const OWNER_PROPERTIES: PropertySeed[] = [
  {
    name: 'Nhà trọ Mộ Lao 18',
    address: 'Số 7, ngõ 18 Mộ Lao, phường Mộ Lao, Hà Đông, Hà Nội',
    district: 'Hà Đông',
    description:
      'Cách cổng PTIT khoảng 600 m, đi bộ 8 phút. Có camera, khóa vân tay cổng chính, nhà xe rộng cho cả xe điện. Chủ nhà ở tầng 1, sửa đồ nhanh.',
    electricMode: 'flat',
    electricPrice: 3800,
    waterPrice: 25000,
    serviceFee: 100000,
    paymentDay: 5,
    bankInfo: 'Vietcombank 0011 0045 67890 – TRAN VAN HUNG',
    floors: 4,
    perFloor: 4,
    basePrice: 2600000,
    baseArea: 20,
  },
  {
    name: 'Trọ Văn Quán Xanh',
    address: 'Số 12, ngõ 6 Văn Quán, phường Văn Quán, Hà Đông, Hà Nội',
    district: 'Hà Đông',
    description:
      'Ngõ ô tô vào tận cửa, gần hồ Văn Quán và chợ. Tiền điện tính theo bậc thang EVN như hộ gia đình, phòng tiết kiệm điện thì trả ít hơn.',
    electricMode: 'tiered',
    electricPrice: 3500,
    waterPrice: 30000,
    serviceFee: 150000,
    paymentDay: 10,
    bankInfo: 'MB Bank 0868 123 456 – TRAN VAN HUNG',
    floors: 3,
    perFloor: 4,
    basePrice: 3100000,
    baseArea: 24,
  },
  {
    name: 'Căn hộ mini Nguyễn Trãi 430',
    address: '430 Nguyễn Trãi, phường Thanh Xuân Nam, Thanh Xuân, Hà Nội',
    district: 'Thanh Xuân',
    description:
      'Căn hộ mini có thang máy, bếp riêng, cửa sổ thoáng. Gần ĐH Hà Nội và ĐH KHXH&NV, xe buýt 01, 02, 21 đi qua đầu ngõ.',
    electricMode: 'flat',
    electricPrice: 4000,
    waterPrice: 35000,
    serviceFee: 200000,
    paymentDay: 5,
    bankInfo: 'Techcombank 1903 5555 8888 – TRAN VAN HUNG',
    floors: 5,
    perFloor: 2,
    basePrice: 4200000,
    baseArea: 30,
  },
];

const OTHER_OWNER_PROPERTY: PropertySeed = {
  name: 'Nhà trọ Phùng Khoang 25',
  address: 'Số 25, ngõ 72 Phùng Khoang, Trung Văn, Nam Từ Liêm, Hà Nội',
  district: 'Nam Từ Liêm',
  description: 'Khu yên tĩnh gần chợ Phùng Khoang, phù hợp sinh viên ĐH Hà Nội, Học viện An ninh.',
  electricMode: 'flat',
  electricPrice: 3500,
  waterPrice: 20000,
  serviceFee: 80000,
  paymentDay: 5,
  bankInfo: 'BIDV 2151 0000 9999 – LE THI HOA',
  floors: 2,
  perFloor: 3,
  basePrice: 2000000,
  baseArea: 16,
};

const REQUEST_SAMPLES = [
  { title: 'Bình nóng lạnh không lên đèn', category: 'electric', description: 'Từ tối qua bật công tắc bình nóng lạnh không thấy đèn đỏ, nước không nóng. Đã thử bật lại aptomat nhưng không được.' },
  { title: 'Vòi sen nhà tắm bị rỉ nước', category: 'water', description: 'Vòi sen rỉ nước liên tục kể cả khi đã vặn chặt, sợ tốn nước tháng này. Nhờ anh chị cho thợ qua xem giúp.' },
  { title: 'Wifi tầng 3 chập chờn buổi tối', category: 'internet', description: 'Từ khoảng 20h đến 23h wifi tầng 3 rất chậm, hay mất kết nối, học online bị out liên tục.' },
  { title: 'Bản lề cửa tủ quần áo bị gãy', category: 'furniture', description: 'Cánh trái tủ quần áo bị bung bản lề, cửa không đóng được. Em chưa tự sửa vì sợ hỏng thêm.' },
  { title: 'Điều hòa chảy nước xuống tường', category: 'electric', description: 'Dàn lạnh điều hòa nhỏ nước xuống tường và sàn, có vẻ tắc ống thoát nước. Cần vệ sinh điều hòa.' },
  { title: 'Bồn cầu xả nước yếu', category: 'water', description: 'Bồn cầu xả nước rất yếu, phải xả 2–3 lần. Có thể do phao két nước bị lệch.' },
  { title: 'Bóng đèn hành lang tầng 2 bị cháy', category: 'electric', description: 'Đèn hành lang trước phòng tối om từ hôm kia, đi lại buổi tối hơi nguy hiểm.' },
  { title: 'Khóa cửa phòng bị kẹt', category: 'furniture', description: 'Ổ khóa cửa chính phải xoay rất mạnh mới mở được, sợ có ngày bị kẹt không vào phòng được.' },
];

export const seedDatabase = async (uploadDir: string, imageDir: string) => {
  await Promise.all([
    User.deleteMany({}),
    Property.deleteMany({}),
    Room.deleteMany({}),
    Contract.deleteMany({}),
    MeterReading.deleteMany({}),
    Invoice.deleteMany({}),
    MaintenanceRequest.deleteMany({}),
    Lead.deleteMany({}),
  ]);
  await Promise.all([
    User.syncIndexes(),
    Property.syncIndexes(),
    Room.syncIndexes(),
    Contract.syncIndexes(),
    MeterReading.syncIndexes(),
    Invoice.syncIndexes(),
    MaintenanceRequest.syncIndexes(),
    Lead.syncIndexes(),
  ]);

  await fs.mkdir(uploadDir, { recursive: true });
  const photoFiles = (await fs.readdir(imageDir)).filter((f) => f.endsWith('.jpg'));
  for (const file of photoFiles) {
    await fs.copyFile(path.join(imageDir, file), path.join(uploadDir, `seed-${file}`));
  }
  const photo = (id: string) => `/uploads/seed-${id}.jpg`;

  const passwordHash = await bcrypt.hash('123456', 10);

  const owner = await User.create({
    name: 'Trần Văn Hùng',
    email: 'chutro@rentora.vn',
    phone: '0912345678',
    role: 'owner',
    passwordHash,
  });
  const otherOwner = await User.create({
    name: 'Lê Thị Hoa',
    email: 'chutro2@rentora.vn',
    phone: '0987654321',
    role: 'owner',
    passwordHash,
  });

  const now = new Date();
  const thisPeriod = currentPeriod(now);
  const lastClosedPeriod = shiftPeriod(thisPeriod, -2);
  const firstPeriod = shiftPeriod(thisPeriod, -11);

  const usedNames = new Set<string>();
  const makeName = () => {
    for (;;) {
      const name = `${pick(FAMILY)} ${pick(MIDDLE)} ${pick(GIVEN)}`;
      if (!usedNames.has(name)) {
        usedNames.add(name);
        return name;
      }
    }
  };

  let phoneCounter = 3500000;
  const createTenant = async (name: string, createdBy: Types.ObjectId, email?: string) => {
    phoneCounter += between(13, 977);
    return User.create({
      name,
      email: email ?? `${toSlug(name)}.${phoneCounter % 1000}@gmail.com`,
      phone: `09${String(phoneCounter).padStart(8, '0')}`,
      role: 'tenant',
      passwordHash,
      hometown: pick(HOMETOWNS),
      idNumber: `0${between(10, 99)}${between(100000000, 999999999)}`,
      createdBy,
    });
  };

  const demoTenant = await User.create({
    name: 'Nguyễn Thu Hà',
    email: 'nguoithue@rentora.vn',
    phone: '0901234567',
    role: 'tenant',
    passwordHash,
    hometown: 'Nam Định',
    idNumber: '036205001234',
    createdBy: owner._id,
  });

  const stats = { rooms: 0, contracts: 0, readings: 0, invoices: 0 };
  let photoCounter = 0;

  const seedProperty = async (seed: PropertySeed, ownerId: Types.ObjectId, propertyIndex: number) => {
    const property = await Property.create({
      owner: ownerId,
      name: seed.name,
      address: seed.address,
      district: seed.district,
      description: seed.description,
      coverImage: photo(MAIN_PHOTOS[propertyIndex % MAIN_PHOTOS.length]),
      electricMode: seed.electricMode,
      electricPrice: seed.electricPrice,
      waterPrice: seed.waterPrice,
      serviceFee: seed.serviceFee,
      paymentDay: seed.paymentDay,
      bankInfo: seed.bankInfo,
    });

    const rooms = [];
    for (let floor = 1; floor <= seed.floors; floor++) {
      for (let n = 1; n <= seed.perFloor; n++) {
        const area = seed.baseArea + between(-4, 8);
        const price = Math.round((seed.basePrice + (area - seed.baseArea) * 90000 + (floor === 1 ? 150000 : 0)) / 50000) * 50000;
        const amenityCount = between(4, 8);
        const base = ['Vệ sinh khép kín', 'Nóng lạnh', 'Wifi'];
        const extras = pickMany(AMENITIES.filter((a) => !base.includes(a)), amenityCount - 3);
        if (seed.name.includes('Nguyễn Trãi')) extras.push('Thang máy', 'Bếp riêng');
        rooms.push({
          property: property._id,
          owner: ownerId,
          code: `P${floor}0${n}`,
          floor,
          price,
          area,
          maxPeople: area >= 28 ? 4 : area >= 20 ? 3 : 2,
          status: 'vacant',
          images: [
            photo(MAIN_PHOTOS[(photoCounter += 5) % MAIN_PHOTOS.length]),
            photo(MAIN_PHOTOS[(photoCounter + 7) % MAIN_PHOTOS.length]),
            photo(KITCHEN_PHOTOS[(floor + n) % KITCHEN_PHOTOS.length]),
            photo(BATH_PHOTOS[(floor * n) % BATH_PHOTOS.length]),
          ].filter((v, i, arr) => arr.indexOf(v) === i),
          amenities: [...new Set([...base, ...extras])],
          description: pick([
            `Phòng ${area} m² ${floor > 1 ? `tầng ${floor}` : 'tầng trệt'}, cửa sổ lấy sáng tốt, sàn gỗ mới lát năm 2025.`,
            `Phòng rộng ${area} m², có gác để đồ, phù hợp 2 bạn ở ghép. Điện nước tính theo đồng hồ riêng từng phòng.`,
            `Phòng mới sơn lại, kê vừa giường đôi, bàn học và tủ quần áo. Hành lang rộng, phơi đồ trên sân thượng.`,
          ]),
        });
      }
    }
    const created = await Room.insertMany(rooms);
    stats.rooms += created.length;
    return { property, rooms: created };
  };

  const ownerData = [];
  for (const [i, seed] of OWNER_PROPERTIES.entries()) ownerData.push(await seedProperty(seed, owner._id, i));
  const otherData = await seedProperty(OTHER_OWNER_PROPERTY, otherOwner._id, 3);

  const createHistory = async (
    property: (typeof ownerData)[number]['property'],
    room: (typeof ownerData)[number]['rooms'][number],
    tenantId: Types.ObjectId,
    ownerId: Types.ObjectId,
    startPeriod: string,
    endPeriod: string | null,
    unpaidFrom: string | null,
  ) => {
    const [sy, sm] = startPeriod.split('-').map(Number);
    const startDate = new Date(sy, sm - 1, between(1, 10));
    const endDate = new Date(sy + 1, sm - 1, startDate.getDate());
    while (!endPeriod && endDate.getTime() < Date.now() + 40 * 86400000) endDate.setFullYear(endDate.getFullYear() + 1);
    const occupants = between(1, Math.min(room.maxPeople, 3));
    let electric = between(1200, 9800);
    let water = between(80, 900);

    const contract = await Contract.create({
      code: `HD${sy}${String(sm).padStart(2, '0')}-${String(++stats.contracts).padStart(3, '0')}`,
      room: room._id,
      property: property._id,
      owner: ownerId,
      tenant: tenantId,
      startDate,
      endDate,
      rent: room.price,
      deposit: room.price,
      occupants,
      startElectric: electric,
      startWater: water,
      status: endPeriod ? 'ended' : 'active',
      endedAt: endPeriod ? new Date(Number(endPeriod.slice(0, 4)), Number(endPeriod.slice(5)), 0) : null,
      note: endPeriod ? 'Người thuê chuyển đi, đã trả cọc' : '',
    });

    let period = startPeriod < firstPeriod ? firstPeriod : startPeriod;
    if (startPeriod < firstPeriod) {
      electric += between(400, 1500);
      water += between(20, 60);
    }
    const lastPeriod = endPeriod ?? lastClosedPeriod;
    while (period <= lastPeriod) {
      const electricUsed = Math.round(between(55, 150) * occupants ** 0.55 * seasonFactor(period));
      const waterUsed = Math.max(2, Math.round(between(2, 4) * occupants * (0.9 + rand() * 0.3)));
      const reading = await MeterReading.create({
        room: room._id,
        property: property._id,
        owner: ownerId,
        contract: contract._id,
        period,
        electricOld: electric,
        electricNew: electric + electricUsed,
        waterOld: water,
        waterNew: water + waterUsed,
        recordedAt: new Date(Number(period.slice(0, 4)), Number(period.slice(5)) - 1, 28),
      });
      stats.readings++;

      const bill = buildInvoiceLines({
        rent: contract.rent,
        electricOld: electric,
        electricNew: electric + electricUsed,
        waterOld: water,
        waterNew: water + waterUsed,
        electricMode: property.electricMode as 'flat' | 'tiered',
        electricPrice: property.electricPrice,
        waterPrice: property.waterPrice,
        serviceFee: property.serviceFee,
        occupants,
      });
      const dueDate = dueDateFor(period, property.paymentDay);
      const unpaid = unpaidFrom !== null && period >= unpaidFrom;
      const issued = new Date(Number(period.slice(0, 4)), Number(period.slice(5)), 1, 9);
      await Invoice.create({
        code: `HD-${period.replace('-', '')}-${String(property._id).slice(-4).toUpperCase()}-${room.code}`,
        room: room._id,
        property: property._id,
        owner: ownerId,
        tenant: tenantId,
        contract: contract._id,
        reading: reading._id,
        period,
        ...bill,
        dueDate,
        status: unpaid ? 'unpaid' : 'paid',
        paidAt: unpaid ? null : new Date(dueDate.getTime() - between(0, 5) * 86400000),
        paymentMethod: unpaid ? null : rand() > 0.35 ? 'transfer' : 'cash',
        createdAt: issued,
        remindedAt: unpaid && rand() > 0.5 ? new Date(dueDate.getTime() + 2 * 86400000) : null,
        reminderCount: 0,
      });
      stats.invoices++;

      electric += electricUsed;
      water += waterUsed;
      period = shiftPeriod(period, 1);
    }
    return contract;
  };

  const allOwnerRooms = ownerData.flatMap(({ property, rooms }) => rooms.map((room) => ({ property, room })));
  const vacantPlan = new Set(['P103', 'P302', 'P404']);
  const maintenancePlan = new Set(['P204']);
  const activeContracts: { contract: Awaited<ReturnType<typeof createHistory>>; propertyId: Types.ObjectId; roomId: Types.ObjectId; tenantId: Types.ObjectId }[] = [];

  for (const [index, { property, room }] of allOwnerRooms.entries()) {
    const key = `${property.name}|${room.code}`;
    const isDemoRoom = property.name === 'Nhà trọ Mộ Lao 18' && room.code === 'P201';
    const leaveVacant =
      (property.name === 'Nhà trọ Mộ Lao 18' && vacantPlan.has(room.code)) ||
      (property.name === 'Trọ Văn Quán Xanh' && ['P104', 'P303'].includes(room.code)) ||
      (property.name === 'Căn hộ mini Nguyễn Trãi 430' && ['P502', 'P301'].includes(room.code));
    const underRepair =
      (property.name === 'Trọ Văn Quán Xanh' && maintenancePlan.has(room.code)) ||
      (property.name === 'Nhà trọ Mộ Lao 18' && room.code === 'P304');

    if (leaveVacant || underRepair) {
      if (index % 2 === 0) {
        const pastTenant = await createTenant(makeName(), owner._id);
        await createHistory(property, room, pastTenant._id, owner._id, shiftPeriod(firstPeriod, -between(2, 8)), shiftPeriod(thisPeriod, -between(3, 6)), null);
      }
      if (underRepair) await Room.updateOne({ _id: room._id }, { status: 'maintenance' });
      continue;
    }

    const tenant = isDemoRoom ? demoTenant : await createTenant(makeName(), owner._id);
    const startOffset = isDemoRoom ? 9 : between(2, 20);
    let unpaidFrom: string | null = null;
    if (isDemoRoom) unpaidFrom = lastClosedPeriod;
    else if (index % 5 === 1) unpaidFrom = lastClosedPeriod;
    else if (index % 11 === 3) unpaidFrom = shiftPeriod(lastClosedPeriod, -1);

    const contract = await createHistory(
      property,
      room,
      tenant._id,
      owner._id,
      shiftPeriod(thisPeriod, -startOffset),
      null,
      unpaidFrom,
    );
    if (index % 6 === 4) {
      await Contract.updateOne({ _id: contract._id }, { endDate: new Date(now.getTime() + between(5, 25) * 86400000) });
    }
    await Room.updateOne({ _id: room._id }, { status: 'occupied' });
    activeContracts.push({ contract, propertyId: property._id, roomId: room._id, tenantId: tenant._id });
    void key;
  }

  for (const { property, room } of otherData.rooms.map((room) => ({ property: otherData.property, room }))) {
    if (room.code === 'P103') continue;
    const tenant = await createTenant(makeName(), otherOwner._id);
    await createHistory(property, room, tenant._id, otherOwner._id, shiftPeriod(thisPeriod, -between(3, 12)), null, null);
    await Room.updateOne({ _id: room._id }, { status: 'occupied' });
  }

  const demoContract = activeContracts.find((c) => String(c.tenantId) === String(demoTenant._id))!;
  const requestTargets = [demoContract, ...pickMany(activeContracts.filter((c) => c !== demoContract), 7)];
  const statusPlan = ['done', 'in_progress', 'new', 'new', 'in_progress', 'done', 'new', 'done'] as const;
  for (const [i, target] of requestTargets.entries()) {
    const sample = REQUEST_SAMPLES[i];
    const status = statusPlan[i];
    const created = new Date(now.getTime() - between(1, 20) * 86400000 - i * 3600000);
    const history: { status: string; note: string; by: Types.ObjectId; at: Date }[] = [
      { status: 'new', note: 'Người thuê gửi yêu cầu', by: target.tenantId, at: created },
    ];
    if (status !== 'new') {
      history.push({ status: 'in_progress', note: 'Đã gọi thợ, hẹn chiều mai qua kiểm tra', by: owner._id, at: new Date(created.getTime() + 5 * 3600000) });
    }
    if (status === 'done') {
      history.push({ status: 'done', note: 'Thợ đã sửa xong, người thuê đã kiểm tra', by: owner._id, at: new Date(created.getTime() + 30 * 3600000) });
    }
    await MaintenanceRequest.create({
      room: target.roomId,
      property: target.propertyId,
      owner: owner._id,
      tenant: target.tenantId,
      title: sample.title,
      description: sample.description,
      category: sample.category,
      images: i % 3 === 0 ? [photo(BATH_PHOTOS[i % BATH_PHOTOS.length])] : [],
      status,
      history,
      createdAt: created,
    });
  }

  const vacantRooms = await Room.find({ owner: owner._id, status: 'vacant' }).lean();
  const leadSamples = [
    { name: 'Phạm Minh Đức', phone: '0978112233', message: 'Em là sinh viên năm nhất PTIT, muốn xem phòng cuối tuần này được không ạ?' },
    { name: 'Hoàng Thị Mai', phone: '0915667788', message: 'Phòng còn không chị? Em ở 2 người, có cho nuôi mèo không ạ?' },
    { name: 'Vũ Quang Huy', phone: '0868990011', message: 'Cho em hỏi giá điện tính thế nào và có chỗ để xe máy điện không.' },
    { name: 'Đỗ Ngọc Ánh', phone: '0336445566', message: 'Em muốn thuê từ đầu tháng sau, ký hợp đồng 6 tháng được không ạ?' },
    { name: 'Bùi Gia Bảo', phone: '0389223344', message: '' },
  ];
  for (const [i, lead] of leadSamples.entries()) {
    const room = vacantRooms[i % vacantRooms.length];
    if (!room) break;
    await Lead.create({
      ...lead,
      room: room._id,
      property: room.property,
      owner: owner._id,
      status: i < 3 ? 'new' : i === 3 ? 'contacted' : 'closed',
      visitDate: i % 2 === 0 ? new Date(now.getTime() + (i + 1) * 86400000) : null,
      createdAt: new Date(now.getTime() - i * 9 * 3600000),
    });
  }

  return {
    ...stats,
    tenants: await User.countDocuments({ role: 'tenant' }),
    accounts: [
      { role: 'Chủ trọ', email: 'chutro@rentora.vn', password: '123456' },
      { role: 'Chủ trọ khác', email: 'chutro2@rentora.vn', password: '123456' },
      { role: 'Người thuê', email: 'nguoithue@rentora.vn', password: '123456' },
    ],
  };
};
