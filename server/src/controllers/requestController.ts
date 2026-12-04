import type { Request, Response } from 'express';
import { MaintenanceRequest, REQUEST_STATUSES, type RequestStatus } from '../models/MaintenanceRequest.js';
import { Contract } from '../models/Contract.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { getPaging, pageResult, toObjectId } from '../utils/helpers.js';
import { sameId } from './ownership.js';

const NEXT: Record<RequestStatus, RequestStatus | null> = { new: 'in_progress', in_progress: 'done', done: null };
const LABEL: Record<RequestStatus, string> = { new: 'Mới', in_progress: 'Đang xử lý', done: 'Xong' };

export const listRequests = async (req: Request, res: Response) => {
  const user = currentUser(req);
  const { page, limit, skip } = getPaging(req.query, 50, 100);
  const filter: Record<string, unknown> = user.role === 'owner' ? { owner: user._id } : { tenant: user._id };
  if ((REQUEST_STATUSES as readonly string[]).includes(String(req.query.status))) filter.status = req.query.status;
  if (req.query.property && user.role === 'owner') filter.property = toObjectId(req.query.property, 'Mã dãy trọ');

  const [items, total, counts] = await Promise.all([
    MaintenanceRequest.find(filter)
      .populate('room', 'code')
      .populate('property', 'name')
      .populate('tenant', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    MaintenanceRequest.countDocuments(filter),
    MaintenanceRequest.aggregate([
      { $match: user.role === 'owner' ? { owner: user._id } : { tenant: user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);
  res.json({
    ...pageResult(items, total, page, limit),
    counts: Object.fromEntries(REQUEST_STATUSES.map((s) => [s, counts.find((c) => c._id === s)?.count ?? 0])),
  });
};

export const getRequest = async (req: Request, res: Response) => {
  const user = currentUser(req);
  const request = await MaintenanceRequest.findById(toObjectId(String(req.params.id), 'Mã yêu cầu'))
    .populate('room', 'code floor')
    .populate('property', 'name address')
    .populate('tenant', 'name phone')
    .populate('history.by', 'name role');
  if (!request) throw AppError.notFound('Không tìm thấy yêu cầu');
  const allowed = sameId(request.owner, user._id) || sameId(request.tenant._id, user._id);
  if (!allowed) throw AppError.forbidden('Bạn không được xem yêu cầu này');
  res.json({ request });
};

export const createRequest = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const contract = await Contract.findOne({ tenant: _id, status: 'active' }).lean();
  if (!contract) throw AppError.forbidden('Bạn chưa có hợp đồng thuê phòng nào đang hiệu lực');
  const request = await MaintenanceRequest.create({
    ...req.body,
    room: contract.room,
    property: contract.property,
    owner: contract.owner,
    tenant: _id,
    status: 'new',
    history: [{ status: 'new', note: 'Người thuê gửi yêu cầu', by: _id }],
  });
  res.status(201).json({ request });
};

export const updateRequestStatus = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const request = await MaintenanceRequest.findById(toObjectId(String(req.params.id), 'Mã yêu cầu'));
  if (!request) throw AppError.notFound('Không tìm thấy yêu cầu');
  if (!sameId(request.owner, _id)) throw AppError.forbidden('Yêu cầu này không thuộc dãy trọ của bạn');

  const target = req.body.status as RequestStatus;
  const current = request.status as RequestStatus;
  if (NEXT[current] !== target) {
    throw AppError.conflict(
      NEXT[current]
        ? `Yêu cầu đang ở bước "${LABEL[current]}", bước tiếp theo chỉ có thể là "${LABEL[NEXT[current]!]}"`
        : 'Yêu cầu đã hoàn thành, không thể đổi trạng thái',
    );
  }
  const updated = await MaintenanceRequest.findOneAndUpdate(
    { _id: request._id, status: current },
    { $set: { status: target }, $push: { history: { status: target, note: req.body.note, by: _id, at: new Date() } } },
    { new: true },
  );
  if (!updated) throw AppError.conflict('Yêu cầu vừa được cập nhật ở phiên khác, hãy tải lại trang');
  await updated.populate([
    { path: 'room', select: 'code' },
    { path: 'tenant', select: 'name phone' },
    { path: 'property', select: 'name' },
  ]);
  res.json({ request: updated });
};

export const deleteRequest = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const request = await MaintenanceRequest.findById(toObjectId(String(req.params.id), 'Mã yêu cầu'));
  if (!request) throw AppError.notFound('Không tìm thấy yêu cầu');
  if (!sameId(request.tenant, _id)) throw AppError.forbidden('Bạn chỉ được rút yêu cầu của mình');
  const { deletedCount } = await MaintenanceRequest.deleteOne({ _id: request._id, status: 'new' });
  if (!deletedCount) throw AppError.conflict('Chủ trọ đã tiếp nhận yêu cầu, không thể rút lại');
  res.json({ message: 'Đã rút yêu cầu' });
};
