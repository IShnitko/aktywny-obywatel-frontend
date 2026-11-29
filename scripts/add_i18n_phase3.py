# -*- coding: utf-8 -*-
"""Faza 3: dodaje klucze i18n dostępności do locales {pl,en,ru}.json.
Round-trip JSON z zachowaniem CRLF i wcięcia 2 spacje."""
import json, io, sys

BASE = r"C:\Users\ilysh\Documents\уник\dyplom\aktywny-obywatel-frontend\src\locales"

FOOTER_ACCESSIBILITY = {
    "pl": "Deklaracja dostępności",
    "en": "Accessibility declaration",
    "ru": "Декларация доступности",
}

A11Y = {
    "pl": {
        "skipToContent": "Przejdź do treści głównej",
        "panel": {
            "title": "Dostępność",
            "highContrast": "Wysoki kontrast",
            "fontSize": "Rozmiar tekstu",
        },
        "mapa": {
            "pageTitle": "Mapa zgłoszeń",
            "viewLabel": "Sposób przeglądania",
            "viewMap": "Mapa",
            "viewList": "Lista (dostępna z klawiatury)",
            "listTitle": "Zgłoszenia — lista",
            "listEmpty": "Brak zgłoszeń spełniających wybrane filtry.",
            "openReport": "Otwórz zgłoszenie",
            "reportsInView": "{{count}} zgłoszeń w widoku",
            "loadingReports": "Ładowanie zgłoszeń…",
            "listHint": "Lista zawiera te same filtry co mapa — wszystkie działania są dostępne z klawiatury i czytnika ekranu.",
        },
        "decl": {
            "title": "Deklaracja dostępności cyfrowej",
            "subtitle": "Informacja o dostępności cyfrowej serwisu {{name}}, sporządzona zgodnie z ustawą z 4 kwietnia 2019 r. o dostępności cyfrowej stron internetowych i aplikacji mobilnych podmiotów publicznych.",
            "symbolHint": "Serwis udostępnia funkcje pomocnicze: nawigację z klawiatury, wysoki kontrast, powiększenie tekstu do 150% oraz wsparcie czytników ekranu.",
            "podmiot": "Podmiot zapewniający dostępność cyfrową",
            "url": "Adres internetowy serwisu",
            "dataPublikacja": "Data publikacji serwisu",
            "dataAktualizacja": "Data ostatniej aktualizacji serwisu",
            "status": "Status dostępności cyfrowej",
            "statusValue": "Serwis jest częściowo zgodny z normą WCAG 2.1 poziom AA",
            "statusDetails": "Część elementów serwisu może nie być jeszcze w pełni dostępna:",
            "statusItem1": "niektóre mapy i materiały wideo mogą nie mieć pełnych alternatyw tekstowych;",
            "statusItem2": "fragmenty starszych dokumentów PDF mogą być nieoznakowane.",
            "statusAlternatives": "Treści niedostępne mają alternatywne formy — pomocy udziela kontakt podany poniżej.",
            "oswiadczenie": "Treść oświadczenia",
            "oswiadczenieText": "Oświadczenie sporządzono na podstawie samooceny serwisu przeprowadzonej przez podmiot zapewniający dostępność cyfrową. W deklaracji uwzględniono kryteria zgodności WCAG 2.1 poziom AA oraz wymagania ustawy z 4 kwietnia 2019 r. o dostępności cyfrowej stron internetowych i aplikacji mobilnych podmiotów publicznych.",
            "metoda": "metoda sporządzenia: samoocena",
            "dataSporzadzenie": "Data sporządzenia oświadczenia",
            "kontakt": "Kontakt w sprawach dostępności",
            "kontaktIntro": "Każdy ma prawo wystąpić z żądaniem zapewnienia dostępności cyfrowej tego serwisu lub jego elementów. Prosimy o kontakt:",
            "kontaktAplikacja": "Na żądanie zapewnienia dostępności odpowiadamy niezwłocznie, najpóźniej w ciągu 7 dni od dnia wystąpienia z żądaniem. Jeżeli termin ten nie jest możliwy, informujemy o najbliższym terminie realizacji, który nie może być dłuższy niż 2 miesiące od daty żądania. Data aktualizacji informacji: {{date}}.",
            "procedura": "Procedura bez barier",
            "proceduraText": "W przypadku gdy podmiot odmówi realizacji żądania zapewnienia dostępności cyfrowej, użytkownik może skorzystać z procedury „bez barier”:",
            "proceduraSteps": [
                "Złożyć wniosek o zapewnienie dostępności cyfrowej elementu serwisu (e-mail lub telefon z sekcji „Kontakt w sprawach dostępności”).",
                "Po odmowie złożyć wniosek o udostępnienie niedostępnej informacji w alternatywnej formie.",
                "W przypadku odmowy lub braku reakcji na żądanie w terminie — złożyć wniosek o interwencję do Rzecznika Praw Obywatelskich."
            ],
            "architektura": "Dostępność architektoniczna siedziby",
            "architekturaIntro": "Siedziba podmiotu zapewniającego dostępność cyfrową:",
            "architekturaItems": [
                "wejście do budynku od frontu, dostępne dla osób na wózkach;",
                "windą dostępna na wszystkie kondygnacje budynku;",
                "parking dla osób z niepełnosprawnościami przy wejściu do budynku;",
                "toaleta dostosowana do potrzeb osób z niepełnosprawnościami."
            ],
            "appealTitle": "Skarga na brak dostępności cyfrowej",
            "appealText": "Każdy ma prawo złożyć skargę na podmiot publiczny z powodu braku zapewnienia dostępności cyfrowej. Skargę składa się za pośrednictwem poczty elektronicznej na adres kontaktowy wskazany w sekcji „Kontakt w sprawach dostępności”. Jeżeli jest to konieczne, można skorzystać z pomocy kancelaryjnej albo udokumentować ustnie treść skargi w urzędzie.",
            "footerNote": "Deklaracja zaktualizowana: {{date}}",
        },
    },
    "en": {
        "skipToContent": "Skip to main content",
        "panel": {
            "title": "Accessibility",
            "highContrast": "High contrast",
            "fontSize": "Text size",
        },
        "mapa": {
            "pageTitle": "Report map",
            "viewLabel": "Browsing mode",
            "viewMap": "Map",
            "viewList": "List (keyboard-accessible)",
            "listTitle": "Reports — list",
            "listEmpty": "No reports match the selected filters.",
            "openReport": "Open report",
            "reportsInView": "{{count}} reports in view",
            "loadingReports": "Loading reports…",
            "listHint": "The list uses the same filters as the map — every action is available via keyboard and screen reader.",
        },
        "decl": {
            "title": "Digital accessibility declaration",
            "subtitle": "Digital accessibility information for the {{name}} service, prepared in accordance with the Polish Act of 4 April 2019 on digital accessibility of websites and mobile applications by public entities.",
            "symbolHint": "The service provides assistive features: keyboard navigation, high contrast, text scaling up to 150% and screen reader support.",
            "podmiot": "Entity ensuring digital accessibility",
            "url": "Internet address of the service",
            "dataPublikacja": "Publication date of the service",
            "dataAktualizacja": "Date of the last service update",
            "status": "Digital accessibility status",
            "statusValue": "The service is partially compliant with WCAG 2.1 level AA",
            "statusDetails": "Some elements of the service may not be fully accessible yet:",
            "statusItem1": "some maps and video materials may lack full text alternatives;",
            "statusItem2": "fragments of older PDF documents may be untagged.",
            "statusAlternatives": "Inaccessible content is available in alternative forms — the contact below will provide assistance.",
            "oswiadczenie": "Content of the declaration",
            "oswiadczenieText": "The declaration was prepared on the basis of a self-assessment of the service carried out by the entity ensuring digital accessibility. The declaration takes into account WCAG 2.1 level AA conformance criteria and the requirements of the Polish Act of 4 April 2019 on digital accessibility.",
            "metoda": "preparation method: self-assessment",
            "dataSporzadzenie": "Date of preparation of the declaration",
            "kontakt": "Accessibility contact",
            "kontaktIntro": "Everyone has the right to request digital accessibility of this service or its elements. Please contact us:",
            "kontaktAplikacja": "We respond to accessibility requests without undue delay, no later than 7 days from the date of the request. If this deadline is not possible, we will inform you of the nearest date of fulfilment, which may not exceed 2 months from the date of the request. Information updated: {{date}}.",
            "procedura": "Barrier-free procedure",
            "proceduraText": "If the entity refuses to fulfil the request for digital accessibility, the user may use the “barrier-free” procedure:",
            "proceduraSteps": [
                "Submit a request to provide digital accessibility of a service element (e-mail or phone from the “Accessibility contact” section).",
                "After a refusal, submit a request to provide the inaccessible information in an alternative form.",
                "In case of refusal or no response within the deadline — submit an intervention request to the Polish Ombudsman."
            ],
            "architektura": "Architectural accessibility of the premises",
            "architekturaIntro": "The seat of the entity ensuring digital accessibility:",
            "architekturaItems": [
                "front entrance accessible for wheelchair users;",
                "a lift available to all floors of the building;",
                "parking for people with disabilities near the entrance;",
                "a toilet adapted to the needs of people with disabilities."
            ],
            "appealTitle": "Complaint about lack of digital accessibility",
            "appealText": "Everyone has the right to file a complaint against a public entity for failure to ensure digital accessibility. The complaint is submitted by e-mail to the contact address indicated in the “Accessibility contact” section. If necessary, administrative assistance may be used or the content of the complaint may be documented orally at the office.",
            "footerNote": "Declaration updated: {{date}}",
        },
    },
    "ru": {
        "skipToContent": "Перейти к основному содержимому",
        "panel": {
            "title": "Доступность",
            "highContrast": "Высокий контраст",
            "fontSize": "Размер текста",
        },
        "mapa": {
            "pageTitle": "Карта обращений",
            "viewLabel": "Способ просмотра",
            "viewMap": "Карта",
            "viewList": "Список (доступен с клавиатуры)",
            "listTitle": "Обращения — список",
            "listEmpty": "Обращений, отвечающих выбранным фильтрам, нет.",
            "openReport": "Открыть обращение",
            "reportsInView": "Обращений в области: {{count}}",
            "loadingReports": "Загрузка обращений…",
            "listHint": "Список использует те же фильтры, что и карта, — все действия доступны с клавиатуры и экранных дикторов.",
        },
        "decl": {
            "title": "Декларация цифровой доступности",
            "subtitle": "Информация о цифровой доступности сервиса {{name}}, подготовленная в соответствии с польским законом от 4 апреля 2019 года о цифровой доступности веб-сайтов и мобильных приложений публичных субъектов.",
            "symbolHint": "Сервис предоставляет вспомогательные функции: навигацию с клавиатуры, высокий контраст, масштабирование текста до 150% и поддержку экранных дикторов.",
            "podmiot": "Субъект, обеспечивающий цифровую доступность",
            "url": "Интернет-адрес сервиса",
            "dataPublikacja": "Дата публикации сервиса",
            "dataAktualizacja": "Дата последнего обновления сервиса",
            "status": "Статус цифровой доступности",
            "statusValue": "Сервис частично соответствует стандарту WCAG 2.1 уровня AA",
            "statusDetails": "Некоторые элементы сервиса могут быть ещё не полностью доступны:",
            "statusItem1": "отдельные карты и видеоматериалы могут не иметь полных текстовых альтернатив;",
            "statusItem2": "фрагменты старых PDF-документов могут быть неразмечены.",
            "statusAlternatives": "Недоступный контент предоставляется в альтернативных формах — помощь оказывают по контактам ниже.",
            "oswiadczenie": "Содержание заявления",
            "oswiadczenieText": "Заявление подготовлено на основе самооценки сервиса, проведённой субъектом, обеспечивающим цифровую доступность. В декларации учтены критерии соответствия WCAG 2.1 уровня AA и требования польского закона от 4 апреля 2019 года о цифровой доступности.",
            "metoda": "способ подготовки: самооценка",
            "dataSporzadzenie": "Дата подготовки заявления",
            "kontakt": "Контакты по вопросам доступности",
            "kontaktIntro": "Каждый имеет право потребовать обеспечить цифровую доступность этого сервиса или его элементов. Свяжитесь с нами:",
            "kontaktAplikacja": "На требование обеспечить доступность отвечаем незамедлительно, но не позднее 7 дней со дня обращения. Если этот срок невозможен, сообщаем ближайший срок реализации, который не может превышать 2 месяца со дня обращения. Дата обновления информации: {{date}}.",
            "procedura": "Процедура «без барьеров»",
            "proceduraText": "Если субъект откажется выполнить требование обеспечить цифровую доступность, пользователь может воспользоваться процедурой «без барьеров»:",
            "proceduraSteps": [
                "Подать заявление об обеспечении цифровой доступности элемента сервиса (e-mail или телефон из раздела «Контакты по вопросам доступности»).",
                "После отказа подать заявление о предоставлении недоступной информации в альтернативной форме.",
                "При отказе или отсутствии ответа в срок — подать заявление о вмешательстве к Омбудсмену по правам граждан (Rzecznik Praw Obywatelskich)."
            ],
            "architektura": "Архитектурная доступность здания",
            "architekturaIntro": "Здание субъекта, обеспечивающего цифровую доступность:",
            "architekturaItems": [
                "вход в здание с фасада, доступный для людей на колясках;",
                "лифт до всех этажей здания;",
                "парковка для людей с инвалидностью у входа в здание;",
                "туалет, адаптированный для людей с инвалидностью."
            ],
            "appealTitle": "Жалоба на отсутствие цифровой доступности",
            "appealText": "Каждый имеет право подать жалобу на публичный субъект за необеспечение цифровой доступности. Жалоба подаётся по электронной почте на контактный адрес, указанный в разделе «Контакты по вопросам доступности». При необходимости можно воспользоваться канцелярской помощью либо письменно задокументировать содержание жалобы в офисе.",
            "footerNote": "Декларация обновлена: {{date}}",
        },
    },
}

def patch(path, lang):
    with io.open(path, "r", encoding="utf-8", newline="") as f:
        raw = f.read()
    data = json.loads(raw)
    data.setdefault("footer", {}).setdefault("links", {})["accessibility"] = FOOTER_ACCESSIBILITY[lang]
    data["a11y"] = A11Y[lang]
    out = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    # zachowaj CRLF jak w oryginale
    if "\r\n" in raw:
        out = out.replace("\n", "\r\n")
    with io.open(path, "w", encoding="utf-8", newline="") as f:
        f.write(out)
    print(f"{lang}: ok ({len(out)} bytes)")

patch(BASE + r"\pl.json", "pl")
patch(BASE + r"\en.json", "en")
patch(BASE + r"\ru.json", "ru")
