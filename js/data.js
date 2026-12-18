/* ==========================================================================
   مدرستي (Madrasati) - Fully Trilingual Algerian Tutoring Data (AR / FR / EN)
   ========================================================================== */

window.MADRASATI_DATA = {
  levels: [
    { id: "primary", ar: "الابتدائي", fr: "Primaire", en: "Primary", grades: { ar: "السنة 1 إلى 5", fr: "1ère à 5ème AP", en: "Grades 1–5" } },
    { id: "middle", ar: "المتوسط (BEM)", fr: "Moyen (BEM)", en: "Middle (BEM)", grades: { ar: "السنة 1 إلى 4 متوسط", fr: "1ère à 4ème AM", en: "Grades 6–9" } },
    { id: "high", ar: "الثانوي", fr: "Secondaire", en: "High School", grades: { ar: "1 و 2 ثانوي", fr: "1ère & 2ème AS", en: "Grades 10–11" } },
    { id: "bac", ar: "الباكالوريا (BAC)", fr: "Baccalauréat (BAC)", en: "Baccalaureate (BAC)", grades: { ar: "تحضير شامل للباكالوريا", fr: "Préparation BAC", en: "BAC Prep" } }
  ],

  subjects: [
    { id: "math", symbol: "∑", ar: "الرياضيات", fr: "Mathématiques", en: "Mathematics" },
    { id: "physics", symbol: "Φ", ar: "العلوم الفيزيائية", fr: "Sciences Physiques", en: "Physics & Chemistry" },
    { id: "svt", symbol: "SVT", ar: "علوم الطبيعة والحياة", fr: "Sciences Naturelles", en: "Life Sciences (SVT)" },
    { id: "arabic", symbol: "ض", ar: "اللغة العربية وآدابها", fr: "Langue Arabe", en: "Arabic Language" },
    { id: "french", symbol: "Fr", ar: "اللغة الفرنسية", fr: "Langue Française", en: "French Language" },
    { id: "english", symbol: "En", ar: "اللغة الإنجليزية", fr: "Langue Anglaise", en: "English Language" },
    { id: "islamic", symbol: "☪", ar: "العلوم الإسلامية", fr: "Sciences Islamiques", en: "Islamic Sciences" },
    { id: "history", symbol: "⌘", ar: "التاريخ والجغرافيا", fr: "Histoire-Géo", en: "History & Geography" },
    { id: "civic", symbol: "⚖", ar: "التربية المدنية", fr: "Éducation Civique", en: "Civic Education" },
    { id: "philosophy", symbol: "Ψ", ar: "الفلسفة", fr: "Philosophie", en: "Philosophy" },
    { id: "tamazight", symbol: "ⵣ", ar: "اللغة الأمازيغية", fr: "Langue Amazighe", en: "Tamazight Language" },
    { id: "spanish", symbol: "Es", ar: "اللغة الإسبانية", fr: "Langue Espagnole", en: "Spanish Language" },
    { id: "german", symbol: "De", ar: "اللغة الألمانية", fr: "Langue Allemande", en: "German Language" },
    { id: "italian", symbol: "It", ar: "اللغة الإيطالية", fr: "Langue Italienne", en: "Italian Language" },
    { id: "accounting", symbol: "₮", ar: "التسيير المحاسبي والمالي", fr: "Comptabilité & Finance", en: "Accounting & Finance" },
    { id: "economics", symbol: "€", ar: "الاقتصاد والمناجمنت", fr: "Économie & Management", en: "Economics & Management" },
    { id: "law", symbol: "§", ar: "القانون", fr: "Droit", en: "Law" },
    { id: "tech", symbol: "⚙", ar: "التكنولوجيا والهندسة", fr: "Technologie & Génie", en: "Technology & Engineering" },
    { id: "cs", symbol: "{ }", ar: "المعلوماتية", fr: "Informatique", en: "Computer Science" }
  ],

  wilayas: [
    { code: 1, ar: "أدرار", fr: "Adrar", en: "Adrar" },
    { code: 2, ar: "الشلف", fr: "Chlef", en: "Chlef" },
    { code: 3, ar: "الأغواط", fr: "Laghouat", en: "Laghouat" },
    { code: 4, ar: "أم البواقي", fr: "Oum El Bouaghi", en: "Oum El Bouaghi" },
    { code: 5, ar: "باتنة", fr: "Batna", en: "Batna" },
    { code: 6, ar: "بجاية", fr: "Béjaïa", en: "Bejaia" },
    { code: 7, ar: "بسكرة", fr: "Biskra", en: "Biskra" },
    { code: 8, ar: "بشار", fr: "Béchar", en: "Bechar" },
    { code: 9, ar: "البليدة", fr: "Blida", en: "Blida" },
    { code: 10, ar: "البويرة", fr: "Bouira", en: "Bouira" },
    { code: 11, ar: "تمنراست", fr: "Tamanrasset", en: "Tamanrasset" },
    { code: 12, ar: "تبسة", fr: "Tébessa", en: "Tebessa" },
    { code: 13, ar: "تلمسان", fr: "Tlemcen", en: "Tlemcen" },
    { code: 14, ar: "تيارت", fr: "Tiaret", en: "Tiaret" },
    { code: 15, ar: "تيزي وزو", fr: "Tizi Ouzou", en: "Tizi Ouzou" },
    { code: 16, ar: "الجزائر العاصمة", fr: "Alger", en: "Algiers" },
    { code: 17, ar: "الجلفة", fr: "Djelfa", en: "Djelfa" },
    { code: 18, ar: "جيجل", fr: "Jijel", en: "Jijel" },
    { code: 19, ar: "سطيف", fr: "Sétif", en: "Setif" },
    { code: 20, ar: "سعيدة", fr: "Saïda", en: "Saida" },
    { code: 21, ar: "سكيكدة", fr: "Skikda", en: "Skikda" },
    { code: 22, ar: "سيدي بلعباس", fr: "Sidi Bel Abbès", en: "Sidi Bel Abbes" },
    { code: 23, ar: "عنابة", fr: "Annaba", en: "Annaba" },
    { code: 24, ar: "قالمة", fr: "Guelma", en: "Guelma" },
    { code: 25, ar: "قسنطينة", fr: "Constantine", en: "Constantine" },
    { code: 26, ar: "المدية", fr: "Médéa", en: "Medea" },
    { code: 27, ar: "مستغانم", fr: "Mostaganem", en: "Mostaganem" },
    { code: 28, ar: "المسيلة", fr: "M'Sila", en: "M'Sila" },
    { code: 29, ar: "معسكر", fr: "Mascara", en: "Mascara" },
    { code: 30, ar: "ورقلة", fr: "Ouargla", en: "Ouargla" },
    { code: 31, ar: "وهران", fr: "Oran", en: "Oran" },
    { code: 32, ar: "البيض", fr: "El Bayadh", en: "El Bayadh" },
    { code: 33, ar: "إليزي", fr: "Illizi", en: "Illizi" },
    { code: 34, ar: "برج بوعريريج", fr: "Bordj Bou Arréridj", en: "Bordj Bou Arreridj" },
    { code: 35, ar: "بومرداس", fr: "Boumerdès", en: "Boumerdes" },
    { code: 36, ar: "الطارف", fr: "El Tarf", en: "El Tarf" },
    { code: 37, ar: "تندوف", fr: "Tindouf", en: "Tindouf" },
    { code: 38, ar: "تيسمسيلت", fr: "Tissemsilt", en: "Tissemsilt" },
    { code: 39, ar: "الوادي", fr: "El Oued", en: "El Oued" },
    { code: 40, ar: "خنشلة", fr: "Khenchela", en: "Khenchela" },
    { code: 41, ar: "سوق أهراس", fr: "Souk Ahras", en: "Souk Ahras" },
    { code: 42, ar: "تيبازة", fr: "Tipaza", en: "Tipaza" },
    { code: 43, ar: "ميلة", fr: "Mila", en: "Mila" },
    { code: 44, ar: "عين الدفلى", fr: "Aïn Defla", en: "Ain Defla" },
    { code: 45, ar: "النعامة", fr: "Naâma", en: "Naama" },
    { code: 46, ar: "عين تموشنت", fr: "Aïn Témouchent", en: "Ain Temouchent" },
    { code: 47, ar: "غرداية", fr: "Ghardaïa", en: "Ghardaia" },
    { code: 48, ar: "غليزان", fr: "Relizane", en: "Relizane" },
    { code: 49, ar: "تيميمون", fr: "Timimoun", en: "Timimoun" },
    { code: 50, ar: "برج باجي مختار", fr: "Bordj Badji Mokhtar", en: "Bordj Badji Mokhtar" },
    { code: 51, ar: "أولاد جلال", fr: "Ouled Djellal", en: "Ouled Djellal" },
    { code: 52, ar: "بني عباس", fr: "Béni Abbès", en: "Beni Abbes" },
    { code: 53, ar: "عين صالح", fr: "In Salah", en: "In Salah" },
    { code: 54, ar: "عين قزام", fr: "In Guezzam", en: "In Guezzam" },
    { code: 55, ar: "تقرت", fr: "Touggourt", en: "Touggourt" },
    { code: 56, ar: "جانت", fr: "Djanet", en: "Djanet" },
    { code: 57, ar: "المغير", fr: "El M'Ghair", en: "El M'Ghair" },
    { code: 58, ar: "المنيعة", fr: "El Meniaa", en: "El Meniaa" }
  ],

  teachers: [
    {
      id: "t1",
      name: { ar: "أ. أمين بن عيسى", fr: "M. Amine Benaissa", en: "Mr. Amine Benaissa" },
      initials: { ar: "أ.ب", fr: "AB", en: "AB" },
      wilaya: { ar: "الجزائر العاصمة", fr: "Alger", en: "Algiers" },
      bio: {
        ar: "أستاذ تعليم ثانوي في الرياضيات بخبرة 9 سنوات في تحضير أقسام الباكالوريا عن بُعد باستخدام السبورة التفاعلية.",
        fr: "Professeur de mathématiques au lycée (9 ans d'expérience), spécialisé dans la préparation au BAC à distance.",
        en: "High school mathematics teacher with 9 years of experience preparing BAC students remotely with interactive boards."
      },
      subjects: ["math"],
      levels: ["high", "bac"],
      languages: ["ar", "fr"],
      mode: ["remote"],
      priceDzd: 1400,
      trialAvailable: true,
      trialLabel: { ar: "20 د مجانية", fr: "20 min gratuites", en: "20 min free" },
      verified: "verified",
      certificates: {
        ar: ["ماستر رياضيات تطبيقية — جامعة باب الزوار", "شهادة تكوين في التعليم عن بعد"],
        fr: ["Master Mathématiques Appliquées — USTHB Bab Ezzouar", "Certificat d'enseignement à distance"],
        en: ["Master in Applied Mathematics — USTHB Algiers", "Remote Teaching Certification"]
      },
      ratingAvg: 4.9,
      reviewCount: 42,
      bookingsCount: 128,
      createdAt: "2026-03-10",
      slots: [
        { id: "s1", ar: "السبت 17:00", fr: "Samedi 17:00", en: "Saturday 17:00" },
        { id: "s2", ar: "الأحد 18:30", fr: "Dimanche 18:30", en: "Sunday 18:30" },
        { id: "s3", ar: "الثلاثاء 19:00", fr: "Mardi 19:00", en: "Tuesday 19:00" },
        { id: "s4", ar: "الخميس 18:00", fr: "Jeudi 18:00", en: "Thursday 18:00" }
      ]
    },
    {
      id: "t2",
      name: { ar: "أ. سارة منصوري", fr: "Mme Sara Mansouri", en: "Ms. Sara Mansouri" },
      initials: { ar: "س.م", fr: "SM", en: "SM" },
      wilaya: { ar: "وهران", fr: "Oran", en: "Oran" },
      bio: {
        ar: "أستاذة علوم فيزيائية للمتوسط والثانوي، أركّز على الفهم العميق وحل التمارين النموذجية دون ضغط.",
        fr: "Enseignante de sciences physiques (BEM & Lycée), approche calme axée sur la compréhension et les annales.",
        en: "Physics teacher for BEM & High School focusing on deep understanding and exam problem solving."
      },
      subjects: ["physics"],
      levels: ["middle", "high", "bac"],
      languages: ["ar", "fr"],
      mode: ["remote"],
      priceDzd: 1200,
      trialAvailable: true,
      trialLabel: { ar: "15 د تجريبية", fr: "15 min d'essai", en: "15 min trial" },
      verified: "verified",
      certificates: {
        ar: ["ليسانس فيزياء أساسية — جامعة وهران 1", "أستاذة مرسّمة بالطور الثانوي"],
        fr: ["Licence Physique Fondamentale — Université Oran 1", "Enseignante titulaire au secondaire"],
        en: ["BSc in Fundamental Physics — Oran 1 University", "Certified High School Teacher"]
      },
      ratingAvg: 4.85,
      reviewCount: 31,
      bookingsCount: 94,
      createdAt: "2026-04-02",
      slots: [
        { id: "s1", ar: "السبت 15:00", fr: "Samedi 15:00", en: "Saturday 15:00" },
        { id: "s2", ar: "الإثنين 18:00", fr: "Lundi 18:00", en: "Monday 18:00" },
        { id: "s3", ar: "الأربعاء 19:30", fr: "Mercredi 19:30", en: "Wednesday 19:30" },
        { id: "s4", ar: "الجمعة 16:00", fr: "Vendredi 16:00", en: "Friday 16:00" }
      ]
    },
    {
      id: "t3",
      name: { ar: "أ. ياسمين قاسمي", fr: "Dr. Yasmine Kacemi", en: "Dr. Yasmine Kacemi" },
      initials: { ar: "ي.ق", fr: "YK", en: "YK" },
      wilaya: { ar: "قسنطينة", fr: "Constantine", en: "Constantine" },
      bio: {
        ar: "دكتوراه في علوم الطبيعة والحياة، أساعد تلاميذ الباكالوريا على إتقان المنهجية العلمية وتحليل الوثائق.",
        fr: "Docteure en sciences naturelles, j'aide les candidats au BAC à maîtriser la méthodologie scientifique.",
        en: "PhD in Life Sciences helping BAC students master scientific methodology and document analysis."
      },
      subjects: ["svt"],
      levels: ["high", "bac"],
      languages: ["ar"],
      mode: ["remote"],
      priceDzd: 1300,
      trialAvailable: false,
      verified: "verified",
      certificates: {
        ar: ["دكتوراه بيولوجيا — جامعة الإخوة منتوري قسنطينة"],
        fr: ["Doctorat en Biologie — Université Constantine 1"],
        en: ["PhD in Biology — Constantine 1 University"]
      },
      ratingAvg: 4.95,
      reviewCount: 27,
      bookingsCount: 79,
      createdAt: "2026-05-15",
      slots: [
        { id: "s1", ar: "الأحد 17:00", fr: "Dimanche 17:00", en: "Sunday 17:00" },
        { id: "s2", ar: "الثلاثاء 17:30", fr: "Mardi 17:30", en: "Tuesday 17:30" },
        { id: "s3", ar: "الخميس 19:00", fr: "Jeudi 19:00", en: "Thursday 19:00" }
      ]
    },
    {
      id: "t4",
      name: { ar: "أ. رضا بوعلام", fr: "M. Reda Boualem", en: "Mr. Reda Boualem" },
      initials: { ar: "ر.ب", fr: "RB", en: "RB" },
      wilaya: { ar: "سطيف", fr: "Sétif", en: "Setif" },
      bio: {
        ar: "أستاذ لغة إنجليزية وفرنسية للطور المتوسط والابتدائي بأسلوب مبسط وتفاعلي يحبّب التلميذ في اللغات.",
        fr: "Professeur d'anglais et de français (Primaire & Moyen) avec une pédagogie interactive et bienveillante.",
        en: "English and French teacher for Primary & Middle school using a friendly, interactive method."
      },
      subjects: ["english", "french"],
      levels: ["primary", "middle"],
      languages: ["ar", "fr", "en"],
      mode: ["remote", "in_person"],
      priceDzd: 900,
      trialAvailable: true,
      trialLabel: { ar: "20 د مجانية", fr: "20 min gratuites", en: "20 min free" },
      verified: "verified",
      certificates: {
        ar: ["ماستر لغة إنجليزية — جامعة سطيف 2"],
        fr: ["Master Langue Anglaise — Université Sétif 2"],
        en: ["Master in English Language — Setif 2 University"]
      },
      ratingAvg: 4.8,
      reviewCount: 19,
      bookingsCount: 61,
      createdAt: "2026-07-12",
      slots: [
        { id: "s1", ar: "السبت 10:00", fr: "Samedi 10:00", en: "Saturday 10:00" },
        { id: "s2", ar: "الإثنين 17:00", fr: "Lundi 17:00", en: "Monday 17:00" },
        { id: "s3", ar: "الخميس 16:30", fr: "Jeudi 16:30", en: "Thursday 16:30" }
      ]
    },
    {
      id: "t5",
      name: { ar: "أ. خديجة زروقي", fr: "Mme Khadidja Zerrouki", en: "Ms. Khadidja Zerrouki" },
      initials: { ar: "خ.ز", fr: "KZ", en: "KZ" },
      wilaya: { ar: "تيزي وزو", fr: "Tizi Ouzou", en: "Tizi Ouzou" },
      bio: {
        ar: "أستاذة لغة عربية وفلسفة لأقسام الباكالوريا، تدريب عملي على المقالات الفلسفية والبناء الفكري.",
        fr: "Professeure d'arabe et de philosophie pour le BAC, entraînement pratique à la dissertation.",
        en: "Arabic & Philosophy teacher for BAC students, focused on structured essay writing."
      },
      subjects: ["arabic", "philosophy"],
      levels: ["middle", "bac"],
      languages: ["ar"],
      mode: ["remote"],
      priceDzd: 1000,
      trialAvailable: true,
      trialLabel: { ar: "15 د مجانية", fr: "15 min gratuites", en: "15 min free" },
      verified: "pending",
      certificates: {
        ar: ["ماستر أدب عربي — جامعة مولود معمري"],
        fr: ["Master Littérature Arabe — UMMTO Tizi Ouzou"],
        en: ["Master in Arabic Literature — UMMTO"]
      },
      ratingAvg: 4.7,
      reviewCount: 8,
      bookingsCount: 22,
      createdAt: "2026-10-01",
      slots: [
        { id: "s1", ar: "الأحد 19:00", fr: "Dimanche 19:00", en: "Sunday 19:00" },
        { id: "s2", ar: "الأربعاء 18:00", fr: "Mercredi 18:00", en: "Wednesday 18:00" }
      ]
    },
    {
      id: "t6",
      name: { ar: "أ. وليد حماني", fr: "M. Walid Hammani", en: "Mr. Walid Hammani" },
      initials: { ar: "و.ح", fr: "WH", en: "WH" },
      wilaya: { ar: "بجاية", fr: "Béjaïa", en: "Bejaia" },
      bio: {
        ar: "أستاذ رياضيات للطورين الابتدائي والمتوسط، مرافقة أسبوعية لتأسيس التلميذ وبناء ثقته في الحساب.",
        fr: "Enseignant de mathématiques (Primaire & BEM), suivi hebdomadaire pour bâtir des bases solides.",
        en: "Primary & Middle school math tutor offering steady weekly support to build strong foundations."
      },
      subjects: ["math"],
      levels: ["primary", "middle"],
      languages: ["ar", "fr"],
      mode: ["remote"],
      priceDzd: 950,
      trialAvailable: true,
      trialLabel: { ar: "20 د مجانية", fr: "20 min gratuites", en: "20 min free" },
      verified: "verified",
      certificates: {
        ar: ["مهندس دولة في الإعلام الآلي — جامعة بجاية"],
        fr: ["Ingénieur d'État en Informatique — Université de Béjaïa"],
        en: ["State Engineer in Computer Science — Bejaia University"]
      },
      ratingAvg: 4.9,
      reviewCount: 15,
      bookingsCount: 48,
      createdAt: "2026-09-18",
      slots: [
        { id: "s1", ar: "السبت 14:00", fr: "Samedi 14:00", en: "Saturday 14:00" },
        { id: "s2", ar: "الثلاثاء 17:00", fr: "Mardi 17:00", en: "Tuesday 17:00" },
        { id: "s3", ar: "الجمعة 10:30", fr: "Vendredi 10:30", en: "Friday 10:30" }
      ]
    },
    {
      id: "t7",
      name: { ar: "أ. نبيل شريف", fr: "M. Nabil Cherif", en: "Mr. Nabil Cherif" },
      initials: { ar: "ن.ش", fr: "NC", en: "NC" },
      wilaya: { ar: "البليدة", fr: "Blida", en: "Blida" },
      bio: {
        ar: "أستاذ تسيير محاسبي ومالي واقتصاد وقانون لشعبة تسيير واقتصاد، مع تبسيط القيود والميزانيات للباكالوريا.",
        fr: "Professeur de comptabilité, économie et droit (filière Gestion-Économie) pour le BAC.",
        en: "Accounting, Economics, and Law teacher for BAC Management & Economics stream."
      },
      subjects: ["accounting", "economics", "law"],
      levels: ["high", "bac"],
      languages: ["ar"],
      mode: ["remote"],
      priceDzd: 1200,
      trialAvailable: true,
      trialLabel: { ar: "15 د مجانية", fr: "15 min gratuites", en: "15 min free" },
      verified: "verified",
      certificates: {
        ar: ["ماستر مالية ومحاسبة — جامعة البليدة 2"],
        fr: ["Master Finance et Comptabilité — Université Blida 2"],
        en: ["Master in Finance & Accounting — Blida 2 University"]
      },
      ratingAvg: 4.88,
      reviewCount: 24,
      bookingsCount: 71,
      createdAt: "2026-06-20",
      slots: [
        { id: "s1", ar: "الأحد 18:00", fr: "Dimanche 18:00", en: "Sunday 18:00" },
        { id: "s2", ar: "الثلاثاء 18:30", fr: "Mardi 18:30", en: "Tuesday 18:30" },
        { id: "s3", ar: "الخميس 19:30", fr: "Jeudi 19:30", en: "Thursday 19:30" }
      ]
    },
    {
      id: "t8",
      name: { ar: "أ. إيمان بلقاسم", fr: "Mme Imene Belkacem", en: "Ms. Imene Belkacem" },
      initials: { ar: "إ.ب", fr: "IB", en: "IB" },
      wilaya: { ar: "تلمسان", fr: "Tlemcen", en: "Tlemcen" },
      bio: {
        ar: "أستاذة علوم إسلامية وتاريخ وجغرافيا وتربية مدنية للمتوسط والثانوي، منهجية الحفظ الذكي والخرائط الذهنية.",
        fr: "Enseignante de sciences islamiques, histoire-géo et éducation civique (BEM & BAC).",
        en: "Islamic Sciences, History-Geography, and Civic Education teacher using mind-mapping."
      },
      subjects: ["islamic", "history", "civic"],
      levels: ["primary", "middle", "high", "bac"],
      languages: ["ar"],
      mode: ["remote"],
      priceDzd: 850,
      trialAvailable: true,
      trialLabel: { ar: "20 د مجانية", fr: "20 min gratuites", en: "20 min free" },
      verified: "verified",
      certificates: {
        ar: ["ليسانس علوم إسلامية — جامعة تلمسان"],
        fr: ["Licence Sciences Islamiques — Université de Tlemcen"],
        en: ["BA in Islamic Sciences — Tlemcen University"]
      },
      ratingAvg: 4.92,
      reviewCount: 29,
      bookingsCount: 86,
      createdAt: "2026-08-05",
      slots: [
        { id: "s1", ar: "السبت 16:00", fr: "Samedi 16:00", en: "Saturday 16:00" },
        { id: "s2", ar: "الإثنين 18:30", fr: "Lundi 18:30", en: "Monday 18:30" },
        { id: "s3", ar: "الأربعاء 17:00", fr: "Mercredi 17:00", en: "Wednesday 17:00" }
      ]
    },
    {
      id: "t9",
      name: { ar: "أ. ماسينيسا آيت علي", fr: "M. Massinissa Ait Ali", en: "Mr. Massinissa Ait Ali" },
      initials: { ar: "م.ع", fr: "MA", en: "MA" },
      wilaya: { ar: "تيزي وزو", fr: "Tizi Ouzou", en: "Tizi Ouzou" },
      bio: {
        ar: "أستاذ لغة أمازيغية ومعلوماتية للطورين المتوسط والثانوي، دروس تطبيقية وتفاعلية عن بعد.",
        fr: "Professeur de langue amazighe et d'informatique (Moyen & Secondaire) à distance.",
        en: "Tamazight language and Computer Science teacher for Middle & High School."
      },
      subjects: ["tamazight", "cs"],
      levels: ["primary", "middle", "high", "bac"],
      languages: ["ar", "fr"],
      mode: ["remote"],
      priceDzd: 950,
      trialAvailable: true,
      trialLabel: { ar: "15 د مجانية", fr: "15 min gratuites", en: "15 min free" },
      verified: "verified",
      certificates: {
        ar: ["ماستر لغة وثقافة أمازيغية — جامعة تيزي وزو"],
        fr: ["Master Langue et Culture Amazighes — UMMTO"],
        en: ["Master in Amazigh Language & Culture — UMMTO"]
      },
      ratingAvg: 4.86,
      reviewCount: 16,
      bookingsCount: 44,
      createdAt: "2026-09-02",
      slots: [
        { id: "s1", ar: "السبت 11:00", fr: "Samedi 11:00", en: "Saturday 11:00" },
        { id: "s2", ar: "الثلاثاء 18:00", fr: "Mardi 18:00", en: "Tuesday 18:00" },
        { id: "s3", ar: "الجمعة 15:00", fr: "Vendredi 15:00", en: "Friday 15:00" }
      ]
    },
    {
      id: "t10",
      name: { ar: "أ. لينا حداد", fr: "Mme Lina Haddad", en: "Ms. Lina Haddad" },
      initials: { ar: "ل.ح", fr: "LH", en: "LH" },
      wilaya: { ar: "عنابة", fr: "Annaba", en: "Annaba" },
      bio: {
        ar: "أستاذة لغات أجنبية (إسبانية، ألمانية، إيطالية) لشعبة اللغات الأجنبية في الباكالوريا.",
        fr: "Professeure de langues étrangères (espagnol, allemand, italien) pour la filière Langues BAC.",
        en: "Foreign languages tutor (Spanish, German, Italian) for BAC Foreign Languages stream."
      },
      subjects: ["spanish", "german", "italian"],
      levels: ["high", "bac"],
      languages: ["ar", "fr", "en"],
      mode: ["remote"],
      priceDzd: 1150,
      trialAvailable: true,
      trialLabel: { ar: "15 د تجريبية", fr: "15 min d'essai", en: "15 min trial" },
      verified: "verified",
      certificates: {
        ar: ["ماستر ترجمة ولغات تطبيقية — جامعة عنابة"],
        fr: ["Master Traduction et Langues Appliquées — Université d'Annaba"],
        en: ["Master in Translation & Applied Languages — Annaba University"]
      },
      ratingAvg: 4.91,
      reviewCount: 21,
      bookingsCount: 58,
      createdAt: "2026-08-22",
      slots: [
        { id: "s1", ar: "الأحد 17:30", fr: "Dimanche 17:30", en: "Sunday 17:30" },
        { id: "s2", ar: "الأربعاء 18:30", fr: "Mercredi 18:30", en: "Wednesday 18:30" },
        { id: "s3", ar: "الخميس 17:00", fr: "Jeudi 17:00", en: "Thursday 17:00" }
      ]
    },
    {
      id: "t11",
      name: { ar: "أ. كريم بوزيد", fr: "M. Karim Bouzid", en: "Mr. Karim Bouzid" },
      initials: { ar: "ك.ب", fr: "KB", en: "KB" },
      wilaya: { ar: "باتنة", fr: "Batna", en: "Batna" },
      bio: {
        ar: "أستاذ تكنولوجيا وهندسة (كهربائية وميكانيكية ومدنية وطرائق) لشعبة تقني رياضي.",
        fr: "Professeur de technologie et génie (électrique, mécanique, civil, procédés) pour Technique Math.",
        en: "Technology & Engineering tutor for Technical Mathematics BAC stream."
      },
      subjects: ["tech"],
      levels: ["high", "bac"],
      languages: ["ar", "fr"],
      mode: ["remote"],
      priceDzd: 1250,
      trialAvailable: false,
      verified: "verified",
      certificates: {
        ar: ["ماستر هندسة كهربائية — جامعة باتنة 2"],
        fr: ["Master Génie Électrique — Université Batna 2"],
        en: ["Master in Electrical Engineering — Batna 2 University"]
      },
      ratingAvg: 4.84,
      reviewCount: 14,
      bookingsCount: 39,
      createdAt: "2026-09-25",
      slots: [
        { id: "s1", ar: "السبت 18:00", fr: "Samedi 18:00", en: "Saturday 18:00" },
        { id: "s2", ar: "الإثنين 19:00", fr: "Lundi 19:00", en: "Monday 19:00" },
        { id: "s3", ar: "الجمعة 17:00", fr: "Vendredi 17:00", en: "Friday 17:00" }
      ]
    }
  ],

  reviews: [
    {
      id: "r1",
      teacherId: "t1",
      authorName: { ar: "مريم ب.", fr: "Meriem B.", en: "Meriem B." },
      authorType: "parent",
      rating: 5,
      comment: {
        ar: "ابني كان يضيع ساعتين يوميًا في التنقل للدروس الخصوصية. مع الأستاذ أمين عن بُعد تحسن مستواه في الدوال وارتاح من تعب الطريق.",
        fr: "Mon fils perdait 2h par jour dans les transports. Avec M. Amine à distance, il a progressé en maths sans fatigue.",
        en: "My son used to waste 2 hours daily commuting. With Mr. Amine online, his math improved without the travel fatigue."
      },
      teacherReply: {
        ar: "شكرًا لكِ سيدتي، التزام ابنك وحضوره المنظم هما سر هذا التقدم.",
        fr: "Merci madame, la régularité de votre fils est la clé de sa progression.",
        en: "Thank you, your son's consistency is the key to his progress."
      },
      date: "2026-11-18"
    },
    {
      id: "r2",
      teacherId: "t2",
      authorName: { ar: "يوسف ك.", fr: "Youcef K.", en: "Youcef K." },
      authorType: "student",
      rating: 5,
      comment: {
        ar: "شرح الأستاذة سارة في الكهرباء والميكانيك واضح جدًا، ورابط الحصة يفتح بسهولة على الهاتف.",
        fr: "Les explications de Mme Sara en physique sont très claires, et le lien fonctionne facilement sur téléphone.",
        en: "Ms. Sara's physics explanations are super clear, and the lesson link works smoothly on mobile."
      },
      teacherReply: null,
      date: "2026-11-22"
    },
    {
      id: "r3",
      teacherId: "t3",
      authorName: { ar: "السيد عادل م.", fr: "M. Adel M.", en: "Mr. Adel M." },
      authorType: "parent",
      rating: 5,
      comment: {
        ar: "تنظيم ممتاز في الحجز والدفع، وابنتي تحضر الباكالوريا بهدوء من المنزل.",
        fr: "Organisation impeccable pour la réservation, ma fille prépare son BAC sereinement depuis la maison.",
        en: "Great booking organization, and my daughter is preparing for her BAC calmly from home."
      },
      teacherReply: null,
      date: "2026-11-28"
    }
  ],

  initialChildren: [
    { ar: "ريان (3 ثانوي)", fr: "Rayane (3ème AS)", en: "Rayane (Grade 12)" },
    { ar: "لينا (4 متوسط)", fr: "Lina (4ème AM)", en: "Lina (Grade 9)" }
  ],

  initialBookings: [
    {
      id: "b101",
      teacherId: "t1",
      studentIndex: 0,
      subjectId: "math",
      slotId: "s1",
      status: "paid",
      sessionType: "full",
      priceDzd: 1400,
      bookingFeeDzd: 0,
      meetLink: "https://meet.jit.si/madrasati-math-b101"
    },
    {
      id: "b102",
      teacherId: "t2",
      studentIndex: 0,
      subjectId: "physics",
      slotId: "s3",
      status: "completed",
      sessionType: "full",
      priceDzd: 1200,
      bookingFeeDzd: 0,
      meetLink: "https://meet.jit.si/madrasati-phy-b102"
    },
    {
      id: "b103",
      teacherId: "t4",
      studentIndex: 1,
      subjectId: "english",
      slotId: "s2",
      status: "requested",
      sessionType: "trial",
      priceDzd: 0,
      bookingFeeDzd: 0,
      meetLink: ""
    }
  ],

  initialDisputes: [
    {
      id: "d1",
      bookingId: "b098",
      studentName: { ar: "أمين ط.", fr: "Amine T.", en: "Amine T." },
      teacherId: "t2",
      reason: {
        ar: "انقطاع الإنترنت أثناء أول 15 دقيقة — طلب تعويض وقت الحصة",
        fr: "Coupure internet durant les 15 premières minutes — demande de rattrapage",
        en: "Internet outage during first 15 minutes — requested makeup time"
      },
      status: "frozen"
    }
  ]
};
