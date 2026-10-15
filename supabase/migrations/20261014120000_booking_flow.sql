-- =====================================================================
-- Luồng đặt lịch mới: phương thức thanh toán, thời lượng, thông báo,
-- kiểm tra bác sĩ rảnh phía máy chủ, dữ liệu dịch vụ + bác sĩ demo.
-- Chạy MỘT LẦN trên Lovable Cloud (SQL editor hoặc nhờ Lovable chạy).
-- Viết theo kiểu chạy lại nhiều lần vẫn an toàn (if not exists / on conflict).
-- =====================================================================

-- 1. Lịch hẹn: thêm phương thức thanh toán và tổng thời lượng (phút)
alter table public.appointments
  add column if not exists payment_method text not null default 'counter',
  add column if not exists duration_minutes integer not null default 30;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'appointments_payment_method_check') then
    alter table public.appointments
      add constraint appointments_payment_method_check check (payment_method in ('online', 'counter'));
  end if;
end $$;

-- 2. Bảng thông báo (chuông trên header)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete cascade,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "Xem thông báo của mình" on public.notifications;
create policy "Xem thông báo của mình" on public.notifications
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "Đánh dấu đã đọc thông báo của mình" on public.notifications;
create policy "Đánh dấu đã đọc thông báo của mình" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Không có policy insert: thông báo chỉ được tạo bởi các hàm bên dưới.

-- 3. Lịch bận của bác sĩ trong một khoảng thời gian (không lộ thông tin khách)
create or replace function public.doctor_busy_slots(p_from timestamptz, p_to timestamptz)
returns table (doctor_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select a.doctor_id,
         a.scheduled_at,
         a.scheduled_at + make_interval(mins => a.duration_minutes)
  from public.appointments a
  where a.doctor_id is not null
    and a.status <> 'cancelled'
    and a.scheduled_at < p_to
    and a.scheduled_at + make_interval(mins => a.duration_minutes) > p_from;
$$;

grant execute on function public.doctor_busy_slots(timestamptz, timestamptz) to anon, authenticated;

-- 4. Đặt lịch: kiểm tra đủ điều kiện rồi tạo lịch hẹn + dịch vụ (+ thông báo nếu trả tại quầy)
create or replace function public.book_appointment(
  p_pet_id uuid,
  p_doctor_id uuid,
  p_scheduled_at timestamptz,
  p_service_ids uuid[],
  p_payment_method text,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_duration integer;
  v_total numeric;
  v_count integer;
  v_end timestamptz;
  v_local_start time;
  v_local_end time;
  v_id uuid;
  v_pet_name text;
  v_doctor_name text;
begin
  if v_user is null then
    raise exception 'Bạn cần đăng nhập để đặt lịch.';
  end if;

  if p_payment_method not in ('online', 'counter') then
    raise exception 'Phương thức thanh toán không hợp lệ.';
  end if;

  select name into v_pet_name from public.pets where id = p_pet_id and owner_id = v_user;
  if v_pet_name is null then
    raise exception 'Không tìm thấy thú cưng của bạn.';
  end if;

  select full_name into v_doctor_name from public.doctors where id = p_doctor_id and is_active;
  if v_doctor_name is null then
    raise exception 'Bác sĩ không còn nhận lịch.';
  end if;

  select count(*), coalesce(sum(duration_minutes), 0), coalesce(sum(price), 0)
    into v_count, v_duration, v_total
  from public.services
  where id = any (p_service_ids) and is_active;

  if v_count = 0 or v_count <> coalesce(array_length(p_service_ids, 1), 0) then
    raise exception 'Dịch vụ đã chọn không hợp lệ.';
  end if;

  v_end := p_scheduled_at + make_interval(mins => v_duration);
  v_local_start := (p_scheduled_at at time zone 'Asia/Ho_Chi_Minh')::time;
  v_local_end := (v_end at time zone 'Asia/Ho_Chi_Minh')::time;

  if p_scheduled_at <= now() then
    raise exception 'Thời gian đã qua, bạn chọn giờ khác nhé.';
  end if;

  -- Giờ mở cửa 08:00 – 20:00, dịch vụ phải xong trước giờ đóng cửa
  if v_local_start < time '08:00'
     or v_local_end > time '20:00'
     or (v_end at time zone 'Asia/Ho_Chi_Minh')::date <> (p_scheduled_at at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'Ngoài giờ làm việc (08:00 – 20:00).';
  end if;

  -- Khoá theo bác sĩ để hai người không đặt trùng giờ cùng lúc
  perform pg_advisory_xact_lock(hashtext(p_doctor_id::text));

  if exists (
    select 1 from public.appointments a
    where a.doctor_id = p_doctor_id
      and a.status <> 'cancelled'
      and a.scheduled_at < v_end
      and a.scheduled_at + make_interval(mins => a.duration_minutes) > p_scheduled_at
  ) then
    raise exception 'Bác sĩ vừa có lịch vào giờ này, bạn chọn giờ hoặc bác sĩ khác nhé.';
  end if;

  insert into public.appointments
    (owner_id, pet_id, doctor_id, scheduled_at, duration_minutes, total_amount, payment_method, payment_status, note)
  values
    (v_user, p_pet_id, p_doctor_id, p_scheduled_at, v_duration, v_total, p_payment_method, 'unpaid', nullif(trim(p_note), ''))
  returning id into v_id;

  insert into public.appointment_services (appointment_id, service_id, price)
  select v_id, s.id, s.price from public.services s where s.id = any (p_service_ids);

  -- Trả tại quầy: báo ngay. Thanh toán online: báo sau khi thanh toán xong.
  if p_payment_method = 'counter' then
    insert into public.notifications (user_id, appointment_id, title, body)
    values (
      v_user, v_id,
      'Đặt lịch thành công',
      format('Bé %s · %s · %s. Thanh toán tại quầy khi đến khám.',
        v_pet_name, v_doctor_name, to_char(p_scheduled_at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY'))
    );
  end if;

  return v_id;
end;
$$;

grant execute on function public.book_appointment(uuid, uuid, timestamptz, uuid[], text, text) to authenticated;

-- 5. Xác nhận thanh toán online (bản demo: khách bấm "Tôi đã thanh toán")
-- TODO: khi có cổng thanh toán thật, đổi sang xác nhận qua webhook của cổng thanh toán.
create or replace function public.confirm_demo_payment(p_appointment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_row record;
begin
  select a.id, a.scheduled_at, a.payment_method, a.payment_status, p.name as pet_name, d.full_name as doctor_name
    into v_row
  from public.appointments a
  join public.pets p on p.id = a.pet_id
  left join public.doctors d on d.id = a.doctor_id
  where a.id = p_appointment_id and a.owner_id = v_user;

  if not found then
    raise exception 'Không tìm thấy lịch hẹn.';
  end if;
  if v_row.payment_method <> 'online' or v_row.payment_status = 'paid' then
    return;
  end if;

  update public.appointments set payment_status = 'paid' where id = p_appointment_id;

  insert into public.notifications (user_id, appointment_id, title, body)
  values (
    v_user, p_appointment_id,
    'Đặt lịch và thanh toán thành công',
    format('Bé %s · %s · %s. Đã thanh toán online.',
      v_row.pet_name, coalesce(v_row.doctor_name, 'Bác sĩ PetCare'),
      to_char(v_row.scheduled_at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY'))
  );
end;
$$;

grant execute on function public.confirm_demo_payment(uuid) to authenticated;

-- 6. Dữ liệu demo: 12 dịch vụ (giống danh sách đang hiển thị trên web)
insert into public.services (name, category, description, price, duration_minutes, image_url, is_active)
select v.name, v.category, v.description, v.price, v.duration_minutes, v.image_url, true
from (values
  ('Khám tổng quát', 'Khám và điều trị', 'Kiểm tra toàn thân, cân nặng, răng miệng và tư vấn dinh dưỡng.', 250000, 30, '/petcare-images/webp/dv-01-kham-tong-quat.webp'),
  ('Khám da liễu', 'Khám và điều trị', 'Soi da, kiểm tra ký sinh trùng và tìm nguyên nhân ngứa, rụng lông.', 320000, 40, '/petcare-images/webp/dv-02-kham-da-lieu.webp'),
  ('Khám tiêu hoá', 'Khám và điều trị', 'Đánh giá tình trạng nôn, tiêu chảy, bỏ ăn và sờ nắn ổ bụng.', 320000, 40, '/petcare-images/webp/dv-03-kham-tieu-hoa.webp'),
  ('Tiêm phòng', 'Phòng bệnh', 'Vắc-xin cho chó mèo, có sổ tiêm và lịch nhắc mũi tiếp theo.', 180000, 15, '/petcare-images/webp/dv-04-tiem-phong.webp'),
  ('Tẩy giun và phòng ve rận', 'Phòng bệnh', 'Tẩy giun theo cân nặng và nhỏ gáy phòng ve, bọ chét, ghẻ.', 150000, 15, '/petcare-images/webp/dv-05-tay-giun-ve-ran.webp'),
  ('Xét nghiệm máu tổng quát', 'Xét nghiệm và chẩn đoán', 'Công thức máu và sinh hoá, trả kết quả trong 45 phút.', 350000, 45, '/petcare-images/webp/dv-06-xet-nghiem-mau.webp'),
  ('Siêu âm ổ bụng', 'Xét nghiệm và chẩn đoán', 'Kiểm tra gan, thận, bàng quang, tử cung và đường ruột.', 400000, 30, '/petcare-images/webp/dv-07-sieu-am.webp'),
  ('Chụp X-quang', 'Xét nghiệm và chẩn đoán', 'Chụp xương, lồng ngực hoặc ổ bụng, đọc kết quả tại chỗ.', 300000, 30, '/petcare-images/webp/dv-08-x-quang.webp'),
  ('Tắm gội và cắt tỉa', 'Làm đẹp và chăm sóc', 'Tắm, sấy, vệ sinh tai, cắt móng và tạo kiểu theo giống.', 200000, 60, '/petcare-images/webp/dv-09-tam-goi-cat-tia.webp'),
  ('Chăm sóc răng miệng', 'Làm đẹp và chăm sóc', 'Cạo vôi răng, đánh bóng và kiểm tra lợi dưới gây mê ngắn.', 750000, 60, '/petcare-images/webp/dv-10-rang-mieng.webp'),
  ('Triệt sản', 'Phẫu thuật', 'Phẫu thuật có gây mê hô hấp, theo dõi nhịp tim và hậu phẫu.', 1200000, 90, '/petcare-images/webp/dv-11-triet-san.webp'),
  ('Chăm sóc bé cao tuổi', 'Phòng bệnh', 'Gói kiểm tra định kỳ cho chó mèo trên 7 tuổi.', 900000, 90, '/petcare-images/webp/dv-12-be-cao-tuoi.webp')
) as v (name, category, description, price, duration_minutes, image_url)
where not exists (select 1 from public.services s where s.name = v.name);

-- 7. Dữ liệu demo: 4 bác sĩ đang hiển thị ở trang Giới thiệu
-- TODO: số năm kinh nghiệm, thành tích, giới thiệu chưa có dữ liệu thật nên để 0 / rỗng.
insert into public.doctors (full_name, years_experience, achievements, bio, photo_url, is_active)
select v.full_name, 0, '', '', v.photo_url, true
from (values
  ('BS. Nguyễn Minh Anh', '/petcare-images/webp/bacsi-11-minh-anh.webp'),
  ('BS. Trần Lan Chi', '/petcare-images/webp/bacsi-13-lan-chi.webp'),
  ('BS. Lê Quốc Huy', '/petcare-images/webp/bacsi-12-quoc-huy.webp'),
  ('BS. Phạm Thu Hà', '/petcare-images/webp/bacsi-14-thu-ha.webp')
) as v (full_name, photo_url)
where not exists (select 1 from public.doctors d where d.full_name = v.full_name);
