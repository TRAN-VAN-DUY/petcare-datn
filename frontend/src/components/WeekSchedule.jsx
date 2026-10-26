import { Box, Button, IconButton, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { SESSION_LABEL, WEEKDAYS, addDays, dateOnly, mondayOf, toDateInput } from '../utils/format.js';

// Điều hướng tuần
export function WeekNav({ weekStart, onChange }) {
  return (
    <Box className="flex items-center gap-1">
      <IconButton onClick={() => onChange(addDays(weekStart, -7))}><ChevronLeftIcon /></IconButton>
      <Typography fontWeight={600}>
        {dateOnly(weekStart)} – {dateOnly(addDays(weekStart, 6))}
      </Typography>
      <IconButton onClick={() => onChange(addDays(weekStart, 7))}><ChevronRightIcon /></IconButton>
      <Button size="small" onClick={() => onChange(mondayOf(toDateInput()))}>Tuần này</Button>
    </Box>
  );
}

// Bảng lịch tuần: mỗi dòng một bác sĩ, mỗi cột một ngày. doctors: [{ doctorId, doctorName, schedule, approvedLeaves }]
export default function WeekSchedule({ weekStart, doctors, showName = true }) {
  const days = [1, 2, 3, 4, 5, 6, 7].map((wd) => ({ wd, date: addDays(weekStart, wd - 1) }));
  return (
    <Paper className="overflow-x-auto">
      <Table size="small">
        <TableHead>
          <TableRow>
            {showName && <TableCell>Bác sĩ</TableCell>}
            {days.map((d) => (
              <TableCell key={d.wd} align="center">
                {WEEKDAYS[d.wd]}
                <div className="text-xs text-gray-500">{dateOnly(d.date).slice(0, 5)}</div>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {doctors.map((doc) => (
            <TableRow key={doc.doctorId}>
              {showName && <TableCell>{doc.doctorName}</TableCell>}
              {days.map((d) => {
                const work = doc.schedule.find((s) => s.weekday === d.wd);
                const leaves = doc.approvedLeaves.filter((l) => l.leave_date === d.date);
                return (
                  <TableCell key={d.wd} align="center" className={work ? '' : 'bg-gray-50'}>
                    {work ? (
                      <span className="text-sm">{work.start_time}–{work.end_time}</span>
                    ) : (
                      <span className="text-sm text-gray-400">Nghỉ</span>
                    )}
                    {leaves.map((l) => (
                      <div key={l.session} className="mt-1 rounded bg-amber-100 px-1 text-xs text-amber-800">
                        Nghỉ {SESSION_LABEL[l.session].toLowerCase()}
                      </div>
                    ))}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}
