import { Box, Typography, Container, Paper, Stack, Skeleton, Chip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { statsService } from '../services/statsService';
import { getCategoryIcon } from '../config/categoryIcons';
import { BACKEND_CATEGORY_TO_LABEL } from '../config/reportCategories';

// Tematy — siatka kafelków kategorii z realnymi agregacjami z bazy (/api/stats/categories).
// Klik kafelka prowadzi do listy zgłoszeń z filtrem kategorii.
const TematyPage = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    statsService.getCategories()
      .then((data) => { if (mounted) setCategories(Array.isArray(data) ? data : []); })
      .catch(() => { if (mounted) setCategories([]); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const maxTotal = Math.max(1, ...categories.map((c) => c.total));

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={800} sx={{ mb: 0.5 }}>
        Tematy zgłoszeń
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Statystyki kategorii z realnych zgłoszeń mieszkańców — kliknij kafel, aby zobaczyć listę
      </Typography>

      {loading ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 2 }}>
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} variant="rounded" height={120} />)}
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 2 }}>
          {categories.map((c, i) => {
            const { Icon, color } = getCategoryIcon(c.category);
            const label = BACKEND_CATEGORY_TO_LABEL[c.category] ?? c.category;
            const resolvedShare = c.total > 0 ? Math.round((c.resolved / c.total) * 100) : 0;
            return (
              <Paper
                key={c.category}
                className="ao-fade-up"
                style={{ '--ao-delay': `${Math.min(i, 8) * 45}ms` }}
                onClick={() => navigate('/zgloszenia', { state: { categoryFilter: c.category } })}
                sx={{
                  p: 2.5,
                  borderRadius: '16px',
                  border: '1px solid rgba(15, 23, 42, 0.06)',
                  cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: 'var(--shadow-card-hover)',
                    borderColor: 'rgba(20, 184, 166, 0.6)',
                  },
                }}
              >
                <Stack direction="row" spacing={1.5} alignItems="center">
                  {/* Kapsuła ikony z miękkim „świeceniem” w kolorze kategorii */}
                  <Box sx={{
                    width: 48, height: 48, borderRadius: '14px', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    bgcolor: `${color}1A`, color,
                    boxShadow: `0 0 0 5px ${color}14, 0 6px 16px -4px ${color}40`,
                    transition: 'box-shadow 0.2s ease, transform 0.2s ease',
                  }}>
                    <Icon size={26} strokeWidth={2.1} />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography fontWeight={800} noWrap>{label}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {c.total} zgłoszeń · {c.resolved} rozwiązanych
                    </Typography>
                  </Box>
                </Stack>
                {/* Pasek udziału kategorii w ogólnej liczbie zgłoszeń */}
                <Box sx={{ mt: 1.5, height: 6, borderRadius: 999, bgcolor: 'rgba(15,23,42,0.05)', overflow: 'hidden' }}>
                  <Box sx={{
                    height: '100%',
                    width: `${Math.round((c.total / maxTotal) * 100)}%`,
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${color}99, ${color})`,
                    transition: 'width 0.4s ease',
                  }} />
                </Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.75 }}>
                  <Chip
                    size="small"
                    label={`${resolvedShare}% rozwiązanych`}
                    sx={{
                      height: 21,
                      fontSize: 11,
                      fontWeight: 700,
                      bgcolor: resolvedShare >= 50 ? 'rgba(67, 160, 71, 0.12)' : 'rgba(15, 23, 42, 0.05)',
                      color: resolvedShare >= 50 ? '#2E7D32' : 'var(--text-secondary)',
                    }}
                  />
                  <Typography variant="caption" sx={{ color: 'var(--accent-turquoise-hover)', fontWeight: 700 }}>
                    Zobacz zgłoszenia →
                  </Typography>
                </Stack>
              </Paper>
            );
          })}
        </Box>
      )}
    </Container>
  );
};

export default TematyPage;
