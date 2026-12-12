/* ============================================================
   COURTLY web — no-build SPA. Arabic-first RTL + English.
   Talks to same-origin /api/*; falls back to a rich labelled
   DEMO mode (seeded Egyptian venues, simulated hold race,
   payments, open games, admin) when the API is unreachable.
   ============================================================ */
"use strict";

/* ---------------- i18n ---------------- */
const I18N = {
  ar: {
    dir:"rtl", brandSub:"بادل • مصر", demo:"وضع تجريبي — بيانات وهمية، الـ API غير متصل",
    demoShort:"تجريبي", live:"متصل بالخادم",
    navHome:"الملاعب", navGames:"ألعاب مفتوحة", navBookings:"حجوزاتي", navProfile:"حسابي", navAdmin:"الإدارة",
    login:"دخول", logout:"تسجيل الخروج", notifications:"الإشعارات",
    heroEyebrow:"بادل مصر — حجز فوري", heroTitle1:"احجز ملعبك.", heroTitle2:"العب الليلة.",
    heroLead:"أفضل ملاعب البادل في القاهرة والجيزة والإسكندرية. شوف المواعيد الحقيقية، احجز في دقيقتين، وادفع بالطريقة اللي تناسبك — من غير مكالمات ومن غير انتظار.",
    heroSearchPh:"ابحث عن ملعب أو منطقة…", search:"ابحث", allCities:"كل المدن",
    statVenues:"ملعب ونادٍ", statPlayers:"لاعب", statRating:"متوسط التقييم", statCities:"مدينة",
    liveNow:"متاح دلوقتي", courtsFree:"ملعب فاضي الليلة", nextSlot:"أقرب معاد", joinGame:"انضم للعبة",
    playersLooking:"لاعب بيدوّر على شريك", tonight:"الليلة",
    discover:"اكتشف الملاعب", discoverSub:"أسعار واضحة بالجنيه، ومواعيد محدّثة لحظة بلحظة.",
    filtersCity:"المدينة", all:"الكل", indoor:"داخلي", outdoor:"خارجي", both:"الكل",
    maxPrice:"أقصى سعر", anyPrice:"أي سعر", sortBy:"الترتيب", sortRec:"الأقرب ليك", sortPrice:"السعر: من الأقل", sortRating:"الأعلى تقييمًا",
    from:"يبدأ من", perHour:"/ ساعة", courts:"ملاعب", court:"ملعب", bookNow:"احجز", details:"التفاصيل",
    noVenues:"مفيش ملاعب مطابقة", noVenuesSub:"جرّب توسّع نطاق السعر أو غيّر المدينة — البادل مستنيك في حتة تانية.",
    clearFilters:"امسح الفلاتر", results:"نتيجة",
    backVenues:"كل الملاعب", about:"عن المكان", amenities:"الخدمات", courtsList:"الملاعب", reviews:"آراء اللاعبين",
    panoramic:"بانوراما زجاج", classic:"كلاسيك", surface:"أرضية مونو", lights:"إضاءة ليلية",
    pickSlot:"اختار المعاد", pickSlotSub:"المعاد بيتحجز لك دقيقتين أول ما تختاره — كمّل الدفع على مهلك.",
    legendOpen:"متاح", legendHeld:"محجوز مؤقتًا", legendBooked:"محجوز", legendPeak:"وقت الذروة",
    heldTag:"مؤقتًا", bookedTag:"محجوز — قائمة انتظار", pastTag:"فات",
    raceBtn:"جرّب سباق الحجز", raceHint:"وضع تجريبي: شوف إيه بيحصل لو لاعب تاني خطف المعاد قبلك بثانية.",
    raceLost:"المعاد اتخطف!", raceLostSub:"لاعب تاني حجز المعاد ده قبل ما تأكّد بثانية. ده بالظبط اللي نظام الـ hold بيمنعه.",
    waitlistJoin:"انضم لقائمة الانتظار", waitlistDone:"انت في قائمة الانتظار", waitlistSub:"لو المعاد فضي هنبعتلك إشعار فورًا، وهيبقى قدامك ٥ دقائق تأكّد.",
    checkout:"إتمام الحجز", holdFor:"المعاد محجوز لك", holdSub:"كمّل قبل ما الوقت يخلص وإلا المعاد هيرجع متاح لغيرك.",
    holdExpired:"انتهى وقت الحجز المؤقت", holdExpiredSub:"المعاد رجع متاح. اختار معاد تاني وهنحجزه لك من جديد.",
    promoPh:"كود الخصم", apply:"تطبيق", promoHint:"جرّب COURTLY20 لخصم ٢٠٪ أو PADEL10",
    promoOk:"اتطبّق الخصم", promoBad:"الكود ده مش صالح",
    subtotal:"سعر الملعب", peakNote:"شامل تسعير الذروة", discount:"الخصم", serviceFee:"رسوم خدمة", total:"الإجمالي", vatNote:"شامل الضريبة",
    payMethod:"طريقة الدفع", payCard:"بطاقة", payWallet:"محفظة", payCash:"عند الملعب",
    payNow:"ادفع وأكّد الحجز", paying:"بنأكّد حجزك…", cancelHold:"إلغاء الحجز المؤقت",
    idemNote:"Idempotency-Key", idemSub:"ضغطة مزدوجة؟ مفيش دفع مزدوج.",
    successTitle:"اتحجز! نشوفك في الملعب", successSub:"بعتنا تأكيد الحجز وإشعار بالتذكرة. ورّي الكود ده عند الاستقبال.",
    bookingCode:"كود الحجز", viewBookings:"شوف حجوزاتي", done:"تمام",
    myBookings:"حجوزاتي", myBookingsSub:"كل مبارياتك الجاية واللي فاتت في مكان واحد.",
    upcoming:"القادمة", past:"السابقة", cancelBooking:"إلغاء", rebook:"احجز تاني", confirmed:"مؤكّد", cancelled:"ملغي", completed:"انتهت", pendingPay:"بانتظار الدفع",
    noBookings:"لسه مفيش حجوزات", noBookingsSub:"أول مباراة ليك على بُعد ضغطة. اختار ملعب وابدأ.",
    noPast:"مفيش مباريات سابقة", noPastSub:"تاريخك في الملعب هيظهر هنا بعد أول مباراة.",
    cancelTitle:"إلغاء الحجز؟", cancelFree:"إلغاء مجاني — هيرجعلك المبلغ كامل.",
    cancelHalf:"فاضل أقل من ٦ ساعات: هيتخصم ٥٠٪ حسب سياسة الملعب.",
    cancelNone:"المباراة قربت جدًا: مفيش استرداد حسب سياسة الملعب.",
    keepBooking:"خليه زي ما هو", yesCancel:"أيوه، إلغاء", cancelledOk:"اتلغى الحجز", refundNote:"الاسترداد بيتم على نفس وسيلة الدفع خلال ٣–٥ أيام عمل.",
    games:"ألعاب مفتوحة", gamesSub:"ناقصك لاعب؟ أو عايز تلعب ومفيش معاك حد؟ انضم للعبة جاهزة.",
    createGame:"اعمل لعبة", join:"انضم", joined:"انت معانا", full:"اكتملت", spotsLeft:"أماكن فاضية", spotLeft:"مكان فاضي",
    level:"المستوى", beginner:"مبتدئ", intermediate:"متوسط", advanced:"متقدم", allLevels:"كل المستويات",
    host:"المنظّم", perPlayer:"/ لاعب", noGames:"مفيش ألعاب مفتوحة دلوقتي", noGamesSub:"اعمل لعبتك وسيب الباقي علينا — هنلاقيلك لاعيبة.",
    createGameTitle:"لعبة مفتوحة جديدة", venue:"الملعب", date:"التاريخ", time:"الوقت", playersNeeded:"لاعيبة مطلوبين", note:"ملحوظة (اختياري)", notePh:"مثال: لعب ودي، هات مضربك معاك",
    publishGame:"انشر اللعبة", gamePublished:"اتنشرت لعبتك", gamePublishedSub:"هنبعتلك إشعار أول ما حد ينضم.",
    authTitle:"أهلًا بيك في كورتلي", authSub:"ادخل عشان تحجز وتتابع مبارياتك.",
    email:"البريد الإلكتروني", password:"كلمة المرور", name:"الاسم", phone:"رقم الموبايل",
    doLogin:"دخول", doRegister:"اعمل حساب", noAccount:"جديد هنا؟", haveAccount:"عندك حساب؟",
    demoAccounts:"حسابات تجريبية — اضغط للدخول فورًا", demoPlayer:"لاعب", demoAdmin:"مدير ملاعب",
    welcome:"أهلًا", loginFirst:"سجّل دخول الأول", loginFirstSub:"محتاجين نعرف مين اللي بيحجز عشان نحفظ المعاد باسمك.",
    profile:"حسابي", memberSince:"عضو من", played:"مباراة لعبتها", wins:"فوز", hours:"ساعة في الملعب", winRate:"نسبة الفوز",
    prefs:"التفضيلات", prefNotif:"إشعارات الحجز", prefNotifSub:"تأكيدات وتذكيرات قبل المباراة",
    prefPeak:"تنبيهات المواعيد", prefPeakSub:"لما يفضى معاد ذروة في ملاعبك المفضلة",
    prefGames:"دعوات الألعاب", prefGamesSub:"لما لعبة بمستواك تتفتح قريب منك",
    language:"اللغة", theme:"المظهر", dark:"داكن", light:"فاتح",
    notifTitle:"الإشعارات", markAll:"علّم الكل كمقروء", noNotif:"مفيش إشعارات", noNotifSub:"كل جديد عن حجوزاتك وألعابك هيظهر هنا.",
    admin:"لوحة الإدارة", adminSub:"أداء ملاعبك لحظة بلحظة.",
    revenueToday:"إيراد اليوم", bookingsToday:"حجوزات اليوم", occupancy:"نسبة الإشغال", avgPrice:"متوسط سعر الساعة",
    occWeek:"الإشغال — آخر ٧ أيام", revWeek:"الإيراد — آخر ٧ أيام", byVenue:"الإيراد حسب الملعب",
    recentBookings:"أحدث الحجوزات", manageVenues:"إدارة الملاعب", player:"اللاعب", status:"الحالة", amount:"المبلغ",
    active:"مفعّل", paused:"موقوف", priceHour:"سعر الساعة (ج.م)", save:"حفظ", saved:"اتحفظ",
    adminGate:"المنطقة دي لمديري الملاعب", adminGateSub:"ادخل بحساب المدير التجريبي عشان تشوف اللوحة.",
    footerTag:"احجز بادل في مصر من غير مكالمات. مواعيد حقيقية، أسعار واضحة، ولعب أكتر.",
    footerRights:"كورتلي — صُنع في مصر", egp:"ج.م", km:"كم", reviewsWord:"تقييم",
    slotTaken:"المعاد ده اتحجز خلاص", heldByOther:"حد تاني ماسك المعاد ده دلوقتي",
    holdOk:"المعاد بقى بتاعك مؤقتًا", liveFlip:"معاد اتحجز دلوقتي", liveFlipSub:"المواعيد بتتحدّث مباشرة — اللي شايفه هو الحقيقي.",
    today:"النهارده", tomorrow:"بكره", hour:"ساعة", hoursWord:"ساعات",
    levelWord:"مستوى", searchPh:"ابحث باسم الملعب أو المنطقة…",
  },
  en: {
    dir:"ltr", brandSub:"Padel • Egypt", demo:"DEMO MODE — seeded data, API unreachable",
    demoShort:"DEMO", live:"Connected",
    navHome:"Courts", navGames:"Open games", navBookings:"My bookings", navProfile:"Profile", navAdmin:"Admin",
    login:"Log in", logout:"Log out", notifications:"Notifications",
    heroEyebrow:"Padel Egypt — instant booking", heroTitle1:"Book your court.", heroTitle2:"Play tonight.",
    heroLead:"Egypt's best padel venues across Cairo, Giza and Alexandria. Real-time slots, a two-minute hold while you pay, and clear EGP pricing — no phone calls, no waiting.",
    heroSearchPh:"Search a venue or area…", search:"Search", allCities:"All cities",
    statVenues:"venues", statPlayers:"players", statRating:"avg rating", statCities:"cities",
    liveNow:"Live now", courtsFree:"courts free tonight", nextSlot:"Next slot", joinGame:"Join a game",
    playersLooking:"players looking for a partner", tonight:"tonight",
    discover:"Discover venues", discoverSub:"Clear EGP pricing and slots updated in real time.",
    filtersCity:"City", all:"All", indoor:"Indoor", outdoor:"Outdoor", both:"All",
    maxPrice:"Max price", anyPrice:"Any price", sortBy:"Sort", sortRec:"Recommended", sortPrice:"Price: low first", sortRating:"Top rated",
    from:"From", perHour:"/ hr", courts:"courts", court:"court", bookNow:"Book", details:"Details",
    noVenues:"No venues match", noVenuesSub:"Try widening the price range or another city — padel is waiting elsewhere.",
    clearFilters:"Clear filters", results:"results",
    backVenues:"All venues", about:"About", amenities:"Amenities", courtsList:"Courts", reviews:"Player reviews",
    panoramic:"Panoramic glass", classic:"Classic", surface:"Mono turf", lights:"Floodlights",
    pickSlot:"Pick a slot", pickSlotSub:"Your slot is held for two minutes the moment you tap it — pay at your pace.",
    legendOpen:"Open", legendHeld:"Held", legendBooked:"Booked", legendPeak:"Peak time",
    heldTag:"Held", bookedTag:"Booked — waitlist", pastTag:"Passed",
    raceBtn:"Simulate a booking race", raceHint:"Demo: see what happens when another player grabs your slot a second before you.",
    raceLost:"That slot just got snatched!", raceLostSub:"Another player booked it a second before you confirmed. This is exactly what holds prevent.",
    waitlistJoin:"Join the waitlist", waitlistDone:"You're on the waitlist", waitlistSub:"If the slot frees up we'll notify you instantly — you'll have 5 minutes to confirm.",
    checkout:"Checkout", holdFor:"Slot held for you", holdSub:"Finish before the timer ends or the slot goes back on sale.",
    holdExpired:"Your hold expired", holdExpiredSub:"The slot is back on sale. Pick another and we'll hold it again.",
    promoPh:"Promo code", apply:"Apply", promoHint:"Try COURTLY20 for 20% off, or PADEL10",
    promoOk:"Discount applied", promoBad:"That code isn't valid",
    subtotal:"Court price", peakNote:"Peak pricing included", discount:"Discount", serviceFee:"Service fee", total:"Total", vatNote:"VAT included",
    payMethod:"Payment method", payCard:"Card", payWallet:"Wallet", payCash:"At venue",
    payNow:"Pay & confirm booking", paying:"Confirming your booking…", cancelHold:"Release hold",
    idemNote:"Idempotency-Key", idemSub:"Double tap? Never a double charge.",
    successTitle:"Booked! See you on court", successSub:"Confirmation sent. Show this code at reception.",
    bookingCode:"Booking code", viewBookings:"View my bookings", done:"Done",
    myBookings:"My bookings", myBookingsSub:"Every upcoming and past match in one place.",
    upcoming:"Upcoming", past:"Past", cancelBooking:"Cancel", rebook:"Book again", confirmed:"Confirmed", cancelled:"Cancelled", completed:"Completed", pendingPay:"Pending payment",
    noBookings:"No bookings yet", noBookingsSub:"Your first match is one tap away. Pick a venue and start.",
    noPast:"No past matches", noPastSub:"Your on-court history will live here after your first match.",
    cancelTitle:"Cancel this booking?", cancelFree:"Free cancellation — full refund.",
    cancelHalf:"Less than 6 hours to go: 50% fee per venue policy.",
    cancelNone:"Match is very soon: no refund per venue policy.",
    keepBooking:"Keep booking", yesCancel:"Yes, cancel", cancelledOk:"Booking cancelled", refundNote:"Refunds land on the original payment method in 3–5 business days.",
    games:"Open games", gamesSub:"Missing a player? Or want to play with nobody lined up? Join a ready game.",
    createGame:"Create game", join:"Join", joined:"You're in", full:"Full", spotsLeft:"spots left", spotLeft:"spot left",
    level:"Level", beginner:"Beginner", intermediate:"Intermediate", advanced:"Advanced", allLevels:"All levels",
    host:"Host", perPlayer:"/ player", noGames:"No open games right now", noGamesSub:"Create your game and leave the rest to us — we'll find players.",
    createGameTitle:"New open game", venue:"Venue", date:"Date", time:"Time", playersNeeded:"Players needed", note:"Note (optional)", notePh:"e.g. Friendly game, bring your own racket",
    publishGame:"Publish game", gamePublished:"Your game is live", gamePublishedSub:"We'll notify you the moment someone joins.",
    authTitle:"Welcome to Courtly", authSub:"Log in to book and track your matches.",
    email:"Email", password:"Password", name:"Name", phone:"Mobile number",
    doLogin:"Log in", doRegister:"Create account", noAccount:"New here?", haveAccount:"Already have an account?",
    demoAccounts:"Demo accounts — tap to log in instantly", demoPlayer:"Player", demoAdmin:"Venue manager",
    welcome:"Welcome", loginFirst:"Log in first", loginFirstSub:"We need to know who's booking so we can hold the slot in your name.",
    profile:"Profile", memberSince:"Member since", played:"matches played", wins:"wins", hours:"hours on court", winRate:"win rate",
    prefs:"Preferences", prefNotif:"Booking notifications", prefNotifSub:"Confirmations and pre-match reminders",
    prefPeak:"Slot alerts", prefPeakSub:"When a peak slot frees up at your favourite venues",
    prefGames:"Game invites", prefGamesSub:"When a game at your level opens near you",
    language:"Language", theme:"Theme", dark:"Dark", light:"Light",
    notifTitle:"Notifications", markAll:"Mark all read", noNotif:"No notifications", noNotifSub:"Everything about your bookings and games will show up here.",
    admin:"Admin dashboard", adminSub:"Your venues' performance, live.",
    revenueToday:"Revenue today", bookingsToday:"Bookings today", occupancy:"Occupancy", avgPrice:"Avg price / hr",
    occWeek:"Occupancy — last 7 days", revWeek:"Revenue — last 7 days", byVenue:"Revenue by venue",
    recentBookings:"Recent bookings", manageVenues:"Manage venues", player:"Player", status:"Status", amount:"Amount",
    active:"Active", paused:"Paused", priceHour:"Price / hr (EGP)", save:"Save", saved:"Saved",
    adminGate:"This area is for venue managers", adminGateSub:"Log in with the demo manager account to see the dashboard.",
    footerTag:"Book padel in Egypt without phone calls. Real slots, clear prices, more play.",
    footerRights:"Courtly — made in Egypt", egp:"EGP", km:"km", reviewsWord:"reviews",
    slotTaken:"That slot is already booked", heldByOther:"Someone else is holding that slot",
    holdOk:"Slot held for you", liveFlip:"A slot was just booked", liveFlipSub:"Slots update live — what you see is real.",
    today:"Today", tomorrow:"Tomorrow", hour:"hr", hoursWord:"hrs",
    levelWord:"Level", searchPh:"Search venue or area…",
  }
};

/* ---------------- seeded demo data ---------------- */
const AMENITIES = {
  parking:{ic:"parking",ar:"ركنة عربيات",en:"Parking"}, cafe:{ic:"coffee",ar:"كافيه",en:"Café"},
  showers:{ic:"shower",ar:"دُش وغرف تغيير",en:"Showers"}, rackets:{ic:"racket",ar:"تأجير مضارب",en:"Racket rental"},
  shop:{ic:"shop",ar:"متجر رياضي",en:"Pro shop"}, ac:{ic:"snow",ar:"تكييف",en:"Air-con"},
  wifi:{ic:"wifi",ar:"واي فاي",en:"Wi-Fi"}, physio:{ic:"physio",ar:"علاج طبيعي",en:"Physio"},
  kids:{ic:"kids",ar:"أكاديمية ناشئين",en:"Kids academy"}, lounge:{ic:"lounge",ar:"لاونج",en:"Lounge"},
};
const VENUES = [
  {id:"volt-zamalek",nameAr:"فولت بادل — الزمالك",nameEn:"Volt Padel — Zamalek",city:"cairo",cityAr:"القاهرة",cityEn:"Cairo",areaAr:"الزمالك",areaEn:"Zamalek",indoor:true,rating:4.9,reviews:1240,courts:6,price:550,dist:2.4,hue:96,amenities:["ac","cafe","showers","rackets","lounge","wifi"],
   aboutAr:"ستة ملاعب بانوراما مكيفة في قلب الزمالك، إضاءة احترافية وأرضية مونو إسبانية. المكان المفضل لبطولات الهواة مساء الخميس.",aboutEn:"Six air-conditioned panoramic courts in the heart of Zamalek, pro lighting and Spanish mono turf. Home of Thursday-night amateur leagues."},
  {id:"nile-newcairo",nameAr:"نايل كورتس — التجمع",nameEn:"Nile Courts — New Cairo",city:"cairo",cityAr:"القاهرة",cityEn:"Cairo",areaAr:"التجمع الخامس",areaEn:"Fifth Settlement",indoor:false,rating:4.8,reviews:986,courts:8,price:450,dist:14.1,hue:150,amenities:["parking","cafe","shop","kids","rackets"],
   aboutAr:"ثمانية ملاعب مفتوحة على سطح واسع في التجمع، هوا نضيف وغروب يستاهل. أكاديمية ناشئين أيام الجمعة والسبت.",aboutEn:"Eight open-air courts on a wide New Cairo rooftop — clean air and a sunset worth the drive. Kids academy on weekends."},
  {id:"maadi-glass",nameAr:"المعادي جلاس هاوس",nameEn:"Maadi Glasshouse",city:"cairo",cityAr:"القاهرة",cityEn:"Cairo",areaAr:"المعادي",areaEn:"Maadi",indoor:true,rating:4.7,reviews:743,courts:4,price:500,dist:8.6,hue:180,amenities:["ac","physio","showers","cafe","wifi"],
   aboutAr:"بيت زجاجي هادي وسط شجر المعادي، أربعة ملاعب داخلية وعلاج طبيعي في نفس المكان. مثالي لمباريات الصبح بدري.",aboutEn:"A calm glasshouse among Maadi's trees — four indoor courts with physio on site. Perfect for early-morning matches."},
  {id:"heliopolis-club",nameAr:"مصر الجديدة بادل كلوب",nameEn:"Heliopolis Padel Club",city:"cairo",cityAr:"القاهرة",cityEn:"Cairo",areaAr:"مصر الجديدة",areaEn:"Heliopolis",indoor:false,rating:4.6,reviews:512,courts:5,price:380,dist:11.3,hue:60,amenities:["parking","rackets","cafe","kids"],
   aboutAr:"نادي حيّي ودود بخمسة ملاعب وأسعار في المتناول. ألعاب مفتوحة كل يوم من ٦ مساءً.",aboutEn:"A friendly neighbourhood club with five courts and honest prices. Open games daily from 6 PM."},
  {id:"zayed-arena",nameAr:"زايد أرينا",nameEn:"Zayed Arena",city:"giza",cityAr:"الجيزة",cityEn:"Giza",areaAr:"الشيخ زايد",areaEn:"Sheikh Zayed",indoor:true,rating:4.9,reviews:1105,courts:7,price:600,dist:22.0,hue:120,amenities:["ac","parking","shop","lounge","showers","physio"],
   aboutAr:"أكبر صالة بادل في زايد: سبعة ملاعب، مدرجات صغيرة للبطولات، ومتجر محترفين. تجربة ملعب بجد.",aboutEn:"Zayed's biggest padel hall: seven courts, small tournament stands and a pro shop. A real arena feel."},
  {id:"palm-october",nameAr:"بالم كورتس — أكتوبر",nameEn:"Palm Courts — October",city:"giza",cityAr:"الجيزة",cityEn:"Giza",areaAr:"٦ أكتوبر",areaEn:"6th of October",indoor:false,rating:4.5,reviews:431,courts:6,price:350,dist:27.5,hue:40,amenities:["parking","cafe","rackets","kids"],
   aboutAr:"ملاعب مفتوحة وسط النخل في أكتوبر، أجواء عائلية وأسعار صباحية ممتازة قبل الذروة.",aboutEn:"Open courts among the palms in October — family vibe and great off-peak morning prices."},
  {id:"pyramid-view",nameAr:"بيراميد فيو بادل",nameEn:"Pyramid View Padel",city:"giza",cityAr:"الجيزة",cityEn:"Giza",areaAr:"الهرم",areaEn:"Haram",indoor:false,rating:4.8,reviews:689,courts:4,price:650,dist:16.8,hue:28,amenities:["parking","cafe","lounge","rackets"],
   aboutAr:"العب وانت شايف الأهرامات. أربعة ملاعب على سطح بإطلالة ما تتنسيش، والحجز بيخلص بسرعة وقت الغروب.",aboutEn:"Play with the Pyramids in view. Four rooftop courts with an unforgettable backdrop — sunset slots sell out fast."},
  {id:"bahary-alex",nameAr:"بحري بادل — سيدي جابر",nameEn:"Bahary Padel — Sidi Gaber",city:"alex",cityAr:"الإسكندرية",cityEn:"Alexandria",areaAr:"سيدي جابر",areaEn:"Sidi Gaber",indoor:true,rating:4.7,reviews:358,courts:5,price:420,dist:3.9,hue:200,amenities:["ac","showers","cafe","wifi","rackets"],
   aboutAr:"بادل على البحر في إسكندرية: خمسة ملاعب داخلية على بُعد دقائق من الكورنيش، وهوا البحر بعد المباراة.",aboutEn:"Padel by the sea in Alexandria: five indoor courts minutes from the Corniche, sea breeze after the match."},
];
const REVIEW_POOL = [
  {nameAr:"يوسف م.",nameEn:"Youssef M.",stars:5,ar:"الأرضية ممتازة والإضاءة ما بتزغللش. الحجز من كورتلي خد دقيقة.",en:"Great turf, glare-free lights. Booking on Courtly took a minute.",color:"#1d8a4e"},
  {nameAr:"سارة ع.",nameEn:"Sara A.",stars:5,ar:"أجواء حلوة والاستقبال محترم. مواعيد الذروة بتخلص بسرعة فاحجز بدري.",en:"Lovely vibe, kind staff. Peak slots go fast — book early.",color:"#e8930c"},
  {nameAr:"كريم ن.",nameEn:"Karim N.",stars:4,ar:"ملاعب نضيفة ومضارب الإيجار حالتها كويسة. الركنة صعبة شوية يوم الجمعة.",en:"Clean courts, rental rackets in good shape. Parking is tight on Fridays.",color:"#1d7fb8"},
];
const PROMOS = { COURTLY20:{pct:20}, PADEL10:{pct:10}, FIRST50:{flat:50} };
const TIMES = [7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23];
const isPeak = h => h >= 18 && h <= 21;

/* ---------------- state ---------------- */
const qs = new URLSearchParams(location.search);
const store = {
  get(k, d){ try{ const v = localStorage.getItem("courtly_"+k); return v==null?d:JSON.parse(v); }catch{ return d; } },
  set(k, v){ try{ localStorage.setItem("courtly_"+k, JSON.stringify(v)); }catch{} },
};
if (qs.get("reset")) ["user","token","demo","prefs"].forEach(k=>localStorage.removeItem("courtly_"+k));
const S = {
  lang: qs.get("lang") || store.get("lang","ar"),
  theme: qs.get("theme") || store.get("theme","light"),
  demo: null,               // null = probing, true = mock, false = live API
  user: store.get("user", null),
  token: store.get("token", null),
  venues: [], venueCache: {},
  filters: { q:"", city:"all", type:"both", maxPrice:0, sort:"rec" },
  slotDate: qs.get("day") ? null : null, slotVenue: null, slots: [], // current picker
  hold: null,               // {id, slot, venue, expiresAt, idemKey, promo}
  bookingsTab: "upcoming", gamesLevel: "all",
  prefs: store.get("prefs", { notif:true, peak:true, games:false }),
  loading: true,
};
const t = k => (I18N[S.lang] && I18N[S.lang][k]) || I18N.ar[k] || k;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = n => Math.round(n).toLocaleString("en-US");
const egp = n => `<span class="num">${money(n)}</span> ${t("egp")}`;
const pad = n => String(n).padStart(2,"0");
const fmtTime = h => `${pad(h)}:00`;
const todayStr = (off=0) => { const d=new Date(); d.setDate(d.getDate()+off); return d.toISOString().slice(0,10); };
const dObj = ds => new Date(ds + "T12:00:00");
const dayName = ds => dObj(ds).toLocaleDateString(S.lang==="ar"?"ar-EG":"en-GB",{weekday:"short"});
const dateLabel = ds => {
  if (ds === todayStr()) return t("today");
  if (ds === todayStr(1)) return t("tomorrow");
  return dObj(ds).toLocaleDateString(S.lang==="ar"?"ar-EG":"en-GB",{weekday:"long",day:"numeric",month:"long"});
};
const monthShort = ds => dObj(ds).toLocaleDateString(S.lang==="ar"?"ar-EG":"en-GB",{month:"short"});
const uid = p => p + Math.random().toString(36).slice(2,9);
const idemKey = () => (crypto.randomUUID ? crypto.randomUUID() : uid("idem-") + Date.now());
/* deterministic pseudo-random so demo slots are stable per day */
function seedRand(str){ let h=2166136261; for(const c of str){ h^=c.charCodeAt(0); h=Math.imul(h,16777619);} return ()=>{ h=Math.imul(h^h>>>15,2246822519); h^=h>>>13; return ((h>>>0)%10000)/10000; }; }
const venueName = v => S.lang==="ar" ? v.nameAr : v.nameEn;
const cityName = v => S.lang==="ar" ? v.cityAr : v.cityEn;
const areaName = v => S.lang==="ar" ? v.areaAr : v.areaEn;
const initials = name => { const n=(name||"?").trim(); return /[\u0600-\u06FF]/.test(n) ? n[0] : n.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase(); };
const AV_COLORS = ["#1d8a4e","#e8930c","#1d7fb8","#8e44ad","#d64541","#0b7a6e"];

/* ---------------- demo store ---------------- */
function demoSeed(){
  const b = (id,venueId,off,hour,court,status,amount,code)=>({id,venueId,date:todayStr(off),hour,court,status,amount,code});
  return {
    bookings:[
      b("bk1","volt-zamalek",1,20,2,"confirmed",770,"CT-8K2QX4"),
      b("bk2","nile-newcairo",3,19,5,"confirmed",630,"CT-3M9PL7"),
      b("bk3","maadi-glass",-4,9,1,"completed",500,"CT-7R1WD2"),
      b("bk4","zayed-arena",-11,21,3,"completed",840,"CT-5T6HN8"),
      b("bk5","heliopolis-club",-18,18,2,"cancelled",532,"CT-2B4FK9"),
    ],
    games:[
      {id:"g1",venueId:"volt-zamalek",date:todayStr(0),hour:20,level:"intermediate",hostAr:"أحمد سامي",hostEn:"Ahmed Samy",players:["أحمد سامي","منى خالد","عمر فاروق"],needed:1,price:193,noteAr:"لعب ودي تنافسي",noteEn:"Friendly but competitive"},
      {id:"g2",venueId:"nile-newcairo",date:todayStr(1),hour:19,level:"beginner",hostAr:"نور الهدى",hostEn:"Nour Elhoda",players:["نور الهدى","ليلى حسن"],needed:2,price:158,noteAr:"أول مرة؟ تعالى جرّب",noteEn:"First time? Come try"},
      {id:"g3",venueId:"zayed-arena",date:todayStr(1),hour:21,level:"advanced",hostAr:"كريم عادل",hostEn:"Karim Adel",players:["كريم عادل","يوسف ناصر","طارق منصور"],needed:1,price:210,noteAr:"مستوى ٤+ فقط",noteEn:"Level 4+ only"},
      {id:"g4",venueId:"bahary-alex",date:todayStr(2),hour:18,level:"intermediate",hostAr:"ريم الشاذلي",hostEn:"Reem Elshazly",players:["ريم الشاذلي"],needed:3,price:147,noteAr:"بعدها قهوة على الكورنيش",noteEn:"Coffee on the Corniche after"},
      {id:"g5",venueId:"pyramid-view",date:todayStr(2),hour:17,level:"beginner",hostAr:"حسن علي",hostEn:"Hassan Aly",players:["حسن علي","دينا سمير","فارس وليد","مريم عادل"],needed:0,price:228,noteAr:"وقت الغروب",noteEn:"Sunset slot"},
    ],
    notifs:[
      {id:"n1",ic:"racket",read:false,mins:35,titleAr:"تذكير بمباراة بكره",titleEn:"Match reminder for tomorrow",bodyAr:"فولت بادل — الزمالك، ملعب ٢، الساعة 20:00. وصل قبلها بـ ١٥ دقيقة.",bodyEn:"Volt Padel — Zamalek, court 2, at 20:00. Arrive 15 minutes early."},
      {id:"n2",ic:"flame",read:false,mins:180,titleAr:"معاد ذروة فضي",titleEn:"A peak slot just freed up",bodyAr:"المعادي جلاس هاوس: النهارده 19:00 بقى متاح. الحجز بيخلص بسرعة.",bodyEn:"Maadi Glasshouse: today 19:00 is open. It won't last."},
      {id:"n3",ic:"users",read:true,mins:1500,titleAr:"لاعب انضم للعبتك",titleEn:"A player joined your game",bodyAr:"منى خالد انضمت للعبتك في فولت بادل.",bodyEn:"Mona Khaled joined your game at Volt Padel."},
      {id:"n4",ic:"tag",read:true,mins:4300,titleAr:"خصم ٢٠٪ ليك",titleEn:"20% off, just for you",bodyAr:"استخدم COURTLY20 في حجزك الجاي.",bodyEn:"Use COURTLY20 on your next booking."},
    ],
    venueState:{}, taken:{}, waitlist:[],
  };
}
let DEMO = store.get("demo", null);
if (!DEMO || !DEMO.bookings) { DEMO = demoSeed(); store.set("demo", DEMO); }
const saveDemo = () => store.set("demo", DEMO);
const venueById = id => S.venues.find(v=>v.id===id) || VENUES.find(v=>v.id===id);

/* courts + slots generation (demo; also shapes API responses) */
function courtsOf(v){
  return Array.from({length:v.courts},(_,i)=>({
    id:`${v.id}-c${i+1}`, n:i+1,
    nameAr:`ملعب ${i+1}`, nameEn:`Court ${i+1}`,
    type: v.indoor ? "indoor" : "outdoor",
    panoramic: i % 3 !== 2,
  }));
}
function slotPrice(v,hour){ return Math.round(v.price * (isPeak(hour)?1.4:1) / 10) * 10; }
function genSlots(v, date){
  const rnd = seedRand(v.id + date);
  const nowH = new Date().getHours();
  const out = [];
  for (const c of courtsOf(v)) for (const h of TIMES){
    const r = rnd();
    let status = "open";
    const bookedP = isPeak(h) ? .52 : .3;
    if (date === todayStr() && h <= nowH) status = "past";
    else if (r < bookedP) status = "booked";
    else if (r < bookedP + .07) status = "held";
    const id = `${v.id}|${date}|${c.n}|${h}`;
    if (DEMO.taken[id]) status = DEMO.taken[id];
    out.push({ id, venueId:v.id, date, court:c.n, hour:h, price:slotPrice(v,h), peak:isPeak(h), status });
  }
  return out;
}

/* ---------------- API client with demo fallback ---------------- */
async function api(path, opts={}){
  const ctl = new AbortController();
  const timer = setTimeout(()=>ctl.abort(), 3500);
  try{
    const res = await fetch(path, {
      method: opts.method || "GET",
      headers: { "Content-Type":"application/json",
        ...(S.token ? { Authorization:`Bearer ${S.token}` } : {}),
        ...(opts.idem ? { "Idempotency-Key": opts.idem } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: ctl.signal,
    });
    clearTimeout(timer);
    const data = await res.json().catch(()=>({}));
    if (!res.ok) { const msg = (data.error && (data.error.message || data.error.code)) || data.message || data.error || ("HTTP " + res.status);
      const e = new Error(typeof msg === "string" ? msg : "HTTP " + res.status); e.status = res.status; e.data = data; throw e; }
    return data;
  }catch(e){ clearTimeout(timer); throw e; }
}
const asList = d => Array.isArray(d) ? d : (d.data || d.items || d.venues || d.bookings || d.games || d.notifications || []);
function normVenue(v){
  const base = VENUES.find(x=>x.id===v.id) || {};
  return { ...base, ...v,
    nameAr: v.nameAr || v.name_ar || v.name || base.nameAr || "ملعب",
    nameEn: v.nameEn || v.name_en || v.name || base.nameEn || "Venue",
    cityAr: v.cityAr || v.city || base.cityAr || "", cityEn: v.cityEn || v.city || base.cityEn || "",
    areaAr: v.areaAr || v.area || v.address || base.areaAr || "", areaEn: v.areaEn || v.area || v.address || base.areaEn || "",
    price: v.price ?? v.priceFrom ?? v.fromPrice ?? v.pricePerHour ?? base.price ?? 400,
    courts: typeof v.courts === "number" ? v.courts : (Array.isArray(v.courts) ? v.courts.length : base.courts || 4),
    rating: v.rating ?? base.rating ?? 4.6, reviews: v.reviews ?? v.reviewsCount ?? base.reviews ?? 100,
    indoor: v.indoor ?? (v.type ? v.type==="indoor" : base.indoor ?? false),
    amenities: v.amenities?.length ? v.amenities.filter(a=>AMENITIES[a]) : (base.amenities || ["parking","cafe","rackets"]),
    hue: v.hue ?? base.hue ?? 120, dist: v.dist ?? v.distanceKm ?? base.dist ?? 5,
    aboutAr: v.aboutAr || v.description || base.aboutAr || "", aboutEn: v.aboutEn || v.description || base.aboutEn || "",
  };
}
async function loadVenues(){
  if (S.demo === false){
    try{
      const q = new URLSearchParams();
      if (S.filters.q) q.set("search", S.filters.q);
      if (S.filters.city !== "all") q.set("city", S.filters.city);
      const d = await api("/api/venues" + (q.toString() ? "?" + q : ""));
      const list = asList(d).map(normVenue);
      if (list.length) { S.venues = list; return; }
    }catch{ setDemo(true); }
  }
  S.venues = VENUES.map(v => ({ ...v, ...(DEMO.venueState[v.id]||{}) }));
}
function setDemo(on){
  if (S.demo === on) return;
  S.demo = on;
  const bar = document.getElementById("demoBar");
  bar.hidden = !on;
  bar.innerHTML = on ? `<span class="dot"></span><span>${t("demo")}</span><span class="num demo-promo">COURTLY20 = −20%</span>` : "";
}
async function probeApi(){
  if (qs.get("demo") === "1") { setDemo(true); return; }
  try{
    const d = await api("/api/venues");
    const list = asList(d).map(normVenue);
    if (list.length){ S.demo = false; S.venues = list; setDemo(false); return; }
    throw new Error("empty");
  }catch{ setDemo(true); }
}

/* ---------------- SVG art: padel court diagrams ---------------- */
function courtSVG(hue, variant=0, label=""){
  const g1=`hsl(${hue} 48% 21%)`, g2=`hsl(${hue} 58% 10%)`, line="rgba(255,255,255,.85)", volt="#c8f542";
  const uidS = Math.random().toString(36).slice(2,8);
  const balls = variant===1
    ? `<circle cx="330" cy="52" r="17" fill="${volt}"/><path d="M318 40q12 12 0 24M342 40q-12 12 0 24" stroke="#fff" stroke-width="3" fill="none"/>`
    : variant===2
    ? `<circle cx="58" cy="150" r="13" fill="${volt}"/><path d="M49 141q9 9 0 18M67 141q-9 9 0 18" stroke="#fff" stroke-width="2.5" fill="none"/>`
    : `<circle cx="352" cy="148" r="11" fill="${volt}"/><path d="M344 140q8 8 0 16M360 140q-8 8 0 16" stroke="#fff" stroke-width="2.5" fill="none"/>`;
  return `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label)}">
    <defs><linearGradient id="g${uidS}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${g1}"/><stop offset="1" stop-color="${g2}"/></linearGradient></defs>
    <rect width="400" height="200" fill="url(#g${uidS})"/>
    ${Array.from({length:9},(_,i)=>`<line x1="${-60+i*58}" y1="210" x2="${30+i*58}" y2="-10" stroke="rgba(255,255,255,.05)" stroke-width="14"/>`).join("")}
    <g transform="translate(200 100) rotate(${variant===2?-4:variant===1?3:-2}) translate(-200 -100)">
      <rect x="52" y="34" width="296" height="132" rx="6" fill="rgba(255,255,255,.07)" stroke="${line}" stroke-width="3"/>
      <line x1="200" y1="34" x2="200" y2="166" stroke="${volt}" stroke-width="4"/>
      <line x1="52" y1="100" x2="348" y2="100" stroke="${line}" stroke-width="2.5"/>
      <line x1="126" y1="34" x2="126" y2="166" stroke="${line}" stroke-width="2"/>
      <line x1="274" y1="34" x2="274" y2="166" stroke="${line}" stroke-width="2"/>
      <circle cx="200" cy="100" r="5" fill="${volt}"/>
    </g>${balls}
    <circle cx="200" cy="100" r="86" fill="none" stroke="rgba(200,245,66,.14)" stroke-width="26"/>
  </svg>`;
}
const logoSVG = `<svg width="26" height="26" viewBox="0 0 64 64" aria-hidden="true"><rect x="7" y="15" width="50" height="34" rx="4" fill="none" stroke="#c8f542" stroke-width="4"/><path d="M32 15v34M7 32h50" stroke="#c8f542" stroke-width="2.5"/><circle cx="49" cy="12" r="7" fill="#c8f542"/></svg>`;
const stars = r => "★".repeat(Math.round(r)) + "☆".repeat(5-Math.round(r));


/* ---------------- inline SVG icon set (no emoji icons) ---------------- */
const ICON_PATHS = {
  bell:'<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>',
  pin:'<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  home:'<path d="m4 11 8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 14.9c1.6.8 2.5 2.5 2.5 5.1"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5"/>',
  ball:'<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5c3 3 3 10 0 13M18.5 5.5c-3 3-3 10 0 13"/>',
  racket:'<ellipse cx="10" cy="10" rx="6.5" ry="7.5" transform="rotate(-35 10 10)"/><path d="m14.5 14.5 5.5 5.5"/><circle cx="17.5" cy="6.5" r="2.4"/>',
  stadium:'<path d="M4 20V9l8-4 8 4v11"/><path d="M4 20h16M9 20v-6h6v6"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4"/>',
  zap:'<path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  hourglass:'<path d="M6 3h12M6 21h12M7.5 3c0 5 4.5 5.5 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 5.5-4.5 9s4.5 4 4.5 9"/>',
  flame:'<path d="M12 3c1 3.5-3.5 5-3.5 9a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C14 7 13.5 4.5 12 3Z"/><path d="M12 21a6.5 6.5 0 0 1-6.5-6.5C5.5 9 10 7 10.5 3c3 2 8 5.5 8 11.5A6.5 6.5 0 0 1 12 21Z"/>',
  tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z"/><circle cx="7.5" cy="7.5" r="1.6"/>',
  check:'<path d="m4.5 12.5 5 5 10-11"/>',
  checkCircle:'<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/>',
  undo:'<path d="M8 5 4 9l4 4"/><path d="M4 9h9a7 7 0 0 1 0 14h-3"/>',
  save:'<path d="M5 3h11l3 3v15H5Z"/><path d="M8 3v5h8V3M8 21v-7h8v7"/>',
  card:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  cash:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9.5h.01M18 14.5h.01"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  star:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  wallet:'<path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2"/><path d="M3 7v11a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2Z"/><circle cx="16.5" cy="15" r="1.3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  parking:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 17V7h4a3.5 3.5 0 0 1 0 7h-4"/>',
  coffee:'<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M7.5 5.5c0-1 .8-1.2.8-2.2M11.5 5.5c0-1 .8-1.2.8-2.2"/>',
  shower:'<path d="M5 21V6a3 3 0 0 1 3-3h1"/><path d="M6 8h9l-1 3H7L6 8Z"/><path d="M8 15v.01M11 15v.01M14 15v.01M8 18.5v.01M11 18.5v.01M14 18.5v.01"/>',
  shop:'<path d="M5 8h14l-1.2 12H6.2L5 8Z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/>',
  snow:'<path d="M12 3v18M5 7l14 10M19 7 5 17M12 3l-2 2.5M12 3l2 2.5M12 21l-2-2.5M12 21l2-2.5"/>',
  wifi:'<path d="M3 10a13 13 0 0 1 18 0M6.5 13.5a8.5 8.5 0 0 1 11 0M10 17a4 4 0 0 1 4 0"/><circle cx="12" cy="19.5" r="1.1" fill="currentColor"/>',
  physio:'<path d="M12 21s-7.5-4.6-9.3-9A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 9.3 6C19.5 16.4 12 21 12 21Z"/><path d="M4 12h4l1.5-3 2.5 6L13.5 12H20"/>',
  kids:'<circle cx="12" cy="7" r="3.5"/><path d="M6 21c.6-3.8 3-6 6-6s5.4 2.2 6 6"/>',
  lounge:'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4H3v-4Z"/><path d="M5 20v1M19 20v1"/>',
};
const icon = (name, cls="ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]||ICON_PATHS.ball}</svg>`;
const EMOJI_ICON = {"\u{1F3BE}":"ball","\u{1F514}":"bell","\u{1F525}":"flame","\u{1F465}":"users","\u{1F3F7}":"tag","\u{1F510}":"lock","\u{1F512}":"lock","\u26A1":"zap","\u23F0":"clock","\u23F3":"hourglass","\u21A9":"undo","\u{1F4BE}":"save","\u2705":"checkCircle","\u{1F3DF}":"stadium","\u{1F464}":"user","\u{1F4CD}":"pin"};
const iconFor = v => icon(ICON_PATHS[v] ? v : (EMOJI_ICON[v] || "ball"));
const safeText = v => {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (v instanceof Error) return safeText(v.message);
  if (typeof v === "object") return safeText(v.message || v.error || v.code || "");
  return "";
};

/* ---------------- chrome: header / footer / bottom nav ---------------- */
function route(){ const h = location.hash.replace(/^#\/?/,""); const [page, param] = h.split("/"); return { page: page || "home", param }; }
function renderChrome(){
  const r = route();
  const unread = DEMO.notifs.filter(n=>!n.read).length;
  const nav = [["home","#/","navHome"],["games","#/games","navGames"],["bookings","#/bookings","navBookings"]];
  if (S.user?.role === "admin") nav.push(["admin","#/admin","navAdmin"]);
  document.getElementById("topbar").innerHTML = `
    <a class="logo" href="#/"><span class="logo-mark">${logoSVG}</span>
      <span><span class="logo-word">Court<em>ly</em></span><br><span class="logo-sub">${t("brandSub")}</span></span></a>
    <nav class="mainnav">${nav.map(([p,href,k])=>`<a href="${href}" class="${r.page===p?"on":""}">${t(k)}</a>`).join("")}</nav>
    <div class="top-actions">
      ${S.demo ? `<span class="pill volt hide-m">${t("demoShort")}</span>` : ""}
      <button class="icon-btn lang-btn" data-act="lang" aria-label="Language">${S.lang==="ar"?"EN":"عربي"}</button>
      <button class="icon-btn" data-act="theme" aria-label="${t("theme")}">${icon(S.theme==="dark"?"sun":"moon")}</button>
      <button class="icon-btn" data-act="notif" aria-label="${t("notifications")}">${icon("bell")}${unread?`<span class="badge">${unread}</span>`:""}</button>
      ${S.user
        ? `<a class="avatar" href="#/profile" aria-label="${t("profile")}">${esc(initials(S.user.name))}</a>`
        : `<button class="btn btn-volt btn-sm" data-act="auth">${t("login")}</button>`}
    </div>`;
  const bn = [["home","#/","stadium","navHome"],["games","#/games","users","navGames"],["bookings","#/bookings","racket","navBookings"],["profile","#/profile","user","navProfile"]];
  document.getElementById("bottomnav").innerHTML = bn.map(([p,href,ic,k])=>
    `<a href="${href}" class="${r.page===p?"on":""}"><span class="bn-ic">${icon(ic)}</span>${t(k)}</a>`).join("");
  document.getElementById("footer").innerHTML = `
    <div class="footer-in">
      <div><a class="logo" href="#/"><span class="logo-mark">${logoSVG}</span><span class="logo-word">Court<em>ly</em></span></a>
        <p>${t("footerTag")}</p></div>
      <div class="footer-links">
        <a class="chip" href="#/">${t("navHome")}</a><a class="chip" href="#/games">${t("navGames")}</a>
        <a class="chip" href="#/bookings">${t("navBookings")}</a><a class="chip" href="#/admin">${t("navAdmin")}</a>
      </div>
      <p class="small">© ${new Date().getFullYear()} ${t("footerRights")}${S.demo?` • <b>${t("demoShort")}</b>`:""}</p>
    </div>`;
}

/* ---------------- toasts / modal / drawer ---------------- */
function toast(title, sub="", ic="ball", err=false){
  if (title && typeof title === "object"){ sub = title.sub ?? sub; ic = title.icon ?? title.ic ?? ic; err = title.err ?? err; title = title.title ?? title.message ?? ""; }
  const el = document.createElement("div");
  el.className = "toast" + (err?" err":"");
  el.innerHTML = `<span class="t-ic">${iconFor(ic)}</span><span class="t-body"><b>${esc(safeText(title))}</b>${safeText(sub)?`<span>${esc(safeText(sub))}</span>`:""}</span>`;
  document.getElementById("toastRoot").appendChild(el);
  setTimeout(()=>{ el.classList.add("out"); setTimeout(()=>el.remove(),320); }, 4600);
}
let scrollLockY = null;
function lockScroll(){
  if (scrollLockY !== null) return;
  scrollLockY = window.scrollY;
  document.body.style.position = "fixed";
  document.body.style.top = `-${scrollLockY}px`;
  document.body.style.insetInline = "0";
  document.body.style.width = "100%";
}
function unlockScroll(){
  if (scrollLockY === null) return;
  const y = scrollLockY; scrollLockY = null;
  document.body.style.position = ""; document.body.style.top = "";
  document.body.style.insetInline = ""; document.body.style.width = "";
  window.scrollTo({ top:y, behavior:"instant" });
}
function openModal(html){
  lockScroll();
  document.getElementById("modalRoot").innerHTML =
    `<div class="scrim" data-act="close-modal"></div><div class="modal-wrap"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
}
function closeModal(){ document.getElementById("modalRoot").innerHTML = ""; if (!document.querySelector(".drawer")) unlockScroll(); }
function openDrawer(html){
  lockScroll();
  document.getElementById("drawerRoot").innerHTML =
    `<div class="scrim" data-act="close-drawer"></div><aside class="drawer" role="dialog" aria-modal="true">${html}</aside>`;
}
function closeDrawer(){ document.getElementById("drawerRoot").innerHTML = ""; stopHoldTimer(); if (!document.querySelector(".modal")) unlockScroll(); }
const modalHead = (title, sub="") => `
  <div class="drawer-head"><div><h2>${title}</h2>${sub?`<p class="muted">${sub}</p>`:""}</div>
  <button class="x-btn" data-act="close-modal" aria-label="Close">${icon("x")}</button></div>`;

/* ---------------- HOME ---------------- */
function filteredVenues(){
  const f = S.filters;
  let list = S.venues.filter(v => !v.paused);
  if (f.city !== "all") list = list.filter(v=>v.city===f.city);
  if (f.type !== "both") list = list.filter(v=> f.type==="indoor" ? v.indoor : !v.indoor);
  if (f.maxPrice) list = list.filter(v=>v.price<=f.maxPrice);
  if (f.q){
    const q = f.q.trim().toLowerCase();
    list = list.filter(v=>[v.nameAr,v.nameEn,v.areaAr,v.areaEn,v.cityAr,v.cityEn].join(" ").toLowerCase().includes(q));
  }
  if (f.sort==="price") list.sort((a,b)=>a.price-b.price);
  else if (f.sort==="rating") list.sort((a,b)=>b.rating-a.rating);
  else list.sort((a,b)=>(b.rating*2-b.dist/8)-(a.rating*2-a.dist/8));
  return list;
}
function venueCard(v, i){
  return `<article class="venue-card" style="animation:viewIn .5s ${i*60}ms both">
    <a href="#/venue/${v.id}" aria-label="${esc(venueName(v))}">
      <div class="venue-art">${courtSVG(v.hue, i%3, venueName(v))}
        <div class="art-badges">
          <span class="pill">${icon(v.indoor?"home":"sun","ic ic-sm")} ${v.indoor?t("indoor"):t("outdoor")}</span>
          <span class="pill volt">★ <span class="num">${v.rating.toFixed(1)}</span></span>
        </div></div></a>
    <div class="venue-body">
      <h3><a href="#/venue/${v.id}">${esc(venueName(v))}</a></h3>
      <div class="venue-meta"><span class="meta-ic">${icon("pin","ic ic-sm")} ${esc(areaName(v))}، ${esc(cityName(v))}</span>
        <span class="num">${v.dist} ${t("km")}</span><span>•</span>
        <span><span class="num">${v.courts}</span> ${t("courts")}</span></div>
      <div class="amen-row">${v.amenities.slice(0,4).map(a=>`<span class="amen">${icon(AMENITIES[a].ic,"ic ic-sm")} ${AMENITIES[a][S.lang]}</span>`).join("")}</div>
      <div class="venue-foot">
        <div class="price-from"><small>${t("from")}</small><b>${money(v.price)}</b> <span>${t("egp")} ${t("perHour")}</span></div>
        <a class="btn btn-ink btn-sm" href="#/venue/${v.id}">${t("bookNow")} ←</a>
      </div>
    </div></article>`;
}
function skeletonGrid(n=6){
  return `<div class="venue-grid">${Array.from({length:n},()=>`
    <div class="skel"><div class="sh"></div><div class="skel-lines">
      <div class="sh" style="width:72%"></div><div class="sh" style="width:48%"></div><div class="sh" style="width:60%"></div>
    </div></div>`).join("")}</div>`;
}
function viewHome(){
  const f = S.filters;
  const list = filteredVenues();
  const cities = [["all",t("allCities")],["cairo",S.lang==="ar"?"القاهرة":"Cairo"],["giza",S.lang==="ar"?"الجيزة":"Giza"],["alex",S.lang==="ar"?"الإسكندرية":"Alexandria"]];
  const tickerItems = S.venues.slice(0,8).map(v=>
    `<span class="tick-item">${icon("ball","ic ic-sm")} ${esc(venueName(v))} <b class="num">${money(v.price)} ${t("egp")}</b> ★ <span class="num">${v.rating.toFixed(1)}</span></span>`).join("");
  return `<div class="view">
  <section class="hero"><div class="hero-grid">
    <div>
      <div class="eyebrow">${t("heroEyebrow")}</div>
      <h1>${t("heroTitle1")}<br><span class="hl">${t("heroTitle2")}</span></h1>
      <p class="lead">${t("heroLead")}</p>
      <form class="hero-search" id="heroSearch">
        <label class="field"><span class="field-ic">${icon("search")}</span><input id="heroQ" type="search" placeholder="${t("heroSearchPh")}" value="${esc(f.q)}" autocomplete="off"></label>
        <label class="field city"><span class="field-ic">${icon("pin")}</span>
          <select id="heroCity">${cities.map(([c,l])=>`<option value="${c}" ${f.city===c?"selected":""}>${l}</option>`).join("")}</select></label>
        <button class="btn btn-volt" type="submit">${t("search")}</button>
      </form>
      <div class="hero-stats">
        <div class="st"><b>40<i>+</i></b><span>${t("statVenues")}</span></div>
        <div class="st"><b>12k<i>+</i></b><span>${t("statPlayers")}</span></div>
        <div class="st"><b>4.8<i>★</i></b><span>${t("statRating")}</span></div>
        <div class="st"><b>3</b><span>${t("statCities")}</span></div>
      </div>
    </div>
    <div class="hero-visual">
      <div class="float-chip fc-a"><span class="ball-dot"></span><span><span class="num">23</span> ${t("courtsFree")}<small>${t("nextSlot")}: <span class="time">18:00</span> • ${S.lang==="ar"?"الزمالك":"Zamalek"}</small></span></div>
      <div class="court-card">
        <div class="cc-head"><span>${S.lang==="ar"?"فولت بادل — الزمالك":"Volt Padel — Zamalek"}</span><span class="live-pill">${t("liveNow")}</span></div>
        ${courtSVG(96,1)}
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          ${[18,19,20,21].map(h=>`<span class="pill ${h===20?"volt":""}" ><span class="time">${fmtTime(h)}</span></span>`).join("")}
          <span class="pill" style="margin-inline-start:auto">${money(770)} ${t("egp")}</span>
        </div>
      </div>
      <div class="float-chip fc-b"><span class="fc-ic">${icon("users")}</span><span><span class="num">47</span> ${t("playersLooking")}<small><a href="#/games" style="text-decoration:underline">${t("joinGame")} ←</a></small></span></div>
    </div>
  </div></section>
  <div class="ticker" aria-hidden="true"><div class="ticker-track">${tickerItems}</div><div class="ticker-track">${tickerItems}</div></div>

  <section class="section" id="discover">
    <div class="section-head"><div><div class="eyebrow">${t("navHome")}</div>
      <h2>${t("discover")}</h2><p>${t("discoverSub")}</p></div>
      <span class="pill soft"><span class="num">${list.length}</span> ${t("results")}</span></div>
    <div class="filters">
      <div class="filters-row">
        <label class="search-box"><span class="field-ic">${icon("search")}</span><input id="fQ" type="search" placeholder="${t("searchPh")}" value="${esc(f.q)}" autocomplete="off"></label>
        <div class="seg" role="group" aria-label="type">
          ${[["both",t("both")],["indoor",t("indoor")],["outdoor",t("outdoor")]].map(([v,l])=>
            `<button data-act="ftype" data-v="${v}" class="${f.type===v?"on":""}">${l}</button>`).join("")}
        </div>
        <select class="select" id="fPrice" aria-label="${t("maxPrice")}">
          <option value="0">${t("anyPrice")}</option>
          ${[400,500,600].map(p=>`<option value="${p}" ${f.maxPrice===p?"selected":""}>≤ ${money(p)} ${t("egp")}</option>`).join("")}
        </select>
        <select class="select" id="fSort" aria-label="${t("sortBy")}">
          ${[["rec",t("sortRec")],["price",t("sortPrice")],["rating",t("sortRating")]].map(([v,l])=>
            `<option value="${v}" ${f.sort===v?"selected":""}>${l}</option>`).join("")}
        </select>
      </div>
      <div class="filters-row"><span class="lbl">${t("filtersCity")}:</span>
        ${cities.map(([c,l])=>`<button class="chip ${f.city===c?"on":""}" data-act="fcity" data-v="${c}">${l}</button>`).join("")}
      </div>
    </div>
    <div style="height:20px"></div>
    ${S.loading ? skeletonGrid() : list.length
      ? `<div class="venue-grid">${list.map(venueCard).join("")}</div>`
      : `<div class="empty"><span class="ball-dot"></span><h3>${t("noVenues")}</h3><p>${t("noVenuesSub")}</p>
         <button class="btn btn-volt" data-act="clear-filters" style="margin-top:10px">${t("clearFilters")}</button></div>`}
  </section></div>`;
}

/* ---------------- VENUE + SLOT PICKER ---------------- */
async function loadSlots(v, date){
  if (S.demo === false){
    try{
      const d = await api(`/api/availability?venueId=${encodeURIComponent(v.id)}&date=${date}`);
      const raw = asList(d);
      if (raw.length) return raw.map(s=>({
        id: s.id || s.slotId, venueId:v.id, date, court: s.court ?? s.courtNumber ?? s.courtId ?? 1,
        hour: s.hour ?? (s.startTime ? parseInt(s.startTime.slice(11,13)||s.startTime.slice(0,2)) : 18),
        price: s.price ?? slotPrice(v, s.hour ?? 18), peak: s.peak ?? isPeak(s.hour ?? 18),
        status: (s.status||"open").toLowerCase(),
      }));
    }catch{ setDemo(true); }
  }
  return genSlots(v, date);
}
function slotBtn(s){
  const tag = s.status==="held" ? `<span class="slot-tag">${t("heldTag")}</span>`
    : s.status==="booked" ? `<span class="slot-tag">⏳</span>`
    : s.status==="past" ? `<span class="slot-tag">${t("pastTag")}</span>` : "";
  return `<button class="slot ${s.status} ${s.peak?"peak":""}" data-act="slot" data-id="${esc(s.id)}"
      ${s.status==="held"||s.status==="past"?"disabled":""}
      aria-label="${fmtTime(s.hour)} ${s.status}">
    <span class="time">${fmtTime(s.hour)}</span>${tag}
    <span class="slot-price">${money(s.price)}</span></button>`;
}
function slotsHTML(v){
  const courts = courtsOf(v);
  return `<div class="courts-scroll"><div class="courts-grid" style="grid-template-columns:repeat(${courts.length},minmax(168px,1fr))">
    ${courts.map(c=>`<div class="court-col">
      <div class="court-col-head"><b>${S.lang==="ar"?c.nameAr:c.nameEn}</b>
        <span>${c.panoramic?t("panoramic"):t("classic")} • ${v.indoor?t("indoor"):t("outdoor")}</span></div>
      <div class="slot-list">${S.slots.filter(s=>s.court===c.n).map(slotBtn).join("")}</div>
    </div>`).join("")}
  </div></div>`;
}
async function viewVenue(id){
  let v = venueById(id);
  if (!v && S.demo === false){
    try{ v = normVenue(await api(`/api/venues/${encodeURIComponent(id)}`)); }catch{ setDemo(true); }
  }
  if (!v) v = VENUES[0];
  S.slotVenue = v;
  if (!S.slotDate) S.slotDate = todayStr(+(qs.get("day")||0));
  S.slots = await loadSlots(v, S.slotDate);
  const dates = Array.from({length:14},(_,i)=>todayStr(i));
  const openCount = S.slots.filter(s=>s.status==="open").length;
  return `<div class="view">
    <a class="back-link" href="#/">→ ${t("backVenues")}</a>
    <div class="gallery">
      <div class="g-main">${courtSVG(v.hue,1,venueName(v))}<span class="pill g-tag">★ <span class="num">${v.rating.toFixed(1)}</span> • <span class="num">${money(v.reviews)}</span> ${t("reviewsWord")}</span></div>
      <div class="g-side">${courtSVG(v.hue+24,0)}</div>
      <div class="g-side">${courtSVG(v.hue-24,2)}<span class="pill volt g-tag">${v.indoor?t("indoor"):t("outdoor")} • <span class="num">${v.courts}</span> ${t("courts")}</span></div>
    </div>
    <div class="venue-head">
      <div><h1>${esc(venueName(v))}</h1>
        <div class="venue-meta" style="margin-top:7px;font-size:1rem">
          <span class="stars">${stars(v.rating)}</span><b class="num">${v.rating.toFixed(1)}</b>
          <span>•</span><span class="meta-ic">${icon("pin","ic ic-sm")} ${esc(areaName(v))}، ${esc(cityName(v))}</span>
          <span>•</span><span class="num">${v.dist} ${t("km")}</span></div></div>
      <div class="price-from" style="text-align:end"><small>${t("from")}</small>
        <b>${money(v.price)}</b> <span>${t("egp")} ${t("perHour")}</span></div>
    </div>
    <div class="two-col">
      <div style="display:flex;flex-direction:column;gap:18px;min-width:0">
        <section class="card"><h3>${t("about")}</h3><p class="muted">${esc(S.lang==="ar"?v.aboutAr:v.aboutEn)}</p>
          <h3 style="margin-top:22px">${t("amenities")}</h3>
          <div class="amen-grid">${v.amenities.map(a=>`<div class="amen-item"><span class="ai">${icon(AMENITIES[a].ic)}</span>${AMENITIES[a][S.lang]}</div>`).join("")}</div>
        </section>
        <section class="card"><h3>${t("courtsList")}</h3>
          ${courtsOf(v).map(c=>`<div class="court-row">
            <div class="court-thumb">${courtSVG(v.hue + c.n*9, c.n%3)}</div>
            <div style="flex:1;min-width:0"><b>${S.lang==="ar"?c.nameAr:c.nameEn}</b>
              <div class="muted small">${c.panoramic?t("panoramic"):t("classic")} • ${t("surface")} • ${t("lights")}</div></div>
            <span class="pill soft">${v.indoor?t("indoor"):t("outdoor")}</span></div>`).join("")}
        </section>
        <section class="card"><h3>${t("reviews")}</h3>
          ${REVIEW_POOL.map(r=>`<div class="review"><div class="review-head">
            <span class="mini-avatar" style="background:${r.color}">${esc(initials(S.lang==="ar"?r.nameAr:r.nameEn))}</span>
            <div><b>${esc(S.lang==="ar"?r.nameAr:r.nameEn)}</b><div class="stars">${stars(r.stars)}</div></div></div>
            <p class="muted">${esc(S.lang==="ar"?r.ar:r.en)}</p></div>`).join("")}
        </section>
      </div>
      <aside class="card sticky-card">
        <h3 class="h-ic">${icon("calendar")} ${t("pickSlot")}</h3>
        <p class="muted small" style="margin-bottom:14px">${t("pickSlotSub")}</p>
        <div class="price-rows" style="border:none;margin:0;padding:0">
          <div class="price-row"><span>${t("legendOpen")} • ${dateLabel(S.slotDate)}</span><b>${openCount}</b></div>
          <div class="price-row"><span>${t("from")}</span><b>${money(v.price)} ${t("egp")}</b></div>
          <div class="price-row"><span>${t("legendPeak")} <span class="time">18:00–22:00</span></span><b>×1.4</b></div>
        </div>
        <a class="btn btn-volt btn-block" href="#slots" data-act="scroll-slots" style="margin-top:16px">${t("bookNow")} ↓</a>
        ${S.demo?`<button class="btn btn-ghost btn-block" data-act="race" style="margin-top:10px">${icon("zap","ic ic-sm")} ${t("raceBtn")}</button>
        <p class="hint small muted" style="margin-top:9px">${t("raceHint")}</p>`:""}
      </aside>
    </div>

    <section class="slot-wrap" id="slots">
      <div class="section-head"><div><div class="eyebrow">${esc(venueName(v))}</div>
        <h2>${t("pickSlot")}</h2><p>${t("pickSlotSub")}</p></div></div>
      <div class="date-strip" id="dateStrip">
        ${dates.map(d=>`<button class="date-chip ${d===S.slotDate?"on":""}" data-act="date" data-v="${d}">
          <small>${d===todayStr()?t("today"):dayName(d)}</small><b>${dObj(d).getDate()}</b><span>${monthShort(d)}</span></button>`).join("")}
      </div>
      <div class="legend">
        <span><i></i>${t("legendOpen")}</span>
        <span class="lg-peak"><i></i>${t("legendPeak")} ×1.4</span>
        <span class="lg-held"><i></i>${t("legendHeld")}</span>
        <span class="lg-booked"><i></i>${t("legendBooked")} ⏳</span>
        <span style="margin-inline-start:auto" class="live-pill">${t("liveNow")}</span>
      </div>
      <div id="slotsBox">${slotsHTML(v)}</div>
    </section>
  </div>`;
}
async function refreshSlots(flashId){
  const v = S.slotVenue; if (!v) return;
  S.slots = await loadSlots(v, S.slotDate);
  const box = document.getElementById("slotsBox");
  if (box) box.innerHTML = slotsHTML(v);
  if (flashId){
    const el = box?.querySelector(`[data-id="${CSS.escape(flashId)}"]`);
    el?.classList.add("flash"); el?.scrollIntoView({behavior:"smooth",block:"center"});
  }
}

/* ---------------- HOLD + CHECKOUT ---------------- */
let holdTimer = null;
function stopHoldTimer(){ if (holdTimer) clearInterval(holdTimer); holdTimer = null; }
function priceBreakdown(){
  const h = S.hold; if (!h) return {};
  const sub = h.slot.price;
  let disc = 0;
  if (h.promo && PROMOS[h.promo]) disc = PROMOS[h.promo].pct ? Math.round(sub*PROMOS[h.promo].pct/100) : PROMOS[h.promo].flat;
  const fee = 20;
  return { sub, disc, fee, total: Math.max(0, sub - disc + fee) };
}
async function startHold(slot, opts={}){
  if (!S.user){ openAuth("login", ()=>startHold(slot, opts)); toast(t("loginFirst"), t("loginFirstSub"), "lock"); return; }
  const v = S.slotVenue;
  /* simulated race: another player wins this one */
  if (opts.race){
    DEMO.taken[slot.id] = "booked"; saveDemo();
    await refreshSlots(slot.id);
    openModal(`${modalHead(t("raceLost"), t("raceLostSub"))}
      <div class="summary-card"><div class="sc-title">${esc(venueName(v))}</div>
        <p class="muted">${dateLabel(slot.date)} • <span class="time">${fmtTime(slot.hour)}</span> • ${t("court")} <span class="num">${slot.court}</span></p></div>
      <button class="btn btn-volt btn-block" data-act="waitlist" data-id="${esc(slot.id)}">⏳ ${t("waitlistJoin")}</button>
      <button class="btn btn-ghost btn-block" data-act="close-modal" style="margin-top:10px">${t("pickSlot")}</button>`);
    toast(t("raceLost"), t("raceLostSub"), "zap", true);
    return;
  }
  let holdId = uid("hold_");
  if (S.demo === false){
    try{
      const d = await api("/api/holds", { method:"POST", body:{ slotId: slot.id } });
      holdId = d.id || d.holdId || holdId;
    }catch(e){
      if (e.status === 409){ toast(t("slotTaken"), t("heldByOther"), "zap", true); refreshSlots(slot.id); return; }
      setDemo(true);
    }
  }
  if (S.demo){ DEMO.taken[slot.id] = "held"; saveDemo(); }
  S.hold = { id:holdId, slot, venue:v, expiresAt: Date.now() + 120000, idem: idemKey(), promo:null, method:"card" };
  renderCheckout();
  refreshSlots();
}
function renderCheckout(){
  const h = S.hold; if (!h) return;
  const p = priceBreakdown();
  const C = 2 * Math.PI * 25;
  openDrawer(`
    <div class="drawer-head"><h2>${t("checkout")}</h2>
      <button class="x-btn" data-act="close-drawer" aria-label="Close">${icon("x")}</button></div>
    <div class="hold-banner">
      <div class="ring-wrap" id="ringWrap">
        <svg width="58" height="58" viewBox="0 0 58 58">
          <circle class="ring-bg" cx="29" cy="29" r="25" fill="none" stroke-width="5"/>
          <circle class="ring-fg" id="ringFg" cx="29" cy="29" r="25" fill="none" stroke-width="5"
            stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0"/>
        </svg><div class="ring-time" id="ringTime">2:00</div>
      </div>
      <div style="flex:1;min-width:0"><b class="h-ic">${icon("lock","ic ic-sm")} ${t("holdFor")}</b><span>${t("holdSub")}</span>
        <div class="hold-bar"><i id="holdBar" style="width:100%"></i></div></div>
    </div>
    <div class="summary-card">
      <div style="border-radius:14px;overflow:hidden;height:104px;margin-bottom:14px">${courtSVG(h.venue.hue,1)}</div>
      <div class="sc-title">${esc(venueName(h.venue))}</div>
      <p class="muted meta-ic">${icon("pin","ic ic-sm")} ${esc(areaName(h.venue))}، ${esc(cityName(h.venue))}</p>
      <div class="price-rows">
        <div class="price-row"><span class="meta-ic">${icon("calendar","ic ic-sm")} ${dateLabel(h.slot.date)}</span><b class="time">${fmtTime(h.slot.hour)}–${fmtTime(h.slot.hour+1)}</b></div>
        <div class="price-row"><span class="meta-ic">${icon("racket","ic ic-sm")} ${t("court")} <span class="num">${h.slot.court}</span> • ${h.venue.indoor?t("indoor"):t("outdoor")}</span>
          ${h.slot.peak?`<span class="pill volt">${icon("flame","ic ic-sm")} ${t("legendPeak")}</span>`:`<b>1 ${t("hour")}</b>`}</div>
      </div>
    </div>
    <form class="promo-row" id="promoForm">
      <input id="promoInput" placeholder="${t("promoPh")}" value="${esc(h.promo||"")}" autocomplete="off" aria-label="${t("promoPh")}">
      <button class="btn btn-ghost" type="submit">${t("apply")}</button>
    </form>
    ${h.promo ? `<p class="promo-ok">${icon("check","ic ic-sm")} ${t("promoOk")}: <span class="num">${esc(h.promo)}</span></p>`
              : `<p class="muted small" style="margin:-6px 0 14px">${icon("tag","ic ic-sm")} ${t("promoHint")}</p>`}
    <div class="summary-card"><div class="price-rows" style="border:none;margin:0;padding:0">
      <div class="price-row"><span>${t("subtotal")}${h.slot.peak?` <small>(${t("peakNote")})</small>`:""}</span><b>${money(p.sub)} ${t("egp")}</b></div>
      ${p.disc?`<div class="price-row discount"><span>${t("discount")} (${esc(h.promo)})</span><b>−${money(p.disc)} ${t("egp")}</b></div>`:""}
      <div class="price-row"><span>${t("serviceFee")}</span><b>${money(p.fee)} ${t("egp")}</b></div>
      <div class="price-row total"><span>${t("total")} <small class="muted">(${t("vatNote")})</small></span><b>${money(p.total)} ${t("egp")}</b></div>
    </div></div>
    <h3 style="font-weight:900;margin-bottom:11px">${t("payMethod")}</h3>
    <div class="pay-methods">
      ${[["card","card",t("payCard")],["wallet","phone",t("payWallet")],["cash","cash",t("payCash")]].map(([m,ic,l])=>
        `<button class="pay-method ${h.method===m?"on":""}" data-act="paymethod" data-v="${m}"><span class="pm-ic">${icon(ic)}</span>${l}</button>`).join("")}
    </div>
    <button class="btn btn-volt btn-lg btn-block" id="payBtn" data-act="pay">${icon("lock","ic ic-sm")} ${t("payNow")} • <span class="num">${money(p.total)} ${t("egp")}</span></button>
    <button class="btn btn-ghost btn-block" data-act="release-hold" style="margin-top:10px">${t("cancelHold")}</button>
    <p class="idem-note">${t("idemNote")}: ${esc(h.idem.slice(0,18))}… • ${t("idemSub")}</p>
  `);
  stopHoldTimer();
  const tick = () => {
    const left = Math.max(0, h.expiresAt - Date.now());
    const sec = Math.ceil(left/1000);
    const rt = document.getElementById("ringTime");
    if (!rt){ stopHoldTimer(); return; }
    rt.textContent = `${Math.floor(sec/60)}:${pad(sec%60)}`;
    document.getElementById("ringFg").style.strokeDashoffset = C * (1 - left/120000);
    document.getElementById("holdBar").style.width = (left/1200) + "%";
    document.getElementById("ringWrap").classList.toggle("urgent", sec <= 30);
    if (left <= 0){ expireHold(); }
  };
  tick(); holdTimer = setInterval(tick, 250);
}
async function releaseHold(silent){
  const h = S.hold; if (!h) return;
  stopHoldTimer();
  if (S.demo === false){ try{ await api(`/api/holds/${h.id}`, {method:"DELETE"}); }catch{} }
  if (S.demo && DEMO.taken[h.slot.id] === "held"){ delete DEMO.taken[h.slot.id]; saveDemo(); }
  S.hold = null;
  if (!silent) refreshSlots();
}
function expireHold(){
  releaseHold();
  closeDrawer();
  toast(t("holdExpired"), t("holdExpiredSub"), "clock", true);
  refreshSlots();
}
async function payNow(){
  const h = S.hold; if (!h || h.paying) return;
  h.paying = true;
  const btn = document.getElementById("payBtn");
  if (btn){ btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> ${t("paying")}`; }
  const p = priceBreakdown();
  let booking = null;
  if (S.demo === false){
    try{
      const d = await api(`/api/holds/${h.id}/confirm`, { method:"POST", body:{ promoCode: h.promo || undefined } });
      booking = d.booking || d;
      await api("/api/payments", { method:"POST", idem: h.idem,
        body:{ bookingId: booking.id, method: h.method } }).catch(()=>{});
    }catch(e){
      if (e.status === 409){ h.paying=false; toast(t("slotTaken"), t("heldByOther"), "zap", true); closeDrawer(); S.hold=null; refreshSlots(h.slot.id); return; }
      setDemo(true);
    }
  }
  if (!booking){
    await new Promise(r=>setTimeout(r, 1300)); /* simulated gateway */
    booking = {
      id: uid("bk"), venueId: h.venue.id, date: h.slot.date, hour: h.slot.hour,
      court: h.slot.court, status:"confirmed", amount:p.total,
      code:"CT-" + Math.random().toString(36).slice(2,8).toUpperCase(),
    };
    DEMO.bookings.unshift(booking);
    DEMO.taken[h.slot.id] = "booked";
    DEMO.notifs.unshift({ id:uid("n"), ic:"checkCircle", read:false, mins:0,
      titleAr:"اتأكّد حجزك", titleEn:"Booking confirmed",
      bodyAr:`${h.venue.nameAr} — ${h.slot.date} ${fmtTime(h.slot.hour)}، كود ${booking.code}`,
      bodyEn:`${h.venue.nameEn} — ${h.slot.date} ${fmtTime(h.slot.hour)}, code ${booking.code}` });
    saveDemo();
  }
  stopHoldTimer(); S.hold = null;
  closeDrawer(); renderChrome(); refreshSlots();
  openModal(`
    <div style="text-align:center">
      <svg class="success-anim" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><path d="M32 52l13 13 24-28"/></svg>
      <h2>${t("successTitle")}</h2><p class="sub">${t("successSub")}</p>
      <div class="summary-card" style="text-align:start">
        <div class="sc-title">${esc(venueName(h.venue))}</div>
        <p class="muted">${dateLabel(h.slot.date)} • <span class="time">${fmtTime(h.slot.hour)}–${fmtTime(h.slot.hour+1)}</span> • ${t("court")} <span class="num">${h.slot.court}</span></p>
        <div class="price-rows"><div class="price-row total"><span>${t("total")}</span><b>${money(p.total)} ${t("egp")}</b></div></div>
      </div>
      <small class="muted" style="font-weight:800">${t("bookingCode")}</small>
      <div class="booking-code">${esc(booking.code || booking.id)}</div>
      <button class="btn btn-volt btn-block" data-act="goto-bookings">${t("viewBookings")}</button>
      <button class="btn btn-ghost btn-block" data-act="close-modal" style="margin-top:10px">${t("done")}</button>
    </div>`);
}
async function joinWaitlist(slotId){
  if (S.demo === false){
    try{ await api("/api/waitlist", {method:"POST", body:{slotId}}); }
    catch{ setDemo(true); }
  }
  if (S.demo){ DEMO.waitlist.push(slotId); saveDemo(); }
  closeModal();
  toast(t("waitlistDone"), t("waitlistSub"), "hourglass");
}

/* ---------------- AUTH ---------------- */
let authNext = null;
function openAuth(mode="login", next=null){
  authNext = next;
  const isLogin = mode === "login";
  openModal(`
    ${modalHead(t("authTitle"), t("authSub"))}
    <div class="seg" style="margin-bottom:18px">
      <button data-act="auth-mode" data-v="login" class="${isLogin?"on":""}" style="flex:1">${t("doLogin")}</button>
      <button data-act="auth-mode" data-v="register" class="${!isLogin?"on":""}" style="flex:1">${t("doRegister")}</button>
    </div>
    <form class="form" id="authForm" data-mode="${mode}">
      ${isLogin?"":`<div><label>${t("name")}</label><input name="name" required autocomplete="name" placeholder="${S.lang==="ar"?"مثال: عمر فاروق":"e.g. Omar Farouk"}"></div>
      <div><label>${t("phone")}</label><input name="phone" type="tel" autocomplete="tel" placeholder="01xxxxxxxxx" dir="ltr" style="text-align:end"></div>`}
      <div><label>${t("email")}</label><input name="email" type="email" required autocomplete="email" placeholder="you@example.com" dir="ltr" style="text-align:end"></div>
      <div><label>${t("password")}</label><input name="password" type="password" required minlength="4" autocomplete="${isLogin?"current-password":"new-password"}" placeholder="••••••••"></div>
      <button class="btn btn-volt btn-lg btn-block" type="submit">${isLogin?t("doLogin"):t("doRegister")}</button>
    </form>
    <p class="muted small" style="text-align:center;margin-top:16px;font-weight:800">${t("demoAccounts")}</p>
    <div class="demo-accounts">
      <button class="demo-acc" data-act="demo-login" data-v="player"><b class="h-ic">${icon("racket","ic ic-sm")} ${t("demoPlayer")}</b><span>player@courtly.eg</span></button>
      <button class="demo-acc" data-act="demo-login" data-v="admin"><b class="h-ic">${icon("stadium","ic ic-sm")} ${t("demoAdmin")}</b><span>admin@courtly.eg</span></button>
    </div>`);
}
function setUser(user, token){
  S.user = user; S.token = token || S.token;
  store.set("user", user); if (token) store.set("token", token);
  renderChrome();
}
async function doAuth(mode, data){
  if (S.demo === false){
    try{
      const d = await api(`/api/auth/${mode}`, { method:"POST", body:data });
      setUser(d.user || { name:data.name || data.email.split("@")[0], email:data.email, role:d.role||"player" }, d.token || d.accessToken);
      afterAuth(); return;
    }catch(e){
      if (e.status && e.status < 500){ toast(t("authTitle"), e.message, "lock", true); return; }
      setDemo(true);
    }
  }
  const isAdmin = (data.email||"").startsWith("admin@");
  setUser({
    name: data.name || (isAdmin ? (S.lang==="ar"?"مدير كورتلي":"Courtly Manager") : (S.lang==="ar"?"عمر فاروق":"Omar Farouk")),
    email: data.email, role: isAdmin ? "admin" : "player", level: 3.5, since: "2025",
  }, "demo-token-" + uid(""));
  afterAuth();
}
function afterAuth(){
  closeModal();
  toast(`${t("welcome")}، ${S.user.name.split(" ")[0]}`, S.demo ? t("demo") : "", "ball");
  if (authNext){ const n = authNext; authNext = null; n(); }
  else render();
}

/* ---------------- BOOKINGS ---------------- */
async function loadBookings(){
  if (S.demo === false){
    try{
      const d = await api("/api/bookings/me");
      return asList(d).map(b=>({
        id:b.id, venueId:b.venueId || b.venue_id, date:(b.date||b.startTime||todayStr()).slice(0,10),
        hour:b.hour ?? (b.startTime?parseInt(b.startTime.slice(11,13)):18), court:b.court ?? b.courtNumber ?? 1,
        status:(b.status||"confirmed").toLowerCase(), amount:b.amount ?? b.total ?? b.price ?? 0,
        code:b.code || b.id,
      }));
    }catch{ setDemo(true); }
  }
  return DEMO.bookings;
}
async function viewBookings(){
  if (!S.user) return authGate();
  const all = await loadBookings();
  const upcoming = all.filter(b=>b.date>=todayStr() && b.status!=="cancelled")
                      .sort((a,b)=>(a.date+a.hour).localeCompare(b.date+b.hour));
  const past = all.filter(b=>!(b.date>=todayStr() && b.status!=="cancelled"))
                  .sort((a,b)=>(b.date+b.hour).localeCompare(a.date+a.hour));
  const list = S.bookingsTab==="upcoming" ? upcoming : past;
  const statusPill = s => ({confirmed:`<span class="pill ok">✓ ${t("confirmed")}</span>`,
    cancelled:`<span class="pill red">${t("cancelled")}</span>`,
    completed:`<span class="pill soft">${t("completed")}</span>`,
    pending:`<span class="pill amber">${t("pendingPay")}</span>`}[s] || `<span class="pill soft">${esc(s)}</span>`);
  return `<div class="view">
    <div class="page-head"><div class="eyebrow">${icon("racket","ic ic-sm")} Courtly</div><h1>${t("myBookings")}</h1><p>${t("myBookingsSub")}</p></div>
    <div class="seg" style="width:max-content;max-width:100%;margin-bottom:20px">
      <button data-act="btab" data-v="upcoming" class="${S.bookingsTab==="upcoming"?"on":""}">${t("upcoming")} (<span class="num">${upcoming.length}</span>)</button>
      <button data-act="btab" data-v="past" class="${S.bookingsTab==="past"?"on":""}">${t("past")} (<span class="num">${past.length}</span>)</button>
    </div>
    ${list.length ? list.map(b=>{ const v=venueById(b.venueId)||VENUES[0]; return `
      <article class="booking-card">
        <div class="date-badge"><small>${dayName(b.date)}</small><b>${dObj(b.date).getDate()}</b><span>${monthShort(b.date)}</span></div>
        <div class="booking-info"><h3>${esc(venueName(v))}</h3>
          <div class="bi-meta"><span class="meta-ic">${icon("pin","ic ic-sm")} ${esc(areaName(v))}</span>
            <span class="time">${fmtTime(b.hour)}–${fmtTime(b.hour+1)}</span>
            <span>${t("court")} <span class="num">${b.court}</span></span>
            <span class="num" dir="ltr">${esc(b.code)}</span></div></div>
        <div class="booking-side">${statusPill(b.status)}
          <b class="num">${money(b.amount)} ${t("egp")}</b>
          <div style="display:flex;gap:8px">
            ${S.bookingsTab==="upcoming"
              ? `<button class="btn btn-danger btn-sm" data-act="cancel-booking" data-id="${b.id}">${t("cancelBooking")}</button>`
              : `<a class="btn btn-ghost btn-sm" href="#/venue/${v.id}">${t("rebook")}</a>`}
          </div></div>
      </article>`;}).join("")
    : `<div class="empty"><span class="ball-dot"></span>
        <h3>${S.bookingsTab==="upcoming"?t("noBookings"):t("noPast")}</h3>
        <p>${S.bookingsTab==="upcoming"?t("noBookingsSub"):t("noPastSub")}</p>
        <a class="btn btn-volt" href="#/" style="margin-top:10px">${t("discover")}</a></div>`}
  </div>`;
}
function authGate(){
  return `<div class="view"><div class="empty" style="margin-top:44px"><span class="ball-dot"></span>
    <h3>${t("loginFirst")}</h3><p>${t("loginFirstSub")}</p>
    <button class="btn btn-volt" data-act="auth" style="margin-top:10px">${t("login")}</button></div></div>`;
}
function confirmCancel(id){
  const b = DEMO.bookings.find(x=>x.id===id);
  let policy = t("cancelFree");
  if (b){
    const hrs = (new Date(`${b.date}T${pad(b.hour)}:00`) - Date.now())/36e5;
    policy = hrs > 6 ? t("cancelFree") : hrs > 1 ? t("cancelHalf") : t("cancelNone");
  }
  openModal(`${modalHead(t("cancelTitle"), policy)}
    <p class="muted" style="margin-bottom:18px">${t("refundNote")}</p>
    <button class="btn btn-danger btn-block" data-act="do-cancel" data-id="${id}">${t("yesCancel")}</button>
    <button class="btn btn-ghost btn-block" data-act="close-modal" style="margin-top:10px">${t("keepBooking")}</button>`);
}

/* ---------------- OPEN GAMES ---------------- */
const levelDots = l => { const n={beginner:2,intermediate:3,advanced:5}[l]||3;
  return `<span class="level-dots">${Array.from({length:5},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")}</span>`; };
async function loadGames(){
  if (S.demo === false){
    try{
      const d = await api("/api/open-games");
      const list = asList(d);
      if (list.length) return list.map(g=>({
        id:g.id, venueId:g.venueId, date:(g.date||todayStr()).slice(0,10), hour:g.hour??19,
        level:g.level||"intermediate", hostAr:g.hostName||g.host||"", hostEn:g.hostName||g.host||"",
        players:g.players||[], needed:g.needed ?? Math.max(0,4-(g.players?.length||0)),
        price:g.pricePerPlayer ?? g.price ?? 150, noteAr:g.note||"", noteEn:g.note||"",
      }));
    }catch{ setDemo(true); }
  }
  return DEMO.games;
}
async function viewGames(){
  const games = (await loadGames()).filter(g=>S.gamesLevel==="all"||g.level===S.gamesLevel);
  return `<div class="view">
    <div class="page-head" style="display:flex;justify-content:space-between;align-items:end;gap:16px;flex-wrap:wrap">
      <div><div class="eyebrow">${icon("users","ic ic-sm")} Courtly</div><h1>${t("games")}</h1><p>${t("gamesSub")}</p></div>
      <button class="btn btn-volt" data-act="create-game">${icon("plus","ic ic-sm")} ${t("createGame")}</button></div>
    <div class="filters-row" style="margin-bottom:20px">
      ${[["all",t("allLevels")],["beginner",t("beginner")],["intermediate",t("intermediate")],["advanced",t("advanced")]]
        .map(([v,l])=>`<button class="chip ${S.gamesLevel===v?"on":""}" data-act="glevel" data-v="${v}">${l}</button>`).join("")}
    </div>
    ${games.length ? `<div class="venue-grid">${games.map((g,i)=>{ const v=venueById(g.venueId)||VENUES[0];
      const joined = S.user && g.players.includes(S.user.name);
      return `<article class="game-card" style="animation:viewIn .5s ${i*60}ms both">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:start">
          <div><b style="font-size:1.08rem">${esc(venueName(v))}</b>
            <div class="muted small meta-ic">${icon("pin","ic ic-sm")} ${esc(areaName(v))} • ${dateLabel(g.date)} • <span class="time">${fmtTime(g.hour)}</span></div></div>
          <span class="pill ${g.needed?"volt":"soft"}">${g.needed?`<span class="num">${g.needed}</span> ${g.needed===1?t("spotLeft"):t("spotsLeft")}`:t("full")}</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="pill soft">${t(g.level)}</span>${levelDots(g.level)}
          <span class="muted small">${t("host")}: ${esc(S.lang==="ar"?g.hostAr:g.hostEn)}</span></div>
        ${(S.lang==="ar"?g.noteAr:g.noteEn)?`<p class="muted">“${esc(S.lang==="ar"?g.noteAr:g.noteEn)}”</p>`:""}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding-top:8px">
          <div class="avatars">
            ${g.players.map((p,j)=>`<span class="mini-avatar" style="background:${AV_COLORS[j%6]}" title="${esc(p)}">${esc(initials(p))}</span>`).join("")}
            ${Array.from({length:g.needed},()=>`<span class="spot-empty">${icon("plus","ic ic-sm")}</span>`).join("")}
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            <b class="num">${money(g.price)} ${t("egp")}<small class="muted"> ${t("perPlayer")}</small></b>
            ${joined?`<span class="pill ok">✓ ${t("joined")}</span>`
              :`<button class="btn btn-ink btn-sm" data-act="join-game" data-id="${g.id}" ${g.needed?"":"disabled"}>${t("join")}</button>`}
          </div>
        </div></article>`;}).join("")}</div>`
    : `<div class="empty"><span class="ball-dot"></span><h3>${t("noGames")}</h3><p>${t("noGamesSub")}</p>
       <button class="btn btn-volt" data-act="create-game" style="margin-top:10px">${icon("plus","ic ic-sm")} ${t("createGame")}</button></div>`}
  </div>`;
}
function openCreateGame(){
  if (!S.user){ openAuth("login", openCreateGame); return; }
  openModal(`${modalHead(t("createGameTitle"), t("gamesSub"))}
    <form class="form" id="gameForm">
      <div><label>${t("venue")}</label><select name="venueId">${S.venues.map(v=>`<option value="${v.id}">${esc(venueName(v))}</option>`).join("")}</select></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div><label>${t("date")}</label><input name="date" type="date" required value="${todayStr(1)}" min="${todayStr()}" max="${todayStr(13)}"></div>
        <div><label>${t("time")}</label><select name="hour">${TIMES.filter(h=>h>=8).map(h=>`<option value="${h}" ${h===19?"selected":""}>${fmtTime(h)}</option>`).join("")}</select></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div><label>${t("level")}</label><select name="level">
          <option value="beginner">${t("beginner")}</option>
          <option value="intermediate" selected>${t("intermediate")}</option>
          <option value="advanced">${t("advanced")}</option></select></div>
        <div><label>${t("playersNeeded")}</label><select name="needed">
          <option value="1">1</option><option value="2" selected>2</option><option value="3">3</option></select></div>
      </div>
      <div><label>${t("note")}</label><input name="note" placeholder="${t("notePh")}"></div>
      <button class="btn btn-volt btn-lg btn-block" type="submit">${icon("ball","ic ic-sm")} ${t("publishGame")}</button>
    </form>`);
}

/* ---------------- NOTIFICATIONS / PROFILE ---------------- */
async function viewNotifs(){
  let list = DEMO.notifs;
  if (S.demo === false && S.user){
    try{ const d = await api("/api/notifications");
      const raw = asList(d);
      if (raw.length) list = raw.map(n=>({ id:n.id, ic:"bell", read:!!n.read, mins:0,
        titleAr:n.title||"", titleEn:n.title||"", bodyAr:n.body||n.message||"", bodyEn:n.body||n.message||"" }));
    }catch{ setDemo(true); }
  }
  const ago = m => m<60 ? `${m} ${S.lang==="ar"?"دقيقة":"min"}` : m<1440 ? `${Math.round(m/60)} ${S.lang==="ar"?"ساعة":"h"}` : `${Math.round(m/1440)} ${S.lang==="ar"?"يوم":"d"}`;
  return `<div class="view">
    <div class="page-head" style="display:flex;justify-content:space-between;align-items:end;gap:16px;flex-wrap:wrap">
      <div><div class="eyebrow">${icon("bell","ic ic-sm")} Courtly</div><h1>${t("notifTitle")}</h1></div>
      <button class="btn btn-ghost btn-sm" data-act="mark-all">${t("markAll")}</button></div>
    ${list.length ? list.map(n=>`<div class="notif ${n.read?"":"unread"}">
        <span class="n-ic">${iconFor(n.ic)}</span>
        <div style="flex:1;min-width:0"><b>${esc(S.lang==="ar"?n.titleAr:n.titleEn)}</b>
          <p>${esc(S.lang==="ar"?n.bodyAr:n.bodyEn)}</p></div>
        <time>${ago(n.mins)}</time></div>`).join("")
      : `<div class="empty"><span class="ball-dot"></span><h3>${t("noNotif")}</h3><p>${t("noNotifSub")}</p></div>`}
  </div>`;
}
function viewProfile(){
  if (!S.user) return authGate();
  const u = S.user;
  const pref = (key,title,sub)=>`<div class="pref-row"><div><b>${title}</b><span>${sub}</span></div>
    <button class="switch ${S.prefs[key]?"on":""}" data-act="pref" data-v="${key}" role="switch" aria-checked="${S.prefs[key]}" aria-label="${title}"></button></div>`;
  return `<div class="view">
    <div style="height:26px"></div>
    <section class="profile-hero">
      <span class="avatar">${esc(initials(u.name))}</span>
      <div style="flex:1;min-width:220px">
        <h1 style="font-size:1.9rem;font-weight:900;line-height:1.25">${esc(u.name)}</h1>
        <p style="color:#a9c6ac" dir="ltr">${esc(u.email||"")}</p>
        <div style="display:flex;gap:8px;margin-top:11px;flex-wrap:wrap">
          <span class="pill volt">${t("levelWord")} <span class="num">${u.level||3.5}</span> • ${t("intermediate")}</span>
          <span class="pill">${t("memberSince")} <span class="num">${u.since||2025}</span></span>
          ${u.role==="admin"?`<span class="pill">${icon("stadium","ic ic-sm")} ${t("demoAdmin")}</span>`:""}
        </div></div>
      ${u.role==="admin"?`<a class="btn btn-volt" href="#/admin">${t("navAdmin")} ←</a>`:""}
    </section>
    <div class="stat-grid">
      <div class="stat-card"><b>48</b><span>${t("played")}</span><div class="delta">▲ 6 ${S.lang==="ar"?"الشهر ده":"this month"}</div></div>
      <div class="stat-card"><b>31</b><span>${t("wins")}</span><div class="delta">65% ${t("winRate")}</div></div>
      <div class="stat-card"><b>52</b><span>${t("hours")}</span><div class="delta">▲ 4 ${S.lang==="ar"?"الأسبوع ده":"this week"}</div></div>
      <div class="stat-card"><b>3.5</b><span>${t("levelWord")}</span><div class="delta">${t("intermediate")}</div></div>
    </div>
    <div class="two-col">
      <section class="card"><h3>${t("prefs")}</h3>
        ${pref("notif",t("prefNotif"),t("prefNotifSub"))}
        ${pref("peak",t("prefPeak"),t("prefPeakSub"))}
        ${pref("games",t("prefGames"),t("prefGamesSub"))}
        <div class="pref-row"><div><b>${t("language")}</b><span>${S.lang==="ar"?"العربية (RTL)":"English (LTR)"}</span></div>
          <button class="btn btn-ghost btn-sm" data-act="lang">${S.lang==="ar"?"English":"العربية"}</button></div>
        <div class="pref-row"><div><b>${t("theme")}</b><span>${S.theme==="dark"?t("dark"):t("light")}</span></div>
          <button class="btn btn-ghost btn-sm" data-act="theme">${icon(S.theme==="dark"?"sun":"moon","ic ic-sm")} ${S.theme==="dark"?t("light"):t("dark")}</button></div>
      </section>
      <aside class="card sticky-card"><h3 class="h-ic">${icon("racket","ic ic-sm")} ${t("myBookings")}</h3>
        <p class="muted" style="margin-bottom:14px">${t("myBookingsSub")}</p>
        <a class="btn btn-volt btn-block" href="#/bookings">${t("viewBookings")}</a>
        <a class="btn btn-ghost btn-block" href="#/games" style="margin-top:10px">${t("games")}</a>
        <button class="btn btn-danger btn-block" data-act="logout" style="margin-top:10px">${t("logout")}</button>
      </aside>
    </div>
  </div>`;
}

/* ---------------- ADMIN ---------------- */
function barChart(data, labels, fmt){
  const max = Math.max(...data) * 1.15, W=560, H=210, bw=46, gap=(W-40)/data.length;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img">
    ${[0.25,0.5,0.75,1].map(f=>`<line x1="20" x2="${W-10}" y1="${H-34-(H-60)*f}" y2="${H-34-(H-60)*f}" stroke="var(--line)" stroke-dasharray="4 5"/>`).join("")}
    ${data.map((v,i)=>{ const h=(H-60)*v/max, x=26+i*gap+(gap-bw)/2, y=H-34-h;
      const peak = v===Math.max(...data);
      return `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="9" fill="${peak?"var(--volt)":"var(--ink-3)"}" opacity="${peak?1:.82}">
          <animate attributeName="height" from="0" to="${h}" dur=".8s" fill="freeze"/>
          <animate attributeName="y" from="${H-34}" to="${y}" dur=".8s" fill="freeze"/></rect>
        <text x="${x+bw/2}" y="${y-8}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text)" font-family="Space Grotesk">${fmt(v)}</text>
        <text x="${x+bw/2}" y="${H-12}" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--muted)">${labels[i]}</text>`;}).join("")}
  </svg>`;
}
function lineChart(data, labels){
  const max = Math.max(...data)*1.2, min = Math.min(...data)*0.7, W=1080, H=250;
  const pts = data.map((v,i)=>[36+i*(W-72)/(data.length-1), H-36-(H-70)*(v-min)/(max-min)]);
  const path = pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img">
    <defs><linearGradient id="lg1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#c8f542" stop-opacity=".45"/><stop offset="1" stop-color="#c8f542" stop-opacity="0"/></linearGradient></defs>
    ${[0.33,0.66,1].map(f=>`<line x1="24" x2="${W-14}" y1="${H-36-(H-70)*f}" y2="${H-36-(H-70)*f}" stroke="var(--line)" stroke-dasharray="4 5"/>`).join("")}
    <path d="${path} L${pts[pts.length-1][0]} ${H-36} L${pts[0][0]} ${H-36} Z" fill="url(#lg1)"/>
    <path d="${path}" fill="none" stroke="#8fbf1e" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    ${pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="5.5" fill="var(--surface)" stroke="#8fbf1e" stroke-width="3"/>
      <text x="${p[0]}" y="${H-12}" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--muted)">${labels[i]}</text>`).join("")}
  </svg>`;
}
function donut(pct){
  const C = 2*Math.PI*52;
  return `<div style="display:flex;align-items:center;gap:18px">
    <div style="position:relative;width:128px;height:128px;flex:none">
      <svg width="128" height="128" viewBox="0 0 128 128" style="transform:rotate(-90deg)">
        <circle cx="64" cy="64" r="52" fill="none" stroke="var(--surface-3)" stroke-width="15"/>
        <circle cx="64" cy="64" r="52" fill="none" stroke="var(--volt-2)" stroke-width="15" stroke-linecap="round"
          stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct/100)}"/></svg>
      <div style="position:absolute;inset:0;display:grid;place-items:center;font-family:var(--font-num);font-weight:700;font-size:1.55rem">${pct}%</div>
    </div>
    <div class="muted" style="font-weight:600">${t("occupancy")}<br>
      <b style="color:var(--text)" class="num">312 / 420</b> ${S.lang==="ar"?"ساعة ملعب النهارده":"court-hours today"}</div></div>`;
}
async function viewAdmin(){
  if (!S.user || S.user.role !== "admin"){
    return `<div class="view"><div class="empty" style="margin-top:44px"><span class="ball-dot"></span>
      <h3>${t("adminGate")}</h3><p>${t("adminGateSub")}</p>
      <button class="btn btn-volt" data-act="demo-login" data-v="admin" style="margin-top:10px">${icon("stadium","ic ic-sm")} admin@courtly.eg</button></div></div>`;
  }
  let stats = null;
  if (S.demo === false){
    try{ stats = await api("/api/admin/stats"); }catch{ setDemo(true); }
  }
  const days = Array.from({length:7},(_,i)=>dayName(todayStr(i-6)));
  const occ = stats?.occupancyByDay || [58,64,61,72,84,93,78];
  const rev = stats?.revenueByDay || [18200,21400,19800,24600,31200,36800,28900];
  const rows = [
    ["عمر فاروق","volt-zamalek",20,"confirmed",770],["منى خالد","zayed-arena",19,"confirmed",840],
    ["يوسف ناصر","nile-newcairo",18,"pending",630],["سارة عادل","bahary-alex",21,"confirmed",588],
    ["كريم منصور","pyramid-view",17,"cancelled",650],["ليلى حسن","maadi-glass",20,"confirmed",700],
  ];
  const statusPill = s => ({confirmed:`<span class="pill ok">✓ ${t("confirmed")}</span>`,
    pending:`<span class="pill amber">${t("pendingPay")}</span>`,
    cancelled:`<span class="pill red">${t("cancelled")}</span>`}[s]);
  return `<div class="view">
    <div class="page-head"><div class="eyebrow">${icon("stadium","ic ic-sm")} Courtly Admin</div><h1>${t("admin")}</h1><p>${t("adminSub")}</p></div>
    <div class="admin-grid">
      <div class="stat-card"><span class="h-ic">${icon("wallet","ic ic-sm")} ${t("revenueToday")}</span><b>${money(stats?.revenueToday||28900)} <small style="font-size:.95rem">${t("egp")}</small></b><div class="delta">▲ 12% ${S.lang==="ar"?"عن امبارح":"vs yesterday"}</div></div>
      <div class="stat-card"><span class="h-ic">${icon("racket","ic ic-sm")} ${t("bookingsToday")}</span><b>${stats?.bookingsToday||64}</b><div class="delta">▲ 8 ${S.lang==="ar"?"حجوزات":"bookings"}</div></div>
      <div class="stat-card"><span class="h-ic">${icon("chart","ic ic-sm")} ${t("occupancy")}</span><b>${stats?.occupancy||74}%</b><div class="delta">${S.lang==="ar"?"الذروة ٩٣٪ الجمعة":"Peak 93% Friday"}</div></div>
      <div class="stat-card"><span class="h-ic">${icon("tag","ic ic-sm")} ${t("avgPrice")}</span><b>${money(stats?.avgPrice||512)} <small style="font-size:.95rem">${t("egp")}</small></b><div class="delta">▲ 4%</div></div>
    </div>
    <div class="two-charts">
      <section class="chart-card"><h3>${t("occWeek")}</h3><p class="sub">${t("occupancy")} %</p>
        ${barChart(occ, days, v=>v+"%")}</section>
      <section class="chart-card"><h3>${t("occupancy")} — ${t("today")}</h3><p class="sub">${t("liveNow")}</p>
        ${donut(stats?.occupancy||74)}
        <div class="price-rows">
          <div class="price-row"><span>${t("legendPeak")} <span class="time">18:00–22:00</span></span><b>91%</b></div>
          <div class="price-row"><span>${S.lang==="ar"?"الصباح":"Morning"} <span class="time">07:00–12:00</span></span><b>46%</b></div>
        </div></section>
    </div>
    <section class="chart-card" style="margin-top:16px"><h3>${t("revWeek")}</h3><p class="sub">${t("egp")}</p>
      ${lineChart(rev, days)}</section>
    <section class="section"><div class="section-head"><h2 style="font-size:1.4rem">${t("recentBookings")}</h2></div>
      <div class="table-wrap"><table><thead><tr>
        <th>${t("player")}</th><th>${t("venue")}</th><th>${t("time")}</th><th>${t("status")}</th><th>${t("amount")}</th>
      </tr></thead><tbody>
      ${rows.map(([name,vid,h,st,amt])=>{ const v=venueById(vid); return `<tr>
        <td><span style="display:flex;align-items:center;gap:10px"><span class="mini-avatar" style="background:${AV_COLORS[name.length%6]}">${esc(initials(name))}</span>${esc(name)}</span></td>
        <td>${esc(venueName(v))}</td><td><span class="time">${fmtTime(h)}</span></td>
        <td>${statusPill(st)}</td><td><b class="num">${money(amt)} ${t("egp")}</b></td></tr>`;}).join("")}
      </tbody></table></div></section>
    <section class="section"><div class="section-head"><h2 style="font-size:1.4rem">${t("manageVenues")}</h2></div>
      <div class="table-wrap"><table><thead><tr>
        <th>${t("venue")}</th><th>${t("filtersCity")}</th><th>${t("courts")}</th><th>${t("priceHour")}</th><th>${t("status")}</th><th></th>
      </tr></thead><tbody>
      ${S.venues.map(v=>`<tr>
        <td><b>${esc(venueName(v))}</b></td><td>${esc(cityName(v))}</td>
        <td class="num">${v.courts}</td>
        <td><input class="price-input" type="number" min="50" step="10" value="${v.price}" data-price-for="${v.id}" aria-label="${t("priceHour")}"></td>
        <td><span class="pill ${v.paused?"red":"ok"}">${v.paused?t("paused"):t("active")}</span></td>
        <td><div style="display:flex;gap:8px;align-items:center">
          <button class="switch ${v.paused?"":"on"}" data-act="venue-toggle" data-id="${v.id}" role="switch" aria-checked="${!v.paused}" aria-label="${esc(venueName(v))}"></button>
          <button class="btn btn-ghost btn-sm" data-act="venue-save" data-id="${v.id}">${t("save")}</button></div></td>
      </tr>`).join("")}
      </tbody></table></div></section>
  </div>`;
}

/* ---------------- router ---------------- */
let lastRouteKey = null;
async function render(opts = {}){
  renderChrome();
  const { page, param } = route();
  const app = document.getElementById("app");
  const key = page + "/" + (param || "");
  const routeChanged = key !== lastRouteKey;
  lastRouteKey = key;
  const keepY = window.scrollY;
  if (page === "venue") app.innerHTML = await viewVenue(param);
  else if (page === "bookings") app.innerHTML = await viewBookings();
  else if (page === "games") app.innerHTML = await viewGames();
  else if (page === "profile") app.innerHTML = viewProfile();
  else if (page === "notifications") app.innerHTML = await viewNotifs();
  else if (page === "admin") app.innerHTML = await viewAdmin();
  else app.innerHTML = viewHome();
  bindView();
  /* New page always starts at the top; in-page re-renders (filters,
     tabs, language) keep the reader where they were. Instant, so the
     smooth-scroll CSS can never leave a page mid-way. */
  if (routeChanged && !opts.keepScroll) window.scrollTo({ top:0, behavior:"instant" });
  else if (opts.keepScroll) window.scrollTo({ top:keepY, behavior:"instant" });
}
function applyPrefs(){
  document.documentElement.lang = S.lang;
  document.documentElement.dir = I18N[S.lang].dir;
  document.documentElement.dataset.theme = S.theme;
  document.title = S.lang==="ar" ? "Courtly — كورتلي | احجز ملعب بادل" : "Courtly — Book padel in Egypt";
  store.set("lang", S.lang); store.set("theme", S.theme);
  if (S.demo) setDemo(true);
}

/* ---------------- events ---------------- */
function bindView(){
  const hero = document.getElementById("heroSearch");
  hero?.addEventListener("submit", e=>{
    e.preventDefault();
    S.filters.q = document.getElementById("heroQ").value;
    S.filters.city = document.getElementById("heroCity").value;
    render().then(()=>document.getElementById("discover")?.scrollIntoView({behavior:"smooth"}));
  });
  const fq = document.getElementById("fQ");
  fq?.addEventListener("input", debounce(async ()=>{
    S.filters.q = fq.value;
    if (S.demo === false) await loadVenues();
    const pos = fq.selectionStart;
    render().then(()=>{ const n=document.getElementById("fQ"); n?.focus(); n?.setSelectionRange(pos,pos);
      document.getElementById("discover")?.scrollIntoView(); });
  }, 320));
  document.getElementById("fPrice")?.addEventListener("change", e=>{ S.filters.maxPrice=+e.target.value; render({keepScroll:true}); });
  document.getElementById("fSort")?.addEventListener("change", e=>{ S.filters.sort=e.target.value; render({keepScroll:true}); });
}
const debounce = (fn,ms)=>{ let id; return (...a)=>{ clearTimeout(id); id=setTimeout(()=>fn(...a),ms); }; };

document.addEventListener("click", async e=>{
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act, v = el.dataset.v, id = el.dataset.id;
  switch(act){
    case "lang": S.lang = S.lang==="ar"?"en":"ar"; applyPrefs(); render({keepScroll:true}); break;
    case "theme": S.theme = S.theme==="dark"?"light":"dark"; applyPrefs(); renderChrome(); break;
    case "auth": openAuth("login"); break;
    case "auth-mode": openAuth(v, authNext); break;
    case "demo-login": doAuth("login", { email: v==="admin"?"admin@courtly.eg":"player@courtly.eg", password: v==="admin"?"Admin123!":"Player123!" })
      .then(()=>{ if (v==="admin" && route().page!=="admin") location.hash="#/admin"; }); break;
    case "logout": S.user=null; S.token=null; store.set("user",null); store.set("token",null);
      location.hash="#/"; render(); break;
    case "notif": location.hash = "#/notifications"; break;
    case "close-modal": closeModal(); break;
    case "close-drawer": if (S.hold) await releaseHold(); closeDrawer(); break;
    case "release-hold": await releaseHold(); closeDrawer(); toast(t("cancelHold"), "", "undo"); break;
    case "fcity": S.filters.city=v; if (S.demo===false) await loadVenues(); render({keepScroll:true}); break;
    case "ftype": S.filters.type=v; render({keepScroll:true}); break;
    case "clear-filters": S.filters={q:"",city:"all",type:"both",maxPrice:0,sort:"rec"}; render({keepScroll:true}); break;
    case "date": S.slotDate=v; render().then(()=>document.getElementById("slots")?.scrollIntoView()); break;
    case "scroll-slots": e.preventDefault(); document.getElementById("slots")?.scrollIntoView({behavior:"smooth"}); break;
    case "slot": {
      const slot = S.slots.find(s=>s.id===id); if (!slot) break;
      if (slot.status==="booked"){ openModal(`${modalHead(t("slotTaken"), t("waitlistSub"))}
        <button class="btn btn-volt btn-block" data-act="waitlist" data-id="${esc(slot.id)}">${t("waitlistJoin")}</button>
        <button class="btn btn-ghost btn-block" data-act="close-modal" style="margin-top:10px">${t("pickSlot")}</button>`); }
      else if (slot.status==="open") startHold(slot);
      break; }
    case "race": {
      const open = S.slots.filter(s=>s.status==="open" && s.peak);
      const slot = open[Math.floor(Math.random()*open.length)] || S.slots.find(s=>s.status==="open");
      if (slot) startHold(slot, { race:true });
      break; }
    case "waitlist": joinWaitlist(id); break;
    case "paymethod": if (S.hold){ S.hold.method=v; renderCheckout(); } break;
    case "pay": payNow(); break;
    case "goto-bookings": closeModal(); location.hash="#/bookings"; break;
    case "btab": S.bookingsTab=v; render({keepScroll:true}); break;
    case "cancel-booking": confirmCancel(id); break;
    case "do-cancel": {
      if (S.demo===false){ try{ await api(`/api/bookings/${id}`,{method:"DELETE"}); }catch{ setDemo(true); } }
      const b = DEMO.bookings.find(x=>x.id===id); if (b) b.status="cancelled";
      saveDemo(); closeModal(); toast(t("cancelledOk"), t("refundNote"), "undo"); render(); break; }
    case "glevel": S.gamesLevel=v; render({keepScroll:true}); break;
    case "create-game": openCreateGame(); break;
    case "join-game": {
      if (!S.user){ openAuth("login", ()=>render()); break; }
      if (S.demo===false){ try{ await api(`/api/open-games/${id}/join`,{method:"POST",body:{}}); }catch{ setDemo(true); } }
      const g = DEMO.games.find(x=>x.id===id);
      if (g && g.needed>0 && !g.players.includes(S.user.name)){ g.players.push(S.user.name); g.needed--; saveDemo(); }
      toast(t("joined"), "", "users"); render(); break; }
    case "mark-all": DEMO.notifs.forEach(n=>n.read=true); saveDemo(); render(); break;
    case "pref": S.prefs[v]=!S.prefs[v]; store.set("prefs",S.prefs); render({keepScroll:true}); break;
    case "venue-toggle": {
      const ven = venueById(id); if (!ven) break;
      ven.paused = !ven.paused;
      DEMO.venueState[id] = { ...(DEMO.venueState[id]||{}), paused:ven.paused, price:ven.price };
      saveDemo(); render(); break; }
    case "venue-save": {
      const input = document.querySelector(`[data-price-for="${id}"]`);
      const ven = venueById(id); if (!ven || !input) break;
      ven.price = Math.max(50, +input.value || ven.price);
      DEMO.venueState[id] = { ...(DEMO.venueState[id]||{}), price:ven.price, paused:!!ven.paused };
      saveDemo(); toast(t("saved"), `${venueName(ven)} — ${money(ven.price)} ${t("egp")}`, "save"); break; }
  }
});
document.addEventListener("submit", async e=>{
  e.preventDefault();
  const form = e.target;
  if (form.id === "authForm"){
    const data = Object.fromEntries(new FormData(form));
    doAuth(form.dataset.mode, data);
  } else if (form.id === "promoForm"){
    const code = document.getElementById("promoInput").value.trim().toUpperCase();
    if (!S.hold) return;
    if (PROMOS[code]){ S.hold.promo = code; renderCheckout(); toast(t("promoOk"), code, "tag"); }
    else toast(t("promoBad"), t("promoHint"), "tag", true);
  } else if (form.id === "gameForm"){
    const d = Object.fromEntries(new FormData(form));
    const venue = venueById(d.venueId);
    const game = { id:uid("g"), venueId:d.venueId, date:d.date, hour:+d.hour, level:d.level,
      hostAr:S.user.name, hostEn:S.user.name, players:[S.user.name], needed:+d.needed,
      price: Math.round(slotPrice(venue,+d.hour)/4), noteAr:d.note||"", noteEn:d.note||"" };
    if (S.demo===false){ try{ await api("/api/open-games",{method:"POST",body:game}); }catch{ setDemo(true); } }
    if (S.demo){ DEMO.games.unshift(game); saveDemo(); }
    closeModal(); toast(t("gamePublished"), t("gamePublishedSub"), "ball"); render();
  }
});
document.addEventListener("keydown", e=>{
  if (e.key === "Escape"){ closeModal(); if (S.hold) releaseHold(); closeDrawer(); }
});
window.addEventListener("hashchange", () => render());
/* Mobile keyboard: bottom nav would float over the form — hide it
   while a field is focused, restore on blur. */
document.addEventListener("focusin", e=>{
  if (e.target.matches("input,select,textarea")) document.body.classList.add("kb-open");
});
document.addEventListener("focusout", e=>{
  if (e.target.matches("input,select,textarea"))
    setTimeout(()=>{ if (!document.activeElement?.matches("input,select,textarea")) document.body.classList.remove("kb-open"); }, 60);
});
if (window.visualViewport){
  const vv = window.visualViewport;
  const onVv = ()=> document.documentElement.style.setProperty("--vvh", vv.height + "px");
  vv.addEventListener("resize", onVv); onVv();
}

/* live demo ticker: a slot flips to held now and then */
setInterval(()=>{
  if (!S.demo || document.hidden || route().page!=="venue" || S.hold) return;
  const open = S.slots.filter(s=>s.status==="open" && s.peak);
  if (!open.length || Math.random() > .5) return;
  const slot = open[Math.floor(Math.random()*open.length)];
  DEMO.taken[slot.id] = "held"; saveDemo();
  refreshSlots(slot.id);
  toast(t("liveFlip"), `${fmtTime(slot.hour)} • ${t("court")} ${slot.court} — ${t("liveFlipSub")}`, "flame");
  setTimeout(()=>{ if (DEMO.taken[slot.id]==="held"){ delete DEMO.taken[slot.id]; saveDemo(); refreshSlots(); } }, 45000);
}, 40000);

/* ---------------- init ---------------- */
(async function init(){
  applyPrefs();
  S.venues = VENUES.map(v=>({ ...v, ...(DEMO.venueState[v.id]||{}) }));
  renderChrome();
  document.getElementById("app").innerHTML = `<div class="view"><div style="height:26px"></div>${skeletonGrid()}</div>`;
  await probeApi();
  if (S.demo) await loadVenues();
  if (S.token && S.demo===false){
    try{ const me = await api("/api/auth/me"); setUser(me.user||me, S.token); }catch{}
  }
  /* demo deep-links: ?as=player|admin, ?checkout=1 (auto-hold), ?promo=CODE */
  if (qs.get("as")){
    const admin = qs.get("as") === "admin";
    setUser({ name: admin ? (S.lang==="ar"?"مدير كورتلي":"Courtly Manager") : (S.lang==="ar"?"عمر فاروق":"Omar Farouk"),
      email: admin ? "admin@courtly.eg" : "player@courtly.eg",
      role: admin ? "admin" : "player", level:3.5, since:"2025" }, "demo-token");
  }
  await render();
  S.loading = false;
  if (route().page === "home") render();
  if (qs.get("checkout") && route().page === "venue"){
    const slot = S.slots.find(s=>s.status==="open" && s.peak) || S.slots.find(s=>s.status==="open");
    if (slot){ await startHold(slot);
      if (qs.get("promo") && S.hold){ S.hold.promo = qs.get("promo").toUpperCase(); renderCheckout(); } }
  }
  if (qs.get("scroll")) document.getElementById(qs.get("scroll"))?.scrollIntoView();
})();
