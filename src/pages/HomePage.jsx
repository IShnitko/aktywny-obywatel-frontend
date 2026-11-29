import { useEffect, lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { Box } from '@mui/material';
import HeroSection from '../components/Home/sections/HeroSection';
import StatsSection from '../components/Home/sections/StatsSection';
import IdeaTopicsSection from '../components/Home/sections/IdeaTopicsSection';
import IdeaVotingSection from '../components/Home/sections/IdeaVotingSection';
import HotTopicsSection from '../components/Home/sections/HotTopicsSection';
import ResultsShowcaseSection from '../components/Home/sections/ResultsShowcaseSection';
import HowItWorksSection from '../components/Home/sections/HowItWorksSection';
const MapResultsSection = lazy(() => import('../components/Home/sections/MapResultsSection'));
import NewsSection from '../components/Home/sections/NewsSection';

// Długa strona główna — zbudowana z modułowych sekcji.
// Obsługuje przewijanie do kotwic (#pomysly, #wyniki, #aktualnosci…)
// po wejściu z linków typu /#wyniki w nagłówku i stopce.
const HomePage = () => {
    const location = useLocation();

    useEffect(() => {
        if (location.hash) {
            const el = document.getElementById(location.hash.slice(1));
            if (el) {
                // krótkie opóźnienie, żeby sekcje zdążyły się wyrenderować
                const timer = setTimeout(() => {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 80);
                return () => clearTimeout(timer);
            }
        }
        return undefined;
    }, [location]);

    return (
        <Box>
            <HeroSection />
            <StatsSection />
            <IdeaTopicsSection />
            <IdeaVotingSection />
            <HotTopicsSection />
            <ResultsShowcaseSection />
            <HowItWorksSection />
            <Suspense fallback={<Box sx={{ minHeight: 320 }} />}>
                <MapResultsSection />
            </Suspense>
            <NewsSection />
        </Box>
    );
};

export default HomePage;
