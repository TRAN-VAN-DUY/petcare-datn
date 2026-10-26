import { Box, Button, Typography } from '@mui/material';
import { QRCodeSVG } from 'qrcode.react';
import { money } from '../utils/format.js';

// Mã VietQR: payOS trả chuỗi QR (vẽ bằng QRCodeSVG), SePay trả link ảnh QR kèm thông tin chuyển khoản.
export default function PaymentQr({ qr }) {
  return (
    <Box className="flex flex-col items-center gap-3 text-center">
      <Box className="rounded-xl border border-gray-200 bg-white p-3">
        {qr.qrImageUrl ? <img src={qr.qrImageUrl} alt="Mã QR chuyển khoản" width={260} height={260} /> : <QRCodeSVG value={qr.qrCode} size={240} />}
      </Box>
      <Typography variant="h6" color="primary" fontWeight={700}>
        {money(qr.amount)}
      </Typography>
      {qr.bank && (
        <Box className="w-full rounded-lg bg-gray-50 p-3 text-left text-sm">
          <div>Ngân hàng: <b>{qr.bank.name}</b></div>
          <div>Số tài khoản: <b>{qr.bank.accountNumber}</b></div>
          {qr.bank.accountName && <div>Chủ tài khoản: <b>{qr.bank.accountName}</b></div>}
          <div>Nội dung: <b className="text-teal-700">{qr.bank.content}</b></div>
        </Box>
      )}
      <Typography variant="body2" color="text.secondary">
        Mở app ngân hàng hoặc MoMo, quét mã và giữ nguyên số tiền, nội dung chuyển khoản.
      </Typography>
      {qr.checkoutUrl && (
        <Button href={qr.checkoutUrl} target="_blank" rel="noreferrer" size="small">
          Mở trang thanh toán payOS
        </Button>
      )}
    </Box>
  );
}
