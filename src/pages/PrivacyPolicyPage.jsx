// PrivacyPolicyPage.jsx — Polityka prywatności i ochrony danych (RODO) (/polityka-prywatnosci).
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { useLanguage } from '../i18n/LanguageContext';
import InfoPageLayout, { InfoSection } from '../components/Common/InfoPageLayout';

const PrivacyPolicyPage = () => {
    const { t } = useLanguage();

    const sections = [
        { title: t('pages.privacy.s1Title'), items: [t('pages.privacy.s1a'), t('pages.privacy.s1b'), t('pages.privacy.s1c')] },
        { title: t('pages.privacy.s2Title'), items: [t('pages.privacy.s2a'), t('pages.privacy.s2b')] },
        { title: t('pages.privacy.s3Title'), items: [t('pages.privacy.s3a'), t('pages.privacy.s3b'), t('pages.privacy.s3c')] },
        { title: t('pages.privacy.s4Title'), items: [t('pages.privacy.s4a'), t('pages.privacy.s4b'), t('pages.privacy.s4c')] },
        { title: t('pages.privacy.s5Title'), items: [t('pages.privacy.s5a'), t('pages.privacy.s5b'), t('pages.privacy.s5c')] },
    ];

    return (
        <InfoPageLayout
            icon={<ShieldOutlinedIcon sx={{ fontSize: 30, color: '#fff' }} />}
            title={t('pages.privacy.title')}
            subtitle={t('pages.privacy.subtitle')}
        >
            {sections.map((s) => (
                <InfoSection key={s.title} title={s.title} items={s.items} />
            ))}
        </InfoPageLayout>
    );
};

export default PrivacyPolicyPage;
