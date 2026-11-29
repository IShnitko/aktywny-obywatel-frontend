import { useEffect, useRef, useState } from 'react';
import { Box, Typography, Skeleton } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import GroupsIcon from '@mui/icons-material/Groups';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import SectionHeading from '../SectionHeading';
import usePortalData from '../../../hooks/usePortalData';

// Statystyki portalu wyliczane na bieżąco z prawdziwych danych API
// (zgłoszenia + kategorie + ID głosowań/inicjatyw z modułu community).

const useCountUp = (target) => {
    const ref = useRef(null);
    const [value, setValue] = useState(0);

    useEffect(() => {
        const node = ref.current;
        if (!node) return undefined;

        const reducedMotion = typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const finish = () => setValue(target);

        if (reducedMotion || typeof window.IntersectionObserver === 'undefined') {
            finish();
            return undefined;
        }

        let rafId;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();

            const duration = 1300;
            let startTime;
            const step = (now) => {
                if (startTime === undefined) startTime = now;
                const progress = Math.min((now - startTime) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
                setValue(Math.round(target * eased));
                if (progress < 1) rafId = requestAnimationFrame(step);
            };
            rafId = requestAnimationFrame(step);
        }, { threshold: 0.4 });

        observer.observe(node);
        return () => {
            observer.disconnect();
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, [target]);

    return { ref, value };
};

const ICONS = {
    check: <CheckCircleOutlineIcon />,
    report: <ReportProblemOutlinedIcon />,
    hourglass: <HourglassBottomIcon />,
    people: <GroupsIcon />,
    category: <CategoryOutlinedIcon />,
};

const StatCard = ({ stat, accentNavy }) => {
    const { ref, value } = useCountUp(stat.value);

    return (
        <Box
            ref={ref}
            sx={{
                bgcolor: 'var(--surface-white)',
                borderRadius: 'var(--radius-card)',
                boxShadow: 'var(--shadow-card)',
                border: '1px solid rgba(15, 23, 42, 0.06)',
                p: { xs: 2.5, md: 3 },
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5,
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: 'var(--shadow-card-hover)',
                },
            }}
        >
            <Box sx={{
                width: 46, height: 46,
                borderRadius: '12px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                bgcolor: accentNavy ? 'rgba(30, 58, 138, 0.08)' : 'var(--accent-soft)',
                color: accentNavy ? 'var(--text-navy)' : 'var(--accent-turquoise-hover)',
            }}>
                {ICONS[stat.icon] ?? ICONS.check}
            </Box>
            <Typography
                sx={{
                    fontSize: { xs: '1.9rem', md: '2.3rem' },
                    fontWeight: 900,
                    lineHeight: 1,
                    color: accentNavy ? 'var(--text-navy)' : 'var(--accent-turquoise-hover)',
                    fontVariantNumeric: 'tabular-nums',
                }}
            >
                {value.toLocaleString('pl-PL')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                {stat.label}
            </Typography>
        </Box>
    );
};

const StatsSection = () => {
    const { stats, loading } = usePortalData();

    const statsList = [
        { id: 'total', value: stats.total, label: 'Zgłoszonych problemów łącznie', icon: 'report' },
        { id: 'resolved', value: stats.resolved, label: 'Rozwiązanych problemów', icon: 'check' },
        { id: 'in-progress', value: stats.inProgress, label: 'Problemów w trakcie realizacji', icon: 'hourglass' },
        { id: 'initiatives', value: stats.activeInitiatives, label: 'Aktywnych inicjatyw mieszkańców', icon: 'people' },
        { id: 'topics', value: stats.categoriesCount, label: 'Tematów / kategorii zgłoszeń', icon: 'category' },
    ];

    return (
        <Box
            component="section"
            id="statystyki"
            sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 }, py: { xs: 10, md: 14 } }}
        >
            <SectionHeading
                eyebrow="KLUCZOWE LICZBY"
                title="Efekty pracy platformy"
                description="Liczby liczone na bieżąco z danych portalu — każde zgłoszenie i każda kategoria z bazy."
            />
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: {
                    xs: 'repeat(2, 1fr)',
                    sm: 'repeat(3, 1fr)',
                    md: 'repeat(5, 1fr)',
                },
                gap: { xs: 1.5, md: 2.5 },
            }}>
                {loading
                    ? Array.from({ length: 5 }).map((_, i) => (
                        <Box key={i} sx={{
                            bgcolor: 'var(--surface-white)',
                            borderRadius: 'var(--radius-card)',
                            border: '1px solid rgba(15, 23, 42, 0.06)',
                            p: { xs: 2.5, md: 3 },
                        }}>
                            <Skeleton variant="rounded" width={46} height={46} sx={{ borderRadius: '12px', mb: 2 }} />
                            <Skeleton width="60%" height={40} />
                            <Skeleton width="90%" height={16} sx={{ mt: 1 }} />
                        </Box>
                    ))
                    : statsList.map((stat, i) => (
                        <StatCard key={stat.id} stat={stat} accentNavy={i % 2 === 1} />
                    ))}
            </Box>
        </Box>
    );
};

export default StatsSection;
