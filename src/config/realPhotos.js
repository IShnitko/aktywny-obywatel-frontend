// realPhotos.js — PRAWDZIWE fotografie Wrocławia i typowych problemów
// miejskich z Wikimedia Commons (licencje CC BY-SA / CC0 / Public Domain).
// Zastępują wcześniejsze ilustracje SVG w kartach dzielnic i zgłoszeń,
// którym brak załącznika w bazie. Każde zdjęcie niesie wymaganą atrybucję
// autora i licencję (wyświetlaną jako badge na fotografii).
// Dane: Wikimedia Commons API (https://commons.wikimedia.org), pobrano 2026-11-14.

/** Zdjęcia pięciu głównych dzielnic Wrocławia. */
export const DISTRICT_REAL_PHOTOS = {
    'Stare Miasto': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/80/Kamienice%2C_Rynek_Ratusz%2C_Wroc%C5%82aw_%282026-01-15%29.jpg/1280px-Kamienice%2C_Rynek_Ratusz%2C_Wroc%C5%82aw_%282026-01-15%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Olgierd Rudak',
        author: 'Olgierd Rudak',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Kamienice,_Rynek_Ratusz,_Wrocław_(2026-01-15).jpg',
    },
    'Śródmieście': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Wroclaw-_Hala_Stulecia%2C_widok_od_frontu.jpg/1280px-Wroclaw-_Hala_Stulecia%2C_widok_od_frontu.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 3.0 pl) — Jar.ciurus',
        author: 'Jar.ciurus',
        license: 'CC BY-SA 3.0 pl',
        page: 'https://commons.wikimedia.org/wiki/File:Wroclaw-_Hala_Stulecia,_widok_od_frontu.jpg',
    },
    'Krzyki': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Wroclaw-_Park_Poludniowy-_fontanny_01.jpg/1280px-Wroclaw-_Park_Poludniowy-_fontanny_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 3.0 pl) — Jar.ciurus',
        author: 'Jar.ciurus',
        license: 'CC BY-SA 3.0 pl',
        page: 'https://commons.wikimedia.org/wiki/File:Wroclaw-_Park_Poludniowy-_fontanny_01.jpg',
    },
    'Fabryczna': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Municipal_stadium_in_Wroclaw.jpg/1280px-Municipal_stadium_in_Wroclaw.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY 2.0) — Łukasz Czyżykowski',
        author: 'Łukasz Czyżykowski',
        license: 'CC BY 2.0',
        page: 'https://commons.wikimedia.org/wiki/File:Municipal_stadium_in_Wroclaw.jpg',
    },
    'Psie Pole': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Wroclaw_Psie_Pole_Rynek.jpg/1280px-Wroclaw_Psie_Pole_Rynek.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Pan.iks',
        author: 'Pan.iks',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Wroclaw_Psie_Pole_Rynek.jpg',
    },
};

/** Tematyczne fotografie problemów miejskich — wg kategorii zgłoszenia. */
export const CATEGORY_REAL_PHOTOS = {
    'roads': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Bielsko-Bia%C5%82a%2C_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg/1280px-Bielsko-Bia%C5%82a%2C_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Kamil Czaiński',
        author: 'Kamil Czaiński',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Bielsko-Biała,_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg',
    },
    'sidewalk': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Bielsko-Bia%C5%82a%2C_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg/1280px-Bielsko-Bia%C5%82a%2C_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Kamil Czaiński',
        author: 'Kamil Czaiński',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Bielsko-Biała,_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg',
    },
    'lighting': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/Cobblestone_street_night_-_Panorama_%28Greg_Zaal_and_Jandre_van_Heerden_via_Poly_Haven%29.jpg/1280px-Cobblestone_street_night_-_Panorama_%28Greg_Zaal_and_Jandre_van_Heerden_via_Poly_Haven%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC0) — Greg Zaal (All) Jandre van Heerden (Backplat',
        author: 'Greg Zaal (All) Jandre van Heerden (Backplat',
        license: 'CC0',
        page: 'https://commons.wikimedia.org/wiki/File:Cobblestone_street_night_-_Panorama_(Greg_Zaal_and_Jandre_van_Heerden_via_Poly_Haven).jpg',
    },
    'hate-speech': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Graffiti_vandalism_Stratford_City_Great_Eastern_Road_London_England_01.jpg/1280px-Graffiti_vandalism_Stratford_City_Great_Eastern_Road_London_England_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Acabashi',
        author: 'Acabashi',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Graffiti_vandalism_Stratford_City_Great_Eastern_Road_London_England_01.jpg',
    },
    'graffiti': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Graffiti_vandalism_Stratford_City_Great_Eastern_Road_London_England_01.jpg/1280px-Graffiti_vandalism_Stratford_City_Great_Eastern_Road_London_England_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Acabashi',
        author: 'Acabashi',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Graffiti_vandalism_Stratford_City_Great_Eastern_Road_London_England_01.jpg',
    },
    'cleaning': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/Commercial_waste_bins_rubbish_Lordship_Lane_Tottenham%2C_London%2C_England_2.jpg/1280px-Commercial_waste_bins_rubbish_Lordship_Lane_Tottenham%2C_London%2C_England_2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Acabashi',
        author: 'Acabashi',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Commercial_waste_bins_rubbish_Lordship_Lane_Tottenham,_London,_England_2.jpg',
    },
    'waste-burning': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/Commercial_waste_bins_rubbish_Lordship_Lane_Tottenham%2C_London%2C_England_2.jpg/1280px-Commercial_waste_bins_rubbish_Lordship_Lane_Tottenham%2C_London%2C_England_2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Acabashi',
        author: 'Acabashi',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Commercial_waste_bins_rubbish_Lordship_Lane_Tottenham,_London,_England_2.jpg',
    },
    'illegal-dumping': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Dzikie_wysypisko_odpad%C3%B3w_w_Choroniu_11.04.2021_pl.jpg/1280px-Dzikie_wysypisko_odpad%C3%B3w_w_Choroniu_11.04.2021_pl.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Pleple2000',
        author: 'Pleple2000',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Dzikie_wysypisko_odpadów_w_Choroniu_11.04.2021_pl.jpg',
    },
    'greenery': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Park_Szczytnicki_Drzewa.jpg/1280px-Park_Szczytnicki_Drzewa.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Unknown authorUnknown author',
        author: 'Unknown authorUnknown author',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Park_Szczytnicki_Drzewa.jpg',
    },
    'animals': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Park_Szczytnicki_Drzewa.jpg/1280px-Park_Szczytnicki_Drzewa.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Unknown authorUnknown author',
        author: 'Unknown authorUnknown author',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Park_Szczytnicki_Drzewa.jpg',
    },
    'water': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/58/Floods%2C_or_large_puddles%2C_approaching_the_A1_-_geograph.org.uk_-_3780480.jpg/1280px-Floods%2C_or_large_puddles%2C_approaching_the_A1_-_geograph.org.uk_-_3780480.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 2.0) — Russel Wills',
        author: 'Russel Wills',
        license: 'CC BY-SA 2.0',
        page: 'https://commons.wikimedia.org/wiki/File:Floods,_or_large_puddles,_approaching_the_A1_-_geograph.org.uk_-_3780480.jpg',
    },
    'waterways': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Wroclaw_-_Piotr_Wlostowic_Boulevard%2C_Tumski_bridge_and_Ostrow_Tumski%2C_2019-05-10_14-33.jpg/1280px-Wroclaw_-_Piotr_Wlostowic_Boulevard%2C_Tumski_bridge_and_Ostrow_Tumski%2C_2019-05-10_14-33.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Pawlosck',
        author: 'Pawlosck',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Wroclaw_-_Piotr_Wlostowic_Boulevard,_Tumski_bridge_and_Ostrow_Tumski,_2019-05-10_14-33.jpg',
    },
    'transport': 
    {
        url: 'https://upload.wikimedia.org/wikipedia/commons/0/07/Bus_tram_stop_in_Wroc%C5%82aw_%2815674630103%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 2.0) — Janusz Jakubowski from Warsaw, Poland',
        author: 'Janusz Jakubowski from Warsaw, Poland',
        license: 'CC BY-SA 2.0',
        page: 'https://commons.wikimedia.org/wiki/File:Bus_tram_stop_in_Wrocław_(15674630103).jpg',
    },
    'railway': 
    {
        url: 'https://upload.wikimedia.org/wikipedia/commons/0/07/Bus_tram_stop_in_Wroc%C5%82aw_%2815674630103%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 2.0) — Janusz Jakubowski from Warsaw, Poland',
        author: 'Janusz Jakubowski from Warsaw, Poland',
        license: 'CC BY-SA 2.0',
        page: 'https://commons.wikimedia.org/wiki/File:Bus_tram_stop_in_Wrocław_(15674630103).jpg',
    },
    'parking': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/A_view_in_the_street_Plantage_Muidergracht_in_Amsterdam%2C_near_the_Hortus_Botanicus%3B_high_resolution_image_by_FotoDutch_in_June_2013..jpg/1280px-A_view_in_the_street_Plantage_Muidergracht_in_Amsterdam%2C_near_the_Hortus_Botanicus%3B_high_resolution_image_by_FotoDutch_in_June_2013..jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 3.0) — Fons Heijnsbroek',
        author: 'Fons Heijnsbroek',
        license: 'CC BY-SA 3.0',
        page: 'https://commons.wikimedia.org/wiki/File:A_view_in_the_street_Plantage_Muidergracht_in_Amsterdam,_near_the_Hortus_Botanicus;_high_resolution_image_by_FotoDutch_in_June_2013..jpg',
    },
    'no-entry': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/A_view_in_the_street_Plantage_Muidergracht_in_Amsterdam%2C_near_the_Hortus_Botanicus%3B_high_resolution_image_by_FotoDutch_in_June_2013..jpg/1280px-A_view_in_the_street_Plantage_Muidergracht_in_Amsterdam%2C_near_the_Hortus_Botanicus%3B_high_resolution_image_by_FotoDutch_in_June_2013..jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 3.0) — Fons Heijnsbroek',
        author: 'Fons Heijnsbroek',
        license: 'CC BY-SA 3.0',
        page: 'https://commons.wikimedia.org/wiki/File:A_view_in_the_street_Plantage_Muidergracht_in_Amsterdam,_near_the_Hortus_Botanicus;_high_resolution_image_by_FotoDutch_in_June_2013..jpg',
    },
    'power-outage': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/Cobblestone_street_night_-_Panorama_%28Greg_Zaal_and_Jandre_van_Heerden_via_Poly_Haven%29.jpg/1280px-Cobblestone_street_night_-_Panorama_%28Greg_Zaal_and_Jandre_van_Heerden_via_Poly_Haven%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC0) — Greg Zaal (All) Jandre van Heerden (Backplat',
        author: 'Greg Zaal (All) Jandre van Heerden (Backplat',
        license: 'CC0',
        page: 'https://commons.wikimedia.org/wiki/File:Cobblestone_street_night_-_Panorama_(Greg_Zaal_and_Jandre_van_Heerden_via_Poly_Haven).jpg',
    },
    'safety': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Bielsko-Bia%C5%82a%2C_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg/1280px-Bielsko-Bia%C5%82a%2C_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Kamil Czaiński',
        author: 'Kamil Czaiński',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Bielsko-Biała,_ulica_Widok_-_uszkodzona_dziurawa_droga_01.jpg',
    },
    'other': 
    {
        url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Wroclaw_-_Piotr_Wlostowic_Boulevard%2C_Tumski_bridge_and_Ostrow_Tumski%2C_2019-05-10_14-33.jpg/1280px-Wroclaw_-_Piotr_Wlostowic_Boulevard%2C_Tumski_bridge_and_Ostrow_Tumski%2C_2019-05-10_14-33.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
        attribution: 'Fot. Wikimedia Commons (CC BY-SA 4.0) — Pawlosck',
        author: 'Pawlosck',
        license: 'CC BY-SA 4.0',
        page: 'https://commons.wikimedia.org/wiki/File:Wroclaw_-_Piotr_Wlostowic_Boulevard,_Tumski_bridge_and_Ostrow_Tumski,_2019-05-10_14-33.jpg',
    },
};

/** Zwraca zdjęcie dzielnicy (albo null, gdy brak w mapie). */
export const districtRealPhoto = (name) => DISTRICT_REAL_PHOTOS[name] ?? null;

/** Zwraca tematyczne zdjęcie kategorii (albo null). */
export const categoryRealPhoto = (categoryId) =>
    CATEGORY_REAL_PHOTOS[String(categoryId ?? '').toLowerCase()] ?? null;

export default categoryRealPhoto;