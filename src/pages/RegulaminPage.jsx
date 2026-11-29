// RegulaminPage.jsx — Regulamin przetwarzania informacji na portalu (/regulamin).
import { Box } from '@mui/material';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import { useLanguage } from '../i18n/LanguageContext';
import InfoPageLayout, { InfoSection } from '../components/Common/InfoPageLayout';

const RegulaminPage = () => {
    const { t } = useLanguage();

    const sections = [
        { title: t('pages.regulamin.s1Title'), items: [t('pages.regulamin.s1a'), t('pages.regulamin.s1b'), t('pages.regulamin.s1c'), t('pages.regulamin.s1d')] },
        { title: t('pages.regulamin.s2Title'), items: [t('pages.regulamin.s2a'), t('pages.regulamin.s2b'), t('pages.regulamin.s2c')] },
        { title: t('pages.regulamin.s3Title'), items: [t('pages.regulamin.s3a'), { text: t('pages.regulamin.s3b', { min: 3 }) }, t('pages.regulamin.s3c'), t('pages.regulamin.s3d')] },
        { title: t('pages.regulamin.s4Title'), items: [t('pages.regulamin.s4a'), t('pages.regulamin.s4b'), t('pages.regulamin.s4c')] },
        { title: t('pages.regulamin.s5Title'), items: [t('pages.regulamin.s5a'), t('pages.regulamin.s5b'), t('pages.regulamin.s5c')] },
    ];

    return (
        <InfoPageLayout
            icon={<GavelOutlinedIcon sx={{ fontSize: 30, color: '#fff' }} />}
            title={t('pages.regulamin.title')}
            subtitle={t('pages.regulamin.subtitle')}
        >
            {sections.map((s) => (
                <InfoSection key={s.title} title={s.title} items={s.items.map((i) => (typeof i === 'string' ? i : i.text))} />
            ))}
        </InfoPageLayout>
    );
};

export default RegulaminPage;
