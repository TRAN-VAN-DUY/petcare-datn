import { Chip, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { APPOINTMENT_STATUS, PAYMENT_STATUS, dateTime, money } from '../utils/format.js';
import StatusChip from './StatusChip.jsx';

// Bảng lịch hẹn dùng chung. showReview: nhắc khách đánh giá lịch hẹn đã hoàn thành mà chưa đánh giá.
export default function AppointmentTable({ rows, onRowClick, showCustomer = false, showPet = true, showReview = false }) {
  return (
    <TableContainer component={Paper}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Mã</TableCell>
            <TableCell>Thời gian</TableCell>
            {showCustomer && <TableCell>Khách hàng</TableCell>}
            {showPet && <TableCell>Thú cưng</TableCell>}
            <TableCell>Bác sĩ</TableCell>
            <TableCell align="right">Tổng tiền</TableCell>
            <TableCell>Trạng thái</TableCell>
            <TableCell>Thanh toán</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((a) => (
            <TableRow key={a.id} hover sx={{ cursor: onRowClick ? 'pointer' : 'default' }} onClick={() => onRowClick?.(a)}>
              <TableCell>#{a.id}</TableCell>
              <TableCell>{dateTime(a.start_at)}</TableCell>
              {showCustomer && <TableCell>{a.customer_name}</TableCell>}
              {showPet && <TableCell>{a.pet_name}</TableCell>}
              <TableCell>{a.doctor_name}</TableCell>
              <TableCell align="right">{money(a.total_amount)}</TableCell>
              <TableCell>
                <StatusChip map={APPOINTMENT_STATUS} value={a.status} />
                {showReview && a.status === 'COMPLETED' && !a.review_count && (
                  <Chip size="small" label="Chưa đánh giá" color="warning" variant="outlined" className="!ml-1" />
                )}
              </TableCell>
              <TableCell>
                <StatusChip map={PAYMENT_STATUS} value={a.payment_status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
