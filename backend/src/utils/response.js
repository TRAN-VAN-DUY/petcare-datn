// Định dạng trả về thống nhất: { status, message, data }
export const ok = (res, data = null, message = 'OK') => res.json({ status: true, message, data });
export const created = (res, data = null, message = 'Tạo thành công') =>
  res.status(201).json({ status: true, message, data });
