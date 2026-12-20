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

const makeRng = (start: number) => {
  let seed = start;
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
// Hai chuỗi ngẫu nhiên tách biệt: layoutRand dựng dãy trọ và phòng nên số dãy, số phòng, giá luôn cố định;
// rand sinh lịch sử thuê và hóa đơn, phần này phụ thuộc ngày chạy seed.
let rand = makeRng(20261204);
let layoutRand = makeRng(20261214);
const between = (min: number, max: number, r = rand) => Math.floor(r() * (max - min + 1)) + min;
const pick = <T>(list: T[], r = rand) => list[Math.floor(r() * list.length)];
const pickMany = <T>(list: T[], count: number, r = rand) => [...list].sort(() => r() - 0.5).slice(0, count);
const L = () => layoutRand;

type Tier = 'tro' | 'ccmn' | 'chdv';

// Khung giá đã chốt cho từng loại: trọ 2–3,5 tr, chung cư mini 3,5–5,5 tr, căn hộ dịch vụ 6–10 tr.
const PRICE_BAND: Record<Tier, [number, number]> = { tro: [2000000, 3500000], ccmn: [3500000, 5500000], chdv: [6000000, 10000000] };

const PHOTOS: Record<Tier, { main: string[]; kitchen: string[]; bath: string[] }> = {
  tro: { main: ['p02', 'p22', 'p03', 'p23', 'p05', 'p24', 'p10', 'p25'], kitchen: [], bath: ['p17'] },
  ccmn: { main: ['p04', 'p06', 'p09', 'p01', 'p20'], kitchen: ['p13', 'p11'], bath: ['p16', 'p19', 'p17'] },
  chdv: { main: ['p07', 'p08', 'p12', 'p21'], kitchen: ['p14', 'p15'], bath: ['p18', 'p16'] },
};
const BATH_PHOTOS = ['p16', 'p17', 'p18', 'p19'];

const ROOM_TEXT: Record<Tier, ((area: number, floor: number) => string)[]> = {
  tro: [
    (area, floor) => `Phòng ${area} m² ${floor > 1 ? `tầng ${floor}` : 'tầng trệt'}, cửa sổ lấy sáng, vệ sinh khép kín trong phòng.`,
    (area) => `Phòng ${area} m², có gác để đồ, hợp 2 bạn ở ghép. Điện nước tính theo đồng hồ riêng từng phòng.`,
    () => 'Phòng mới sơn lại, kê vừa giường đôi, bàn học và tủ quần áo. Phơi đồ trên sân thượng.',
  ],
  ccmn: [
    (area) => `Căn ${area} m² có bếp riêng, tủ lạnh, giường và tủ quần áo, dọn vào ở ngay.`,
    (area, floor) => `Căn ${area} m² tầng ${floor}, cửa sổ thoáng, có thang máy và máy giặt chung.`,
    () => 'Căn studio mới hoàn thiện, bếp từ, khóa vân tay riêng từng căn.',
  ],
  chdv: [
    (area) => `Căn hộ ${area} m² đủ đồ: sofa, bếp, máy giặt, dọn phòng hai lần một tuần.`,
    (area, floor) => `Căn hộ ${area} m² tầng ${floor}, ban công, điện nước tính theo giá nhà nước.`,
    () => 'Căn hộ một phòng ngủ, nội thất gỗ, có lễ tân và nhận giữ đồ.',
  ],
};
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
  nearSchools: { name: string; distance: number }[];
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
  vacant: string[];
  repair: string[];
  extras?: string[];
  demoRoom?: string;
  tier?: Tier;
}

const OWNER_PROPERTIES: PropertySeed[] = [
  {
    name: 'Nhà trọ Xuân Thủy 165',
    address: 'Số 14, ngõ 165 Xuân Thủy, Cầu Giấy, Hà Nội',
    district: 'Cầu Giấy',
    nearSchools: [
      { name: 'Đại học Quốc gia Hà Nội', distance: 400 },
      { name: 'Đại học Sư phạm Hà Nội', distance: 700 },
      { name: 'Đại học Thương mại', distance: 1600 },
    ],
    description:
      'Đi bộ 5 phút ra Đại học Quốc gia và Đại học Sư phạm. Có camera, khóa vân tay cổng chính, nhà xe rộng cho cả xe điện. Chủ nhà ở tầng 1, sửa đồ nhanh.',
    electricMode: 'flat',
    electricPrice: 3800,
    waterPrice: 25000,
    serviceFee: 100000,
    paymentDay: 5,
    bankInfo: 'Vietcombank 0011 0045 67890 – TRAN VAN HUNG',
    floors: 4,
    perFloor: 4,
    basePrice: 3000000,
    baseArea: 20,
    vacant: ['P103', 'P302', 'P404'],
    repair: ['P304'],
    demoRoom: 'P201',
  },
  {
    name: 'Nhà trọ Chùa Láng 46',
    address: 'Số 9, ngõ 46 Chùa Láng, Đống Đa, Hà Nội',
    district: 'Đống Đa',
    nearSchools: [
      { name: 'Đại học Ngoại thương', distance: 300 },
      { name: 'Học viện Ngoại giao', distance: 450 },
      { name: 'Đại học Giao thông Vận tải', distance: 1200 },
    ],
    description:
      'Ngõ ô tô vào tận cửa, gần Đại học Ngoại thương và chợ Láng. Tiền điện tính theo bậc thang EVN như hộ gia đình, phòng tiết kiệm điện thì trả ít hơn.',
    electricMode: 'tiered',
    electricPrice: 3500,
    waterPrice: 30000,
    serviceFee: 150000,
    paymentDay: 10,
    bankInfo: 'MB Bank 0868 123 456 – TRAN VAN HUNG',
    floors: 3,
    perFloor: 4,
    basePrice: 3300000,
    baseArea: 24,
    vacant: ['P104', 'P303'],
    repair: ['P204'],
  },
  {
    name: 'Căn hộ mini Tạ Quang Bửu',
    address: 'Số 30, ngõ 40 Tạ Quang Bửu, Hai Bà Trưng, Hà Nội',
    district: 'Hai Bà Trưng',
    nearSchools: [
      { name: 'Đại học Bách khoa Hà Nội', distance: 250 },
      { name: 'Đại học Xây dựng Hà Nội', distance: 900 },
      { name: 'Đại học Kinh tế Quốc dân', distance: 1100 },
    ],
    description:
      'Căn hộ mini có thang máy, bếp riêng, cửa sổ thoáng. Sát Đại học Bách khoa, đầu ngõ có điểm dừng xe buýt.',
    electricMode: 'flat',
    electricPrice: 4000,
    waterPrice: 35000,
    serviceFee: 200000,
    paymentDay: 5,
    bankInfo: 'Techcombank 1903 5555 8888 – TRAN VAN HUNG',
    floors: 5,
    perFloor: 2,
    basePrice: 4500000,
    baseArea: 30,
    vacant: ['P502', 'P301'],
    repair: [],
    extras: ['Thang máy', 'Bếp riêng'],
    tier: 'ccmn',
  },
  {
    name: 'Nhà trọ Định Công 99',
    address: 'Số 18, ngõ 99 Định Công Hạ, Hoàng Mai, Hà Nội',
    district: 'Hoàng Mai',
    nearSchools: [
      { name: 'Đại học Thăng Long', distance: 1500 },
      { name: 'Đại học Kinh tế Quốc dân', distance: 3500 },
    ],
    description:
      'Giá mềm hơn các quận trung tâm, ngõ rộng, sân thượng phơi đồ chung. Mỗi tầng có bình chữa cháy và lối thoát hiểm ra ban công.',
    electricMode: 'flat',
    electricPrice: 3500,
    waterPrice: 25000,
    serviceFee: 80000,
    paymentDay: 5,
    bankInfo: 'Vietcombank 0011 0045 67890 – TRAN VAN HUNG',
    floors: 3,
    perFloor: 3,
    basePrice: 2300000,
    baseArea: 18,
    vacant: ['P102', 'P303'],
    repair: [],
  },
];

const OTHER_OWNER_PROPERTIES: PropertySeed[] = [
  {
    name: 'Nhà trọ Văn Quán 25',
    address: 'Số 25, ngõ 19 Văn Quán, Hà Đông, Hà Nội',
    district: 'Hà Đông',
    nearSchools: [
      { name: 'Học viện Công nghệ Bưu chính Viễn thông', distance: 1000 },
      { name: 'Đại học Kiến trúc Hà Nội', distance: 1300 },
    ],
    description: 'Khu yên tĩnh gần hồ Văn Quán và chợ, ngõ có bảo vệ trực đêm.',
    electricMode: 'flat',
    electricPrice: 3500,
    waterPrice: 20000,
    serviceFee: 80000,
    paymentDay: 5,
    bankInfo: 'BIDV 2151 0000 9999 – LE THI HOA',
    floors: 2,
    perFloor: 3,
    basePrice: 2400000,
    baseArea: 16,
    vacant: ['P103'],
    repair: [],
  },
  {
    name: 'Nhà trọ Đức Thắng 18',
    address: 'Số 18, ngõ 6 Đức Thắng, Bắc Từ Liêm, Hà Nội',
    district: 'Bắc Từ Liêm',
    nearSchools: [
      { name: 'Đại học Mỏ - Địa chất', distance: 600 },
      { name: 'Học viện Tài chính', distance: 750 },
    ],
    description: 'Giá mềm, ngõ rộng có sân để xe, gần chợ Đức Thắng. Mỗi phòng có gác xép để đồ.',
    electricMode: 'flat',
    electricPrice: 3500,
    waterPrice: 20000,
    serviceFee: 50000,
    paymentDay: 5,
    bankInfo: 'BIDV 2151 0000 9999 – LE THI HOA',
    floors: 2,
    perFloor: 3,
    basePrice: 2200000,
    baseArea: 18,
    vacant: ['P102', 'P203'],
    repair: [],
  },
];

const S = {
  vnu: 'Đại học Quốc gia Hà Nội',
  hnue: 'Đại học Sư phạm Hà Nội',
  tmu: 'Đại học Thương mại',
  ajc: 'Học viện Báo chí và Tuyên truyền',
  ftu: 'Đại học Ngoại thương',
  utc: 'Đại học Giao thông Vận tải',
  wru: 'Đại học Thủy lợi',
  hmu: 'Đại học Y Hà Nội',
  hlu: 'Đại học Luật Hà Nội',
  ba: 'Học viện Ngân hàng',
  hust: 'Đại học Bách khoa Hà Nội',
  neu: 'Đại học Kinh tế Quốc dân',
  huce: 'Đại học Xây dựng Hà Nội',
  tlu: 'Đại học Thăng Long',
  hus: 'Đại học Khoa học Tự nhiên',
  hau: 'Đại học Kiến trúc Hà Nội',
  ptit: 'Học viện Công nghệ Bưu chính Viễn thông',
  pka: 'Đại học Phenikaa',
  hanu: 'Đại học Hà Nội',
  humg: 'Đại học Mỏ - Địa chất',
  haui: 'Đại học Công nghiệp Hà Nội',
  aof: 'Học viện Tài chính',
};

type ExtraRow = [district: string, tier: Tier, name: string, address: string, schools: [keyof typeof S, number][], note: string];

const EXTRA_PROPERTIES: ExtraRow[] = [
  ['Cầu Giấy', 'ccmn', 'Chung cư mini 68 Trần Quốc Hoàn', 'Số 68 Trần Quốc Hoàn, Cầu Giấy, Hà Nội', [['hnue', 500], ['vnu', 900]], 'Tòa 6 tầng có thang máy, ngay sau Đại học Sư phạm.'],
  ['Cầu Giấy', 'tro', 'Nhà trọ ngõ 136 Cầu Giấy', 'Số 21, ngõ 136 Cầu Giấy, Cầu Giấy, Hà Nội', [['vnu', 1200], ['ajc', 1500]], 'Ngõ sâu, yên tĩnh, đi bộ ra đường Cầu Giấy 3 phút.'],
  ['Cầu Giấy', 'tro', 'Nhà trọ Dịch Vọng Hậu 41', 'Số 9, ngõ 41 Dịch Vọng Hậu, Cầu Giấy, Hà Nội', [['ajc', 800], ['vnu', 1000]], 'Chủ nhà ở tầng 1, khóa cổng lúc 23 giờ, có camera hành lang.'],
  ['Cầu Giấy', 'ccmn', 'Chung cư mini Nguyễn Khánh Toàn', 'Số 30, ngõ 72 Nguyễn Khánh Toàn, Cầu Giấy, Hà Nội', [['ajc', 700]], 'Phòng có ban công, bếp riêng, máy giặt chung trên tầng thượng.'],
  ['Cầu Giấy', 'tro', 'Nhà trọ Hồ Tùng Mậu 79', 'Số 12, ngõ 79 Hồ Tùng Mậu, Cầu Giấy, Hà Nội', [['tmu', 400]], 'Sát Đại học Thương mại, đầu ngõ nhiều quán cơm sinh viên.'],

  ['Đống Đa', 'tro', 'Nhà trọ Tây Sơn 167', 'Số 25, ngõ 167 Tây Sơn, Đống Đa, Hà Nội', [['wru', 350]], 'Đi bộ sang Đại học Thủy lợi, gần chợ Khương Thượng.'],
  ['Đống Đa', 'ccmn', 'Chung cư mini Tôn Thất Tùng', 'Số 12, ngõ 4 Tôn Thất Tùng, Đống Đa, Hà Nội', [['hmu', 300], ['wru', 1100]], 'Nhiều phòng cho sinh viên Y thuê, yên tĩnh để học, có thang máy.'],
  ['Đống Đa', 'tro', 'Nhà trọ Chùa Bộc 36', 'Số 8, ngõ 36 Chùa Bộc, Đống Đa, Hà Nội', [['ba', 300], ['wru', 900]], 'Ngõ rộng, xe máy đi hai chiều, phơi đồ trên sân thượng.'],
  ['Đống Đa', 'ccmn', 'Chung cư mini Nguyễn Chí Thanh', 'Số 15, ngõ 260 Nguyễn Chí Thanh, Đống Đa, Hà Nội', [['hlu', 400], ['utc', 1000]], 'Gần Đại học Luật, có thang máy và chỗ để xe dưới tầng hầm.'],
  ['Đống Đa', 'tro', 'Nhà trọ Láng Thượng 1194', 'Số 14, ngõ 1194 đường Láng, Đống Đa, Hà Nội', [['utc', 500], ['ftu', 900]], 'Giá mềm so với khu đường Láng, chủ nhà sửa đồ nhanh.'],

  ['Hai Bà Trưng', 'tro', 'Nhà trọ Lê Thanh Nghị 40', 'Số 6, ngõ 40 Lê Thanh Nghị, Hai Bà Trưng, Hà Nội', [['hust', 400], ['neu', 600], ['huce', 700]], 'Phòng nhỏ giá mềm, phần lớn người thuê là sinh viên Bách khoa.'],
  ['Hai Bà Trưng', 'ccmn', 'Chung cư mini Trần Đại Nghĩa', 'Số 22, ngõ 15 Trần Đại Nghĩa, Hai Bà Trưng, Hà Nội', [['neu', 500], ['hust', 700]], 'Tòa xây năm 2023, thang máy, khóa vân tay từng phòng.'],
  ['Hai Bà Trưng', 'tro', 'Nhà trọ Bạch Mai 285', 'Số 3, ngõ 285 Bạch Mai, Hai Bà Trưng, Hà Nội', [['hust', 1200]], 'Gần chợ Mơ, nhiều tuyến xe buýt chạy qua.'],
  ['Hai Bà Trưng', 'chdv', 'Căn hộ dịch vụ Lò Đúc', 'Số 41 Lò Đúc, Hai Bà Trưng, Hà Nội', [], 'Căn hộ đủ đồ, đi bộ ra hồ Hoàn Kiếm khoảng 15 phút.'],
  ['Hai Bà Trưng', 'tro', 'Nhà trọ Minh Khai 105', 'Số 9, ngõ 105 Minh Khai, Hai Bà Trưng, Hà Nội', [], 'Gần Times City, có nhà xe riêng và bảo vệ ban đêm.'],

  ['Hoàng Mai', 'tro', 'Nhà trọ Kim Giang 10', 'Số 10, ngõ 1 Kim Giang, Hoàng Mai, Hà Nội', [], 'Giá mềm, hợp người đi làm ở Thanh Xuân và Hoàng Mai.'],
  ['Hoàng Mai', 'ccmn', 'Chung cư mini Nghiêm Xuân Yêm', 'Số 16, ngõ 52 Nghiêm Xuân Yêm, Hoàng Mai, Hà Nội', [['tlu', 450]], 'Sát Đại học Thăng Long, có thang máy và chỗ sạc xe điện.'],
  ['Hoàng Mai', 'tro', 'Nhà trọ Tân Mai 25', 'Số 15, ngõ 25 Tân Mai, Hoàng Mai, Hà Nội', [['huce', 2000]], 'Khu dân cư lâu năm, gần chợ Tân Mai, đi xe ra Giải Phóng 5 phút.'],
  ['Hoàng Mai', 'ccmn', 'Chung cư mini Linh Đàm', 'Số 8, ngõ 2 Nguyễn Hữu Thọ, Hoàng Mai, Hà Nội', [['tlu', 1800]], 'Nhìn ra hồ Linh Đàm, buổi tối có đường đi bộ quanh hồ.'],
  ['Hoàng Mai', 'tro', 'Nhà trọ Trương Định 192', 'Số 4, ngõ 192 Trương Định, Hoàng Mai, Hà Nội', [], 'Chủ nhà ở cùng tòa, giờ giấc tự do, có máy giặt chung.'],

  ['Hà Đông', 'tro', 'Nhà trọ Mộ Lao 18', 'Số 7, ngõ 18 Mộ Lao, Hà Đông, Hà Nội', [['ptit', 600], ['hau', 1500]], 'Cách cổng Học viện Bưu chính khoảng 600 m, khóa vân tay cổng chính.'],
  ['Hà Đông', 'ccmn', 'Chung cư mini Trần Phú 72', 'Số 22, ngõ 72 Trần Phú, Hà Đông, Hà Nội', [['ptit', 500]], 'Thang máy, phòng có cửa sổ lớn, đầu ngõ có điểm dừng xe buýt.'],
  ['Hà Đông', 'tro', 'Nhà trọ Văn Phú', 'Số 8, ngõ 3 Văn Phú, Hà Đông, Hà Nội', [['ptit', 2200]], 'Khu đô thị mới, đường rộng, gần công viên.'],
  ['Hà Đông', 'tro', 'Nhà trọ Yên Nghĩa 12', 'Số 12, ngõ 4 Yên Nghĩa, Hà Đông, Hà Nội', [['pka', 700]], 'Sát Đại học Phenikaa, giá thấp, nhà xe rộng.'],
  ['Hà Đông', 'ccmn', 'Chung cư mini Hà Cầu', 'Số 30, ngõ 3 Hà Cầu, Hà Đông, Hà Nội', [], 'Gần tuyến tàu điện Cát Linh – Hà Đông, vào trung tâm không lo tắc đường.'],

  ['Bắc Từ Liêm', 'tro', 'Nhà trọ Cổ Nhuế 2', 'Số 15, ngõ 2 Cổ Nhuế, Bắc Từ Liêm, Hà Nội', [['humg', 900], ['aof', 1200]], 'Khu trọ sinh viên, đồ ăn rẻ, nhiều tiệm photo.'],
  ['Bắc Từ Liêm', 'ccmn', 'Chung cư mini Phạm Văn Đồng', 'Số 20, ngõ 68 Phạm Văn Đồng, Bắc Từ Liêm, Hà Nội', [['humg', 1500]], 'Phía sau đường Phạm Văn Đồng, có thang máy, gần siêu thị.'],
  ['Bắc Từ Liêm', 'tro', 'Nhà trọ Cầu Diễn 81', 'Số 9, ngõ 81 Cầu Diễn, Bắc Từ Liêm, Hà Nội', [['haui', 400]], 'Đi bộ sang Đại học Công nghiệp, quanh khu nhiều quán ăn sinh viên.'],
  ['Bắc Từ Liêm', 'tro', 'Nhà trọ Xuân Đỉnh 40', 'Số 14, ngõ 40 Xuân Đỉnh, Bắc Từ Liêm, Hà Nội', [], 'Ngõ yên tĩnh, có sân để xe, gần chợ Xuân Đỉnh.'],
  ['Bắc Từ Liêm', 'ccmn', 'Chung cư mini Phú Diễn', 'Số 6, ngõ 15 Phú Diễn, Bắc Từ Liêm, Hà Nội', [['haui', 1300]], 'Tòa mới, phòng có bếp riêng, máy giặt chung ở tầng thượng.'],

  ['Thanh Xuân', 'tro', 'Nhà trọ Khương Đình 214', 'Số 30, ngõ 214 Khương Đình, Thanh Xuân, Hà Nội', [['hus', 1500]], 'Giá mềm, gần chợ Khương Đình, đi bộ ra Nguyễn Trãi 5 phút.'],
  ['Thanh Xuân', 'ccmn', 'Chung cư mini Vũ Trọng Phụng', 'Số 12, ngõ 172 Vũ Trọng Phụng, Thanh Xuân, Hà Nội', [['hus', 700]], 'Thang máy, bếp riêng, gần Royal City.'],
  ['Thanh Xuân', 'tro', 'Nhà trọ Nguyễn Tuân 130', 'Số 18, ngõ 130 Nguyễn Tuân, Thanh Xuân, Hà Nội', [['hus', 1000]], 'Phòng có cửa sổ, chủ nhà làm giúp đăng ký tạm trú.'],
  ['Thanh Xuân', 'chdv', 'Căn hộ dịch vụ Lê Văn Lương', 'Số 50 Lê Văn Lương, Thanh Xuân, Hà Nội', [], 'Căn hộ đủ đồ cho người đi làm, có dọn phòng và lễ tân.'],
  ['Thanh Xuân', 'tro', 'Nhà trọ Hoàng Văn Thái 44', 'Số 6, ngõ 44 Hoàng Văn Thái, Thanh Xuân, Hà Nội', [], 'Gần chợ Khương Mai, nhà xe có camera.'],
  ['Thanh Xuân', 'ccmn', 'Chung cư mini Khương Hạ', 'Số 9, ngõ 102 Khương Hạ, Thanh Xuân, Hà Nội', [['hus', 1300]], 'Thang máy, phòng mới sơn, có chỗ để xe điện riêng.'],

  ['Nam Từ Liêm', 'tro', 'Nhà trọ Phùng Khoang 25', 'Số 25, ngõ 72 Phùng Khoang, Nam Từ Liêm, Hà Nội', [['hanu', 900], ['hau', 1500]], 'Khu yên tĩnh gần chợ Phùng Khoang.'],
  ['Nam Từ Liêm', 'ccmn', 'Chung cư mini Mỹ Đình', 'Số 18, ngõ 1 Lê Đức Thọ, Nam Từ Liêm, Hà Nội', [], 'Gần sân vận động Mỹ Đình và bến xe Mỹ Đình.'],
  ['Nam Từ Liêm', 'tro', 'Nhà trọ Trung Văn 66', 'Số 12, ngõ 66 Trung Văn, Nam Từ Liêm, Hà Nội', [['hanu', 1500]], 'Giá mềm, gần các khu chung cư Trung Văn, nhiều quán ăn.'],
  ['Nam Từ Liêm', 'chdv', 'Căn hộ dịch vụ Mễ Trì', 'Số 8, ngõ 20 Mễ Trì Hạ, Nam Từ Liêm, Hà Nội', [], 'Căn hộ đủ đồ, gần Keangnam và các tòa văn phòng đường Phạm Hùng.'],
  ['Nam Từ Liêm', 'tro', 'Nhà trọ Đại Mỗ 24', 'Số 5, ngõ 24 Đại Mỗ, Nam Từ Liêm, Hà Nội', [], 'Khu dân cư yên tĩnh, phòng rộng, giá thấp hơn khu Mỹ Đình.'],
  ['Nam Từ Liêm', 'ccmn', 'Chung cư mini Hàm Nghi', 'Số 10, ngõ 4 Hàm Nghi, Nam Từ Liêm, Hà Nội', [['tmu', 1500]], 'Tòa mới, khóa vân tay, gần nhiều văn phòng ở Hàm Nghi.'],

  ['Ba Đình', 'tro', 'Nhà trọ Đội Cấn 225', 'Số 14, ngõ 225 Đội Cấn, Ba Đình, Hà Nội', [], 'Ngõ nhỏ yên tĩnh, gần chợ Ngọc Hà.'],
  ['Ba Đình', 'ccmn', 'Chung cư mini Kim Mã', 'Số 8, ngõ 79 Kim Mã, Ba Đình, Hà Nội', [], 'Thang máy, gần bến xe buýt Kim Mã, đi Cầu Giấy hay Hoàn Kiếm đều tiện.'],
  ['Ba Đình', 'chdv', 'Căn hộ dịch vụ Liễu Giai', 'Số 26 Liễu Giai, Ba Đình, Hà Nội', [], 'Căn hộ đủ đồ, dọn phòng hằng tuần, gần Lotte Center.'],
  ['Ba Đình', 'tro', 'Nhà trọ Ngọc Khánh 37', 'Số 12, ngõ 37 Ngọc Khánh, Ba Đình, Hà Nội', [], 'Gần hồ Ngọc Khánh, đi bộ ra Giảng Võ 5 phút.'],
  ['Ba Đình', 'ccmn', 'Chung cư mini Vĩnh Phúc', 'Số 6, ngõ 12 Vĩnh Phúc, Ba Đình, Hà Nội', [], 'Giá dễ chịu so với Ba Đình, ra đường Hoàng Hoa Thám chỉ vài phút.'],

  ['Hoàn Kiếm', 'chdv', 'Căn hộ dịch vụ Hàng Bông', 'Số 40 Hàng Bông, Hoàn Kiếm, Hà Nội', [], 'Ngay phố cổ, căn hộ nhỏ đủ đồ, đi bộ ra hồ Hoàn Kiếm 5 phút.'],
  ['Hoàn Kiếm', 'chdv', 'Căn hộ dịch vụ Lý Thường Kiệt', 'Số 50 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội', [], 'Phố yên tĩnh nhiều cây, có thang máy và lễ tân.'],
  ['Hoàn Kiếm', 'tro', 'Nhà trọ Phùng Hưng', 'Số 30, ngõ 2 Phùng Hưng, Hoàn Kiếm, Hà Nội', [], 'Phòng nhỏ trong nhà phố cũ, giá mềm so với khu phố cổ.'],
  ['Hoàn Kiếm', 'ccmn', 'Chung cư mini Trần Hưng Đạo', 'Số 12, ngõ 82 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội', [], 'Thang máy, gần ga Hà Nội, xe buýt đi các hướng đều tiện.'],
  ['Hoàn Kiếm', 'tro', 'Nhà trọ Hàng Chiếu', 'Số 18 Hàng Chiếu, Hoàn Kiếm, Hà Nội', [], 'Phòng trong nhà ống phố cổ, chủ nhà ở tầng dưới, đi chợ Đồng Xuân 3 phút.'],

  ['Tây Hồ', 'chdv', 'Căn hộ dịch vụ Tô Ngọc Vân', 'Số 30 Tô Ngọc Vân, Tây Hồ, Hà Nội', [], 'Căn hộ đủ đồ cho người đi làm, gần hồ Tây.'],
  ['Tây Hồ', 'chdv', 'Căn hộ dịch vụ Xuân Diệu', 'Số 15 Xuân Diệu, Tây Hồ, Hà Nội', [], 'Có ban công nhìn hồ Tây, dọn phòng hai lần một tuần.'],
  ['Tây Hồ', 'tro', 'Nhà trọ Xuân La 31', 'Số 23, ngõ 31 Xuân La, Tây Hồ, Hà Nội', [], 'Giá mềm so với khu hồ Tây, gần chợ Xuân La.'],
  ['Tây Hồ', 'ccmn', 'Chung cư mini Lạc Long Quân', 'Số 12, ngõ 603 Lạc Long Quân, Tây Hồ, Hà Nội', [], 'Thang máy, gần chợ Bưởi, đi Cầu Giấy hay hồ Tây đều gần.'],
  ['Tây Hồ', 'tro', 'Nhà trọ Âu Cơ 199', 'Số 9, ngõ 199 Âu Cơ, Tây Hồ, Hà Nội', [], 'Gần chợ hoa Quảng Bá, sáng sớm đi bộ ra hồ Tây.'],

  ['Long Biên', 'tro', 'Nhà trọ Ngọc Lâm 67', 'Số 12, ngõ 67 Ngọc Lâm, Long Biên, Hà Nội', [], 'Qua cầu Chương Dương là tới phố cổ, giá mềm hơn bên kia sông.'],
  ['Long Biên', 'ccmn', 'Chung cư mini Nguyễn Văn Cừ', 'Số 20, ngõ 279 Nguyễn Văn Cừ, Long Biên, Hà Nội', [], 'Tòa mới, đường Nguyễn Văn Cừ có nhiều tuyến xe buýt qua cầu Chương Dương.'],
  ['Long Biên', 'tro', 'Nhà trọ Bồ Đề 42', 'Số 30, ngõ 42 Bồ Đề, Long Biên, Hà Nội', [], 'Khu dân cư yên tĩnh, có chỗ phơi đồ và nhà xe riêng.'],
  ['Long Biên', 'ccmn', 'Chung cư mini Sài Đồng', 'Số 8, ngõ 6 Sài Đồng, Long Biên, Hà Nội', [], 'Gần khu công nghiệp Sài Đồng và Aeon Mall Long Biên.'],
  ['Long Biên', 'tro', 'Nhà trọ Ngọc Thụy 21', 'Số 21, ngõ 6 Ngọc Thụy, Long Biên, Hà Nội', [], 'Gần đê sông Hồng, không khí thoáng, giá thấp.'],
];

const AREA_PRICE: Record<string, number> = {
  'Hoàn Kiếm': 1.35,
  'Tây Hồ': 1.3,
  'Ba Đình': 1.25,
  'Cầu Giấy': 1.1,
  'Đống Đa': 1.1,
  'Hai Bà Trưng': 1.05,
  'Thanh Xuân': 1,
  'Nam Từ Liêm': 1,
  'Hoàng Mai': 0.9,
  'Bắc Từ Liêm': 0.9,
  'Long Biên': 0.9,
  'Hà Đông': 0.85,
};

const EXTRA_OWNERS = [
  'Nguyễn Văn Bình',
  'Phạm Thị Lan',
  'Đỗ Minh Tuấn',
  'Vũ Thị Hạnh',
  'Hoàng Văn Nam',
  'Bùi Thị Thu',
  'Đặng Quốc Hưng',
  'Ngô Thị Mai',
  'Trịnh Văn Long',
  'Lý Thị Hoa',
];

const extraSeed = ([district, tier, name, address, schools, note]: ExtraRow): PropertySeed => {
  const k = AREA_PRICE[district] ?? 1;
  const shape = tier === 'tro' ? { floors: between(2, 4, L()), perFloor: between(3, 4, L()), base: 2300000, area: 18 }
    : tier === 'ccmn' ? { floors: between(4, 6, L()), perFloor: between(2, 3, L()), base: 4000000, area: 27 }
    : { floors: between(4, 6, L()), perFloor: 2, base: 7000000, area: 36 };
  const codes = Array.from({ length: shape.floors * shape.perFloor }, (_, i) => `P${Math.floor(i / shape.perFloor) + 1}0${(i % shape.perFloor) + 1}`);
  const picked = pickMany(codes, between(1, 2, L()) + (L()() < 0.15 ? 1 : 0), L());
  return {
    name,
    address,
    district,
    nearSchools: schools.map(([key, distance]) => ({ name: S[key], distance })),
    description: note,
    electricMode: tier === 'chdv' ? 'tiered' : 'flat',
    electricPrice: tier === 'tro' ? pick([3500, 3800, 4000], L()) : 4000,
    waterPrice: tier === 'chdv' ? 30000 : pick([25000, 30000], L()),
    serviceFee: tier === 'tro' ? pick([50000, 80000, 100000], L()) : tier === 'ccmn' ? pick([150000, 200000], L()) : pick([300000, 400000], L()),
    paymentDay: pick([5, 5, 10], L()),
    bankInfo: '',
    floors: shape.floors,
    perFloor: shape.perFloor,
    basePrice: Math.round((shape.base * k) / 50000) * 50000,
    baseArea: shape.area,
    vacant: picked.slice(0, Math.min(2, picked.length)),
    repair: picked.slice(2),
    extras: tier === 'tro' ? [] : tier === 'ccmn' ? ['Thang máy', 'Bếp riêng'] : ['Thang máy', 'Bếp riêng', 'Tủ lạnh', 'Điều hòa'],
    tier,
  };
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
  rand = makeRng(20261204);
  layoutRand = makeRng(20261214);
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
      email: email ?? `${toSlug(name)}.${phoneCounter % 1000}@example.com`,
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
      nearSchools: seed.nearSchools,
      description: seed.description,
      coverImage: photo(PHOTOS[seed.tier ?? 'tro'].main[propertyIndex % PHOTOS[seed.tier ?? 'tro'].main.length]),
      electricMode: seed.electricMode,
      electricPrice: seed.electricPrice,
      waterPrice: seed.waterPrice,
      serviceFee: seed.serviceFee,
      paymentDay: seed.paymentDay,
      bankInfo: seed.bankInfo,
    });

    const tier = seed.tier ?? 'tro';
    const set = PHOTOS[tier];
    const rooms = [];
    for (let floor = 1; floor <= seed.floors; floor++) {
      for (let n = 1; n <= seed.perFloor; n++) {
        const area = seed.baseArea + between(-4, 8, L());
        const raw = Math.round((seed.basePrice + (area - seed.baseArea) * 90000 + (floor === 1 ? 150000 : 0)) / 50000) * 50000;
        const price = Math.min(PRICE_BAND[tier][1], Math.max(PRICE_BAND[tier][0], raw));
        const amenityCount = between(4, 8, L());
        const base = ['Vệ sinh khép kín', 'Nóng lạnh', 'Wifi'];
        const pool = AMENITIES.filter((a) => !base.includes(a) && (tier !== 'tro' || (a !== 'Thang máy' && a !== 'Bếp riêng')));
        const extras = pickMany(pool, amenityCount - 3, L());
        if (seed.extras) extras.push(...seed.extras);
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
            photo(set.main[(photoCounter += 3) % set.main.length]),
            photo(set.main[(photoCounter + 1) % set.main.length]),
            ...(set.kitchen.length ? [photo(set.kitchen[(floor + n) % set.kitchen.length])] : []),
            photo(set.bath[(floor * n) % set.bath.length]),
          ].filter((v, i, arr) => arr.indexOf(v) === i),
          amenities: [...new Set([...base, ...extras])],
          description: pick(ROOM_TEXT[tier], L())(area, floor),
        });
      }
    }
    const created = await Room.insertMany(rooms);
    stats.rooms += created.length;
    return { property, rooms: created };
  };

  const ownerData = [];
  for (const [i, seed] of OWNER_PROPERTIES.entries()) ownerData.push(await seedProperty(seed, owner._id, i));
  const otherData = [];
  for (const [i, seed] of OTHER_OWNER_PROPERTIES.entries()) otherData.push(await seedProperty(seed, otherOwner._id, OWNER_PROPERTIES.length + i));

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
        period,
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

  const allOwnerRooms = ownerData.flatMap(({ property, rooms }, i) => rooms.map((room) => ({ seed: OWNER_PROPERTIES[i], property, room })));
  const activeContracts: { contract: Awaited<ReturnType<typeof createHistory>>; propertyId: Types.ObjectId; roomId: Types.ObjectId; tenantId: Types.ObjectId }[] = [];

  for (const [index, { seed, property, room }] of allOwnerRooms.entries()) {
    const isDemoRoom = seed.demoRoom === room.code;
    const leaveVacant = seed.vacant.includes(room.code);
    const underRepair = seed.repair.includes(room.code);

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
  }

  const otherRooms = otherData.flatMap(({ property, rooms }, i) => rooms.map((room) => ({ seed: OTHER_OWNER_PROPERTIES[i], property, room })));
  for (const { seed, property, room } of otherRooms) {
    if (seed.vacant.includes(room.code)) continue;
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
    { name: 'Phạm Minh Đức', phone: '0978112233', message: 'Em là sinh viên năm nhất, muốn xem phòng cuối tuần này được không ạ?' },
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

  const extraOwners = [];
  for (const [i, ownerName] of EXTRA_OWNERS.entries()) {
    extraOwners.push(
      await User.create({
        name: ownerName,
        email: `chunha${String(i + 1).padStart(2, '0')}@example.com`,
        phone: `0913${String(400100 + i * 37).padStart(6, '0')}`,
        role: 'owner',
        passwordHash,
      }),
    );
  }
  for (const [i, row] of EXTRA_PROPERTIES.entries()) {
    const seed = extraSeed(row);
    const landlord = extraOwners[i % extraOwners.length];
    const { property, rooms } = await seedProperty({ ...seed, bankInfo: `Vietcombank 0011 00${String(i).padStart(2, '0')} 4567 – ${toSlug(landlord.name).replace(/\./g, ' ').toUpperCase()}` }, landlord._id, i);
    for (const room of rooms) {
      if (seed.vacant.includes(room.code)) continue;
      if (seed.repair.includes(room.code)) {
        await Room.updateOne({ _id: room._id }, { status: 'maintenance' });
        continue;
      }
      const tenant = await createTenant(makeName(), landlord._id);
      await createHistory(property, room, tenant._id, landlord._id, shiftPeriod(thisPeriod, -between(3, 4)), null, null);
      await Room.updateOne({ _id: room._id }, { status: 'occupied' });
    }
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
