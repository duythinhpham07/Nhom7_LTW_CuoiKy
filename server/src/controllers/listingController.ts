import type { Request, Response } from 'express';
import type { PipelineStage } from 'mongoose';
import { Room } from '../models/Room.js';
import { Property } from '../models/Property.js';
import { UNIVERSITIES, schoolsMatching } from '../models/hanoi.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, getPaging, pageResult, toObjectId } from '../utils/helpers.js';

const SORTS: Record<string, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  area_desc: { area: -1 },
  area_asc: { area: 1 },
};

const num = (value: unknown) => {
  const n = Number(value);
  return value !== undefined && value !== '' && Number.isFinite(n) ? n : undefined;
};

const csv = (value: unknown) =>
  String(value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const propertyLookup: PipelineStage[] = [
  {
    $lookup: {
      from: 'properties',
      localField: 'property',
      foreignField: '_id',
      as: 'property',
      pipeline: [
        {
          $project: {
            name: 1,
            address: 1,
            district: 1,
            nearSchools: 1,
            electricMode: 1,
            electricPrice: 1,
            waterPrice: 1,
            serviceFee: 1,
            owner: 1,
          },
        },
      ],
    },
  },
  { $unwind: '$property' },
];

export const listListings = async (req: Request, res: Response) => {
  const { page, limit, skip } = getPaging(req.query, 9, 30);
  const match: Record<string, unknown> = { status: 'vacant' };

  const minPrice = num(req.query.minPrice);
  const maxPrice = num(req.query.maxPrice);
  if (minPrice !== undefined || maxPrice !== undefined) {
    match.price = { ...(minPrice !== undefined && { $gte: minPrice }), ...(maxPrice !== undefined && { $lte: maxPrice }) };
  }
  const minArea = num(req.query.minArea);
  const maxArea = num(req.query.maxArea);
  if (minArea !== undefined || maxArea !== undefined) {
    match.area = { ...(minArea !== undefined && { $gte: minArea }), ...(maxArea !== undefined && { $lte: maxArea }) };
  }
  const amenities = csv(req.query.amenities);
  if (amenities.length) match.amenities = { $all: amenities };

  const afterLookup: Record<string, unknown> = {};
  const districts = csv(req.query.district);
  if (districts.length) afterLookup['property.district'] = { $in: districts };
  const schools = csv(req.query.school);
  if (schools.length) afterLookup['property.nearSchools.name'] = { $in: schools };
  if (req.query.q) {
    const keyword = String(req.query.q).trim();
    const regex = { $regex: escapeRegex(keyword), $options: 'i' };
    afterLookup.$or = [
      { code: regex },
      { description: regex },
      { 'property.name': regex },
      { 'property.address': regex },
      { 'property.district': regex },
      { 'property.nearSchools.name': regex },
      { 'property.nearSchools.name': { $in: schoolsMatching(keyword) } },
    ];
  }

  const sort = SORTS[String(req.query.sort)] ?? SORTS.newest;

  const [result] = await Room.aggregate([
    { $match: match },
    ...propertyLookup,
    { $match: afterLookup },
    {
      $facet: {
        items: [
          { $sort: { ...sort, _id: 1 } },
          { $skip: skip },
          { $limit: limit },
          { $project: { owner: 0, __v: 0, 'property.owner': 0 } },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ]);

  res.json(pageResult(result.items, result.total[0]?.count ?? 0, page, limit));
};

export const getListing = async (req: Request, res: Response) => {
  const id = toObjectId(String(req.params.id), 'Mã phòng');
  const room = await Room.findById(id)
    .populate({
      path: 'property',
      select: 'name address district nearSchools description electricMode electricPrice waterPrice serviceFee paymentDay owner',
      populate: { path: 'owner', select: 'name' },
    })
    .lean();
  if (!room || room.status !== 'vacant') {
    throw AppError.notFound('Phòng này không còn trống hoặc không tồn tại');
  }

  const similar = await Room.aggregate([
    { $match: { status: 'vacant', _id: { $ne: room._id }, price: { $gte: room.price * 0.7, $lte: room.price * 1.3 } } },
    ...propertyLookup,
    { $sort: { price: 1 } },
    { $limit: 3 },
    { $project: { owner: 0, 'property.owner': 0 } },
  ]);

  const { owner: _owner, ...publicRoom } = room;
  res.json({ room: publicRoom, similar });
};

const facadePipeline = (match: PipelineStage.Match['$match'] = {}) =>
  Property.aggregate([
    { $match: match },
    {
      $lookup: {
        from: 'rooms',
        localField: '_id',
        foreignField: 'property',
        as: 'rooms',
        pipeline: [{ $project: { code: 1, floor: 1, status: 1, price: 1 } }, { $sort: { floor: -1, code: 1 } }],
      },
    },
    { $addFields: { vacant: { $size: { $filter: { input: '$rooms', cond: { $eq: ['$$this.status', 'vacant'] } } } } } },
    { $sort: { vacant: -1, createdAt: 1 } },
    { $limit: 1 },
    { $project: { name: 1, address: 1, district: 1, rooms: 1, vacant: 1 } },
  ]);

export const getFacade = async (req: Request, res: Response) => {
  const id = toObjectId(String(req.params.id), 'Mã dãy trọ');
  const [facade] = await facadePipeline({ _id: id });
  if (!facade) throw AppError.notFound('Không tìm thấy dãy trọ');
  res.json(facade);
};

export const listingStats = async (_req: Request, res: Response) => {
  const [summary] = await Room.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        vacant: { $sum: { $cond: [{ $eq: ['$status', 'vacant'] }, 1, 0] } },
        minPrice: { $min: { $cond: [{ $eq: ['$status', 'vacant'] }, '$price', null] } },
        maxPrice: { $max: { $cond: [{ $eq: ['$status', 'vacant'] }, '$price', null] } },
      },
    },
  ]);

  const districts = await Room.aggregate([
    { $match: { status: 'vacant' } },
    ...propertyLookup,
    { $group: { _id: '$property.district', count: { $sum: 1 }, minPrice: { $min: '$price' } } },
    { $sort: { count: -1 } },
  ]);

  const schools = await Room.aggregate([
    { $match: { status: 'vacant' } },
    ...propertyLookup,
    { $unwind: '$property.nearSchools' },
    {
      $group: {
        _id: '$property.nearSchools.name',
        count: { $sum: 1 },
        nearest: { $min: '$property.nearSchools.distance' },
      },
    },
    { $sort: { count: -1, nearest: 1 } },
  ]);
  const shortName = new Map<string, string>(UNIVERSITIES.map((u) => [u.name, u.short]));

  const [facade, facadeOptions] = await Promise.all([
    facadePipeline(),
    Property.aggregate([
      { $lookup: { from: 'rooms', localField: '_id', foreignField: 'property', as: 'rooms', pipeline: [{ $match: { status: 'vacant' } }, { $project: { _id: 1 } }] } },
      { $project: { name: 1, district: 1, vacant: { $size: '$rooms' } } },
      { $sort: { district: 1, name: 1 } },
    ]),
  ]);

  res.json({
    total: summary?.total ?? 0,
    vacant: summary?.vacant ?? 0,
    minPrice: summary?.minPrice ?? 0,
    maxPrice: summary?.maxPrice ?? 0,
    districts: districts.map((d) => ({ district: d._id, count: d.count, minPrice: d.minPrice })),
    schools: schools.map((s) => ({ name: s._id, short: shortName.get(s._id) ?? s._id, count: s.count, nearest: s.nearest })),
    facade: facade[0] ?? null,
    facadeOptions,
  });
};
