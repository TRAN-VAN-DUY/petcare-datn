import { useState } from 'react';
import { Box, Chip, Grid, InputAdornment, Paper, Slider, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { money } from '../../utils/format.js';
import ServiceCard from '../../components/ServiceCard.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import { useAddFavorite } from '../../useAddFavorite.js';

const MAX_PRICE = 1000000;

export default function Services() {
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState([0, MAX_PRICE]);
  const [priceApplied, setPriceApplied] = useState([0, MAX_PRICE]);
  const addFavorite = useAddFavorite();

  const categories = useFetch(() => api.get('/categories'), []);
  const services = useFetch(
    () =>
      api.get('/services', {
        keyword: search,
        categoryId,
        minPrice: priceApplied[0] || '',
        maxPrice: priceApplied[1] >= MAX_PRICE ? '' : priceApplied[1],
      }),
    [search, categoryId, priceApplied],
  );

  return (
    <div>
      <PageHeader title="Dịch vụ" subtitle="Tìm và chọn dịch vụ phù hợp cho thú cưng của bạn" />
      <Paper className="mb-5 p-4">
        <Box className="grid gap-4 md:grid-cols-[1fr_280px]">
          <TextField
            placeholder="Tìm theo tên dịch vụ"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setSearch(keyword.trim())}
            onBlur={() => setSearch(keyword.trim())}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
          />
          <Box>
            <Typography variant="body2" color="text.secondary">
              Giá: {money(price[0])} – {price[1] >= MAX_PRICE ? 'không giới hạn' : money(price[1])}
            </Typography>
            <Slider value={price} min={0} max={MAX_PRICE} step={50000} onChange={(e, v) => setPrice(v)} onChangeCommitted={(e, v) => setPriceApplied(v)} />
          </Box>
        </Box>
        <Box className="mt-2 flex flex-wrap gap-2">
          <Chip label="Tất cả" color={categoryId === '' ? 'primary' : 'default'} onClick={() => setCategoryId('')} />
          {(categories.data || []).map((c) => (
            <Chip key={c.id} label={c.name} color={categoryId === c.id ? 'primary' : 'default'} onClick={() => setCategoryId(c.id)} />
          ))}
        </Box>
      </Paper>

      <ErrorAlert error={services.error} onRetry={services.reload} />

      {services.loading ? (
        <Loading />
      ) : services.data?.length ? (
        <Grid container spacing={2}>
          {services.data.map((s) => (
            <Grid key={s.id} size={{ xs: 12, sm: 6, md: 3 }}>
              <ServiceCard s={s} onAdd={addFavorite} />
            </Grid>
          ))}
        </Grid>
      ) : (
        <EmptyState text="Không tìm được dịch vụ phù hợp." />
      )}
    </div>
  );
}
