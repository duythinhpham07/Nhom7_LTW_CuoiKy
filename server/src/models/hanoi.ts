export const HANOI_DISTRICTS = [
  'Ba Đình',
  'Bắc Từ Liêm',
  'Cầu Giấy',
  'Đống Đa',
  'Hà Đông',
  'Hai Bà Trưng',
  'Hoàn Kiếm',
  'Hoàng Mai',
  'Long Biên',
  'Nam Từ Liêm',
  'Tây Hồ',
  'Thanh Xuân',
] as const;

export const UNIVERSITIES = [
  { name: 'Đại học Quốc gia Hà Nội', short: 'ĐHQG Hà Nội', district: 'Cầu Giấy', aliases: ['VNU', 'Quốc gia'] },
  { name: 'Đại học Sư phạm Hà Nội', short: 'Sư phạm', district: 'Cầu Giấy', aliases: ['HNUE'] },
  { name: 'Đại học Thương mại', short: 'Thương mại', district: 'Cầu Giấy', aliases: ['TMU'] },
  { name: 'Học viện Báo chí và Tuyên truyền', short: 'Báo chí', district: 'Cầu Giấy', aliases: ['AJC'] },
  { name: 'Đại học Ngoại thương', short: 'Ngoại thương', district: 'Đống Đa', aliases: ['FTU'] },
  { name: 'Học viện Ngoại giao', short: 'Ngoại giao', district: 'Đống Đa', aliases: ['DAV'] },
  { name: 'Đại học Giao thông Vận tải', short: 'Giao thông Vận tải', district: 'Đống Đa', aliases: ['UTC'] },
  { name: 'Đại học Thủy lợi', short: 'Thủy lợi', district: 'Đống Đa', aliases: ['WRU', 'TLU'] },
  { name: 'Đại học Y Hà Nội', short: 'Y Hà Nội', district: 'Đống Đa', aliases: ['HMU', 'Y khoa'] },
  { name: 'Đại học Luật Hà Nội', short: 'Luật Hà Nội', district: 'Đống Đa', aliases: ['HLU'] },
  { name: 'Học viện Ngân hàng', short: 'Học viện Ngân hàng', district: 'Đống Đa', aliases: ['BA', 'HVNH'] },
  { name: 'Đại học Bách khoa Hà Nội', short: 'Bách khoa', district: 'Hai Bà Trưng', aliases: ['HUST', 'BKHN'] },
  { name: 'Đại học Kinh tế Quốc dân', short: 'Kinh tế Quốc dân', district: 'Hai Bà Trưng', aliases: ['NEU', 'KTQD'] },
  { name: 'Đại học Xây dựng Hà Nội', short: 'Xây dựng Hà Nội', district: 'Hai Bà Trưng', aliases: ['HUCE'] },
  { name: 'Đại học Thăng Long', short: 'Thăng Long', district: 'Hoàng Mai', aliases: ['TLU'] },
  { name: 'Đại học Khoa học Tự nhiên', short: 'KHTN', district: 'Thanh Xuân', aliases: ['HUS', 'KHTN'] },
  { name: 'Đại học Kiến trúc Hà Nội', short: 'Kiến trúc', district: 'Thanh Xuân', aliases: ['HAU'] },
  { name: 'Học viện Công nghệ Bưu chính Viễn thông', short: 'PTIT', district: 'Hà Đông', aliases: ['PTIT', 'HVBCVT'] },
  { name: 'Đại học Hà Nội', short: 'ĐH Hà Nội', district: 'Nam Từ Liêm', aliases: ['HANU'] },
  { name: 'Đại học Phenikaa', short: 'Phenikaa', district: 'Hà Đông', aliases: ['PKA'] },
  { name: 'Đại học Mỏ - Địa chất', short: 'Mỏ - Địa chất', district: 'Bắc Từ Liêm', aliases: ['HUMG'] },
  { name: 'Đại học Công nghiệp Hà Nội', short: 'Công nghiệp Hà Nội', district: 'Bắc Từ Liêm', aliases: ['HaUI'] },
  { name: 'Học viện Tài chính', short: 'Học viện Tài chính', district: 'Bắc Từ Liêm', aliases: ['AOF', 'HVTC'] },
] as const;

export const UNIVERSITY_NAMES = UNIVERSITIES.map((u) => u.name) as [string, ...string[]];

export const schoolsMatching = (keyword: string) => {
  const k = keyword.trim().toLowerCase();
  if (k.length < 2) return [];
  return UNIVERSITIES.filter((u) => u.short.toLowerCase().includes(k) || u.aliases.some((a) => a.toLowerCase() === k)).map(
    (u) => u.name,
  );
};
