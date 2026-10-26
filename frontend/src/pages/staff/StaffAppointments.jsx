import { useState } from 'react';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { toDateInput } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import AppointmentTable from '../../components/AppointmentTable.jsx';
import AppointmentFilters from '../../components/AppointmentFilters.jsx';
import StaffAppointmentDialog from '../../components/StaffAppointmentDialog.jsx';

export default function StaffAppointments() {
  const today = toDateInput();
  const [filter, setFilter] = useState({ from: today, to: today, doctorId: '', status: '', keyword: '' });
  const [openId, setOpenId] = useState(null);
  const list = useFetch(() => api.get('/staff/appointments', filter), [filter]);

  return (
    <div>
      <PageHeader title="Quản lý lịch hẹn" subtitle="Tra cứu lịch hẹn, check-in và thu tiền tại quầy" />
      <AppointmentFilters filter={filter} onChange={setFilter} />
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? <Loading /> : list.data.length ? <AppointmentTable rows={list.data} showCustomer onRowClick={(a) => setOpenId(a.id)} /> : <EmptyState text="Không có kết quả." />}
      <StaffAppointmentDialog id={openId} onClose={() => setOpenId(null)} onChanged={list.reload} />
    </div>
  );
}
