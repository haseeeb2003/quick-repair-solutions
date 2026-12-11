require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Service = require('./models/Service');
const Booking = require('./models/Booking');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const Notification = require('./models/Notification');
const { HARD_LABOR_TRADES } = require('./config/tradesAndLocations');

const LABORER_SEED = [
  // KARACHI (11 Service Providers across neighborhoods & all 9 trades)
  {
    fullName: 'Ahmed Khan',
    phoneNumber: '03001110004',
    email: 'ahmed.provider@qrs.pk',
    primaryTrade: 'electrical',
    profession: 'Master House & Solar Electrician (14 Yrs)',
    skills: ['House Wiring', 'Breaker & DB Panel', 'UPS & Inverter Setup', 'Solar Panel Wiring', 'Short Circuit Fault Repair'],
    city: 'Karachi',
    area: 'Gulshan-e-Iqbal',
    coords: [67.0924, 24.9207],
    visitFee: 500,
    exp: 14,
    avail: true,
    verified: true,
    score: 97,
    tier: 'Top Rated Pro',
    rating: 4.9,
    reviews: 64,
    jobs: 82,
    repeat: 23,
    onTime: 98,
    respMin: 6,
    sub: { skillQuality: 5.0, punctuality: 4.9, behavior: 4.9, fairPricing: 4.8 },
    bio: 'Certified residential & solar electrician in Gulshan Block 13-D. Neat DB panel dressing, earth leakage troubleshooting, and full UPS/hybrid inverter wiring with digital testing tools.',
    bioUr: 'گلشن اقبال میں 14 سالہ تجربہ کار الیکٹریشن۔ گھر کی مکمل وائرنگ، ڈی بی پینل، یو پی ایس اور سولر سسٹم کی معیاری فٹنگ۔'
  },
  {
    fullName: 'Abdul Jabbar',
    phoneNumber: '03001110005',
    email: 'jabbar.plumber@qrs.pk',
    primaryTrade: 'plumbing',
    profession: 'Senior Sanitary & Water Motor Specialist',
    skills: ['Pipe Leak Repair', 'Water Motor & Pump Repair', 'Bathroom Sanitary Fitting', 'Overhead Tank Fitting', 'Drain & Sewerage Unblocking'],
    city: 'Karachi',
    area: 'Gulshan-e-Iqbal',
    coords: [67.0985, 24.9162],
    visitFee: 500,
    exp: 11,
    avail: true,
    verified: true,
    score: 93,
    tier: 'Top Rated Pro',
    rating: 4.8,
    reviews: 49,
    jobs: 61,
    repeat: 17,
    onTime: 96,
    respMin: 8,
    sub: { skillQuality: 4.9, punctuality: 4.8, behavior: 4.9, fairPricing: 4.7 },
    bio: 'PPRC & UPVC concealed pipe specialist, automatic water motor float switch setup, concealed flush tank repair, and emergency leakage control across Gulshan & Johar.',
    bioUr: 'پی پی آر سی پائپ فٹنگ، پانی کی موٹر اور باتھ روم سینیٹری کے ماہر کاریگر۔ ایمرجنسی لیکیج کے لیے فوری دستیاب۔'
  },
  {
    fullName: 'Wazeer Ali',
    phoneNumber: '03001110006',
    email: 'wazeer.ac@qrs.pk',
    primaryTrade: 'ac_hvac',
    profession: 'DC Inverter AC & Refrigerator Specialist',
    skills: ['Split & Inverter AC Service', 'AC Gas Refilling (R410/R22)', 'AC Mounting & Dismounting', 'PCB & Compressor Repair', 'Refrigerator Cooling Fix'],
    city: 'Karachi',
    area: 'Johar (Gulistan-e-Johar)',
    coords: [67.1312, 24.9195],
    visitFee: 600,
    exp: 12,
    avail: true,
    verified: true,
    score: 95,
    tier: 'Top Rated Pro',
    rating: 4.9,
    reviews: 58,
    jobs: 74,
    repeat: 21,
    onTime: 97,
    respMin: 7,
    sub: { skillQuality: 4.9, punctuality: 4.8, behavior: 5.0, fairPricing: 4.8 },
    bio: 'Pressure-jacket chemical service for DC Inverter split ACs, genuine R410A/R32 vacuum gas charging, copper pipe brazing, and no-frost refrigerator compressor repair.',
    bioUr: 'ڈی سی انورٹر اے سی کیمیکل واش، اصلی گیس چارجنگ اور فریج کولنگ کی مکمل مرمت۔'
  },
  {
    fullName: 'Asif Mehmood',
    phoneNumber: '03001110007',
    email: 'asif.carpenter@qrs.pk',
    primaryTrade: 'carpentry',
    profession: 'Custom Kitchen Cabinet & Door Carpenter',
    skills: ['Door & Smart Lock Fitting', 'Kitchen Cabinets & Hinges', 'Wardrobe & Closet Repair', 'Bed & Sofa Frame Repair'],
    city: 'Karachi',
    area: 'North Nazimabad',
    coords: [67.0435, 24.9365],
    visitFee: 500,
    exp: 9,
    avail: true,
    verified: true,
    score: 88,
    tier: 'Trusted Pro',
    rating: 4.7,
    reviews: 31,
    jobs: 40,
    repeat: 11,
    onTime: 93,
    respMin: 12,
    sub: { skillQuality: 4.8, punctuality: 4.6, behavior: 4.8, fairPricing: 4.7 },
    bio: 'UV sheet kitchen cabinets, hydraulic hinge replacement, jammed wooden door planing, smart digital lock mortising, and sliding wardrobe rollers.',
    bioUr: 'دروازے، تالے، کچن کیبنٹ اور الماری کی مرمت و تیاری کے ماہر کارپینٹر۔'
  },
  {
    fullName: 'Manzoor Hussain',
    phoneNumber: '03001110008',
    email: 'manzoor.mason@qrs.pk',
    primaryTrade: 'masonry',
    profession: 'Master Tile Fitter & Seepage Mason',
    skills: ['Floor & Bathroom Tile Fixing', 'Marble & Granite Fitting', 'Wall Plaster & Brick Repair', 'Roof Seepage & Waterproofing'],
    city: 'Karachi',
    area: 'PECHS & Bahadurabad',
    coords: [67.0648, 24.8772],
    visitFee: 700,
    exp: 16,
    avail: true,
    verified: true,
    score: 92,
    tier: 'Top Rated Pro',
    rating: 4.8,
    reviews: 37,
    jobs: 49,
    repeat: 14,
    onTime: 95,
    respMin: 11,
    sub: { skillQuality: 4.9, punctuality: 4.7, behavior: 4.9, fairPricing: 4.7 },
    bio: 'Laser-leveled porcelain & Spanish bathroom tile installation, kitchen granite slabs, chemical bathroom waterproofing, and plaster restoration.',
    bioUr: 'باتھ روم اور فرش ٹائل، ماربل فٹنگ، پلستر اور چھت کی سیم و لیکیج کا پائیدار حل۔'
  },
  {
    fullName: 'Muhammad Pannah',
    phoneNumber: '03001110009',
    email: 'pannah.painter@qrs.pk',
    primaryTrade: 'painting',
    profession: 'Interior Painter, Seepage Putty & False Ceiling',
    skills: ['Interior Emulsion Paint', 'Exterior WeatherShield', 'Dampness & Seepage Putty', 'Furniture Wood Polish & Deco', 'Gypsum & POP False Ceiling'],
    city: 'Karachi',
    area: 'DHA & Clifton',
    coords: [67.0592, 24.8065],
    visitFee: 500,
    exp: 10,
    avail: true,
    verified: true,
    score: 86,
    tier: 'Trusted Pro',
    rating: 4.7,
    reviews: 28,
    jobs: 35,
    repeat: 9,
    onTime: 91,
    respMin: 14,
    sub: { skillQuality: 4.8, punctuality: 4.5, behavior: 4.8, fairPricing: 4.7 },
    bio: 'Dust-protected room painting, ICI/Berger silk finish, damp wall chemical base treatment, gypsum ceiling patch repair, and walnut wood polish.',
    bioUr: 'گھر اور آفس کا صاف ستھرا رنگ و روغن، سیم زدہ دیواروں کی مرمت اور فالس سیلنگ۔'
  },
  {
    fullName: 'Sajjad Ali',
    phoneNumber: '03001110010',
    email: 'sajjad.welder@qrs.pk',
    primaryTrade: 'welding',
    profession: 'Mobile Gate Welder, Solar Stand & Aluminum Fitter',
    skills: ['Main Gate & Hinge Welding', 'Safety Window Grills', 'Solar Stand Fabrication', 'Aluminum Sliding Windows', 'Fiber & Iron Carport Shed'],
    city: 'Karachi',
    area: 'Korangi & Landhi',
    coords: [67.1462, 24.8358],
    visitFee: 600,
    exp: 13,
    avail: true,
    verified: true,
    score: 90,
    tier: 'Trusted Pro',
    rating: 4.8,
    reviews: 33,
    jobs: 44,
    repeat: 12,
    onTime: 94,
    respMin: 10,
    sub: { skillQuality: 4.9, punctuality: 4.7, behavior: 4.8, fairPricing: 4.8 },
    bio: 'Portable welding machine on bike/loader for broken main gate hinges, elevated L2/custom 14-gauge galvanized solar structures, and window safety grills.',
    bioUr: 'مین گیٹ ویلڈنگ، کھڑکیوں کی حفاظتی گرل، شیڈ اور مضبوط سولر اسٹینڈ کی تیاری۔'
  },
  {
    fullName: 'Nadeem Appliance Mechanic',
    phoneNumber: '03001110011',
    email: 'nadeem.appliance@qrs.pk',
    primaryTrade: 'appliances',
    profession: 'Automatic Washing Machine, Geyser & Oven Specialist',
    skills: ['Automatic Washing Machine', 'Gas & Electric Geyser Repair', 'Microwave Oven & Air Fryer', 'LED TV Wall Mounting', 'Water Purifier (RO Plant)'],
    city: 'Karachi',
    area: 'Federal B Area',
    coords: [67.0638, 24.9319],
    visitFee: 500,
    exp: 8,
    avail: true,
    verified: false,
    score: 83,
    tier: 'Trusted Pro',
    rating: 4.6,
    reviews: 22,
    jobs: 29,
    repeat: 7,
    onTime: 92,
    respMin: 13,
    sub: { skillQuality: 4.7, punctuality: 4.5, behavior: 4.7, fairPricing: 4.6 },
    bio: 'Top-load & front-load inverter washing machine PCB/drain pump repair, instant gas geyser service, RO filter cartridge change, and microwave magnetron replacement.',
    bioUr: 'آٹومیٹک واشنگ مشین، انسٹنٹ گیزر، مائیکروویو اوون اور آر او فلٹر کی گھر بیٹھے مرمت۔'
  },
  {
    fullName: 'Safdar Tank & Deep Clean Team',
    phoneNumber: '03001110012',
    email: 'safdar.cleaning@qrs.pk',
    primaryTrade: 'cleaning_labor',
    profession: 'Water Tank Sanitizing, Sofa Wash & Shifting Crew',
    skills: ['Underground & Roof Tank Cleaning', 'Sofa & Mattress Shampoo Wash', 'Full Home Deep Cleaning', 'House Shifting Heavy Labor'],
    city: 'Karachi',
    area: 'Saddar & Garden',
    coords: [67.0291, 24.8615],
    visitFee: 500,
    exp: 7,
    avail: true,
    verified: true,
    score: 89,
    tier: 'Trusted Pro',
    rating: 4.8,
    reviews: 41,
    jobs: 53,
    repeat: 18,
    onTime: 95,
    respMin: 9,
    sub: { skillQuality: 4.8, punctuality: 4.8, behavior: 4.9, fairPricing: 4.7 },
    bio: '6-stage dewatering pump & antibacterial cleaning for underground/overhead water tanks, wet-vacuum 5-seater sofa shampooing, and careful furniture loading helpers.',
    bioUr: 'زیر زمین اور چھت کی ٹینکی کی جراثیم کش صفائی، صوفہ واش اور شفٹنگ مزدور۔'
  },
  {
    fullName: 'Kamran Siddiqui',
    phoneNumber: '03001110013',
    email: 'kamran.elec@qrs.pk',
    primaryTrade: 'electrical',
    profession: 'Emergency Fault & Generator/UPS Electrician',
    skills: ['Short Circuit Fault Repair', 'Ceiling Fan & Lights', 'UPS & Inverter Setup', 'Earthing & Voltage Stabilizer'],
    city: 'Karachi',
    area: 'DHA & Clifton',
    coords: [67.0541, 24.8112],
    visitFee: 600,
    exp: 6,
    avail: true,
    verified: true,
    score: 85,
    tier: 'Trusted Pro',
    rating: 4.7,
    reviews: 19,
    jobs: 24,
    repeat: 6,
    onTime: 94,
    respMin: 8,
    sub: { skillQuality: 4.7, punctuality: 4.8, behavior: 4.7, fairPricing: 4.6 },
    bio: 'Fast 30-minute arrival in Clifton & DHA Phases 1-8 for sudden phase failure, burnt changeover switches, SMD ceiling lights, and automatic voltage protectors.',
    bioUr: 'ڈی ایچ اے اور کلفٹن میں ایمرجنسی بجلی فالٹ، چینج اوور اور لائٹنگ کے ماہر۔'
  },
  {
    fullName: 'Rizwan Malik',
    phoneNumber: '03001110014',
    email: 'rizwan.plumb@qrs.pk',
    primaryTrade: 'plumbing',
    profession: 'Geyser, Mixer Tap & Pressure Pump Plumber',
    skills: ['Kitchen Sink & Mixer Tap', 'Geyser Pipe Connection', 'Water Motor & Pump Repair', 'Pipe Leak Repair'],
    city: 'Karachi',
    area: 'Malir & Model Colony',
    coords: [67.1882, 24.8971],
    visitFee: 400,
    exp: 5,
    avail: false,
    verified: false,
    score: 77,
    tier: 'Verified Skilled',
    rating: 4.5,
    reviews: 11,
    jobs: 14,
    repeat: 3,
    onTime: 89,
    respMin: 18,
    sub: { skillQuality: 4.6, punctuality: 4.3, behavior: 4.6, fairPricing: 4.7 },
    bio: 'Affordable domestic plumbing, pressure booster pump fitting, and bathroom Muslim shower/mixer cartridge repairs across Malir & Airport area.',
    bioUr: 'ملیر اور ماڈل کالونی میں پلمبنگ، پریشر پمپ اور نلکوں کی مرمت۔'
  },

  // LAHORE (6 Service Providers)
  {
    fullName: 'Tariq Mahmood',
    phoneNumber: '03001110015',
    email: 'tariq.elec@qrs.pk',
    primaryTrade: 'electrical',
    profession: 'Senior 3-Phase & Solar Electrician Lahore',
    skills: ['House Wiring', 'Solar Panel Wiring', 'Breaker & DB Panel', 'UPS & Inverter Setup'],
    city: 'Lahore',
    area: 'Johar Town',
    coords: [74.2735, 31.4702],
    visitFee: 500,
    exp: 15,
    avail: true,
    verified: true,
    score: 96,
    tier: 'Top Rated Pro',
    rating: 4.9,
    reviews: 54,
    jobs: 70,
    repeat: 20,
    onTime: 98,
    respMin: 7,
    sub: { skillQuality: 5.0, punctuality: 4.9, behavior: 4.9, fairPricing: 4.8 },
    bio: '3-phase distribution board load balancing, 5kW-15kW hybrid solar inverter installation, and concealed copper house wiring across Johar Town & Wapda Town.',
    bioUr: 'جوہر ٹاؤن لاہور میں تھری فیز وائرنگ، ڈی بی بورڈ اور سولر سسٹم کے ماہر سروس پرووائیڈر۔'
  },
  {
    fullName: 'Bashir Ahmed Plumber',
    phoneNumber: '03001110016',
    email: 'bashir.plumber@qrs.pk',
    primaryTrade: 'plumbing',
    profession: 'Master Bathroom Renovation & Drain Plumber',
    skills: ['Bathroom Sanitary Fitting', 'Pipe Leak Repair', 'Drain & Sewerage Unblocking', 'Geyser Pipe Connection'],
    city: 'Lahore',
    area: 'Gulberg',
    coords: [74.3448, 31.5198],
    visitFee: 500,
    exp: 12,
    avail: true,
    verified: true,
    score: 91,
    tier: 'Top Rated Pro',
    rating: 4.8,
    reviews: 39,
    jobs: 48,
    repeat: 13,
    onTime: 95,
    respMin: 9,
    sub: { skillQuality: 4.9, punctuality: 4.7, behavior: 4.8, fairPricing: 4.8 },
    bio: 'Wall-hung commode concealed cistern repair, Grohe/Porta sanitary installation, electric drain unblocking machine, and geyser safety valve service.',
    bioUr: 'گلبرگ اور ماڈل ٹاؤن میں باتھ روم سینیٹری اور بند سیوریج لائن کھولنے کے ماہر۔'
  },
  {
    fullName: 'Irfan Malik',
    phoneNumber: '03001110017',
    email: 'irfan.ac@qrs.pk',
    primaryTrade: 'ac_hvac',
    profession: 'Inverter AC & Commercial Chiller Technician',
    skills: ['Split & Inverter AC Service', 'AC Gas Refilling (R410/R22)', 'PCB & Compressor Repair', 'AC Mounting & Dismounting'],
    city: 'Lahore',
    area: 'DHA Lahore',
    coords: [74.3849, 31.4734],
    visitFee: 600,
    exp: 10,
    avail: true,
    verified: true,
    score: 94,
    tier: 'Top Rated Pro',
    rating: 4.9,
    reviews: 45,
    jobs: 57,
    repeat: 16,
    onTime: 96,
    respMin: 8,
    sub: { skillQuality: 4.9, punctuality: 4.9, behavior: 4.9, fairPricing: 4.7 },
    bio: 'Gree, Haier & Daikin inverter error-code PCB repair, nitrogen leak testing, and foaming coil wash with full indoor cover protection in DHA Lahore.',
    bioUr: 'ڈی ایچ اے لاہور میں انورٹر اے سی کارڈ مرمت، لیک ٹیسٹنگ اور سروس۔'
  },
  {
    fullName: 'Shafiq Ahmed',
    phoneNumber: '03001110018',
    email: 'shafiq.carpenter@qrs.pk',
    primaryTrade: 'carpentry',
    profession: 'Solid Wood Door, Almirah & Kitchen Carpenter',
    skills: ['Door & Smart Lock Fitting', 'Wardrobe & Closet Repair', 'Kitchen Cabinets & Hinges', 'Window & Mesh Door Frame'],
    city: 'Lahore',
    area: 'Model Town & Faisal Town',
    coords: [74.3245, 31.4842],
    visitFee: 500,
    exp: 13,
    avail: true,
    verified: true,
    score: 87,
    tier: 'Trusted Pro',
    rating: 4.7,
    reviews: 27,
    jobs: 34,
    repeat: 8,
    onTime: 92,
    respMin: 12,
    sub: { skillQuality: 4.8, punctuality: 4.6, behavior: 4.8, fairPricing: 4.7 },
    bio: 'Mosquito wire-mesh doors, solid Deodar/Ash wood door locks, kitchen drawer channel replacement, and custom wall wardrobes.',
    bioUr: 'ماڈل ٹاؤن میں جالی والے دروازے، کچن دراز اور الماریوں کے ماہر کارپینٹر۔'
  },
  {
    fullName: ' Boota Raj Mistri',
    phoneNumber: '03001110019',
    email: 'boota.mason@qrs.pk',
    primaryTrade: 'masonry',
    profession: 'Tile, Marble & Roof Dampness Mistri',
    skills: ['Floor & Bathroom Tile Fixing', 'Roof Seepage & Waterproofing', 'Wall Plaster & Brick Repair', 'Marble & Granite Fitting'],
    city: 'Lahore',
    area: 'Allama Iqbal Town',
    coords: [74.2901, 31.5119],
    visitFee: 600,
    exp: 14,
    avail: true,
    verified: false,
    score: 82,
    tier: 'Trusted Pro',
    rating: 4.6,
    reviews: 21,
    jobs: 28,
    repeat: 6,
    onTime: 90,
    respMin: 15,
    sub: { skillQuality: 4.7, punctuality: 4.5, behavior: 4.7, fairPricing: 4.6 },
    bio: 'Large-format 2x4 tile leveling with spacers, Washroom floor slope correction, and kallar/seepage plaster treatment.',
    bioUr: 'علامہ اقبال ٹاؤن لاہور میں ٹائل، ماربل اور کلر زدہ دیواروں کی مرمت۔'
  },
  {
    fullName: 'Dilshad Hussain',
    phoneNumber: '03001110020',
    email: 'dilshad.paint@qrs.pk',
    primaryTrade: 'painting',
    profession: 'WeatherShield, Wall Texture & Furniture Polish',
    skills: ['Interior Emulsion Paint', 'Exterior WeatherShield', 'Furniture Wood Polish & Deco', 'Dampness & Seepage Putty'],
    city: 'Lahore',
    area: 'Cantt & Walton',
    coords: [74.3718, 31.5189],
    visitFee: 500,
    exp: 9,
    avail: true,
    verified: true,
    score: 88,
    tier: 'Trusted Pro',
    rating: 4.8,
    reviews: 25,
    jobs: 33,
    repeat: 9,
    onTime: 93,
    respMin: 11,
    sub: { skillQuality: 4.9, punctuality: 4.7, behavior: 4.8, fairPricing: 4.7 },
    bio: 'Clean interior matt/silk repainting, furniture lacquer & PU polish, and crack-free exterior WeatherShield coating.',
    bioUr: 'لاہور کینٹ میں گھر کی پینٹنگ اور فرنیچر پالش کے ماہر۔'
  },

  // ISLAMABAD & RAWALPINDI (5 Service Providers)
  {
    fullName: 'Gulzar Khan',
    phoneNumber: '03001110021',
    email: 'gulzar.elec@qrs.pk',
    primaryTrade: 'electrical',
    profession: 'Certified Residential & Backup Power Electrician',
    skills: ['House Wiring', 'UPS & Inverter Setup', 'Solar Panel Wiring', 'Breaker & DB Panel'],
    city: 'Islamabad',
    area: 'F-10 & F-11',
    coords: [73.0132, 33.6919],
    visitFee: 600,
    exp: 11,
    avail: true,
    verified: true,
    score: 94,
    tier: 'Top Rated Pro',
    rating: 4.9,
    reviews: 44,
    jobs: 56,
    repeat: 15,
    onTime: 97,
    respMin: 8,
    sub: { skillQuality: 4.9, punctuality: 4.9, behavior: 5.0, fairPricing: 4.7 },
    bio: 'Serving F-10, F-11, G-10 & E-11 Islamabad. Smart WiFi breaker installation, solar net-metering DB wiring, and underground cable fault tracing.',
    bioUr: 'اسلام آباد سیکٹر ایف ٹین اور الیون میں سولر اور ہاؤس وائرنگ کے ماہر۔'
  },
  {
    fullName: 'Qasim Shah',
    phoneNumber: '03001110022',
    email: 'qasim.plumber@qrs.pk',
    primaryTrade: 'plumbing',
    profession: 'Winter Geyser, Central Heating & Sanitary Plumber',
    skills: ['Geyser Pipe Connection', 'Bathroom Sanitary Fitting', 'Pipe Leak Repair', 'Water Motor & Pump Repair'],
    city: 'Islamabad',
    area: 'G-10 & G-11',
    coords: [73.0008, 33.6699],
    visitFee: 600,
    exp: 10,
    avail: true,
    verified: true,
    score: 91,
    tier: 'Top Rated Pro',
    rating: 4.8,
    reviews: 36,
    jobs: 47,
    repeat: 14,
    onTime: 96,
    respMin: 9,
    sub: { skillQuality: 4.9, punctuality: 4.8, behavior: 4.9, fairPricing: 4.7 },
    bio: 'Dual electric-gas geyser installation, hot-water PPRC insulation, pressure pump automation, and imported sanitary fitting across Islamabad.',
    bioUr: 'اسلام آباد میں گیزر فٹنگ، گرم پانی کی لائن اور باتھ روم سینیٹری کے ماہر۔'
  },
  {
    fullName: 'Zafar Iqbal',
    phoneNumber: '03001110023',
    email: 'zafar.app@qrs.pk',
    primaryTrade: 'appliances',
    profession: 'Front-Load Washer, Cooking Range & Geyser Tech',
    skills: ['Automatic Washing Machine', 'Gas & Electric Geyser Repair', 'Cooking Range & Hood Service', 'Microwave Oven & Air Fryer'],
    city: 'Islamabad',
    area: 'I-8 & I-9',
    coords: [73.0721, 33.6687],
    visitFee: 500,
    exp: 9,
    avail: true,
    verified: true,
    score: 87,
    tier: 'Trusted Pro',
    rating: 4.7,
    reviews: 24,
    jobs: 31,
    repeat: 8,
    onTime: 93,
    respMin: 11,
    sub: { skillQuality: 4.8, punctuality: 4.7, behavior: 4.8, fairPricing: 4.6 },
    bio: 'Samsung/LG drum bearing & error diagnosis, kitchen hood degreasing & motor repair, and gas cooking range thermostat calibration.',
    bioUr: 'آئی ایٹ اسلام آباد میں آٹومیٹک واشنگ مشین، کوکنگ رینج اور گیزر مکینک۔'
  },
  {
    fullName: 'Haji Rafaqat Welding & Aluminum',
    phoneNumber: '03001110024',
    email: 'rafaqat.weld@qrs.pk',
    primaryTrade: 'welding',
    profession: 'Double-Glazed Aluminum Window & Iron Gate Specialist',
    skills: ['Aluminum Sliding Windows', 'Tempered Glass Door Fitting', 'Main Gate & Hinge Welding', 'Safety Window Grills'],
    city: 'Rawalpindi',
    area: 'Satellite Town & Commercial Market',
    coords: [73.0698, 33.6348],
    visitFee: 500,
    exp: 15,
    avail: true,
    verified: true,
    score: 89,
    tier: 'Trusted Pro',
    rating: 4.8,
    reviews: 30,
    jobs: 39,
    repeat: 10,
    onTime: 94,
    respMin: 10,
    sub: { skillQuality: 4.8, punctuality: 4.7, behavior: 4.9, fairPricing: 4.8 },
    bio: 'Soundproof double-glazed UPVC/aluminum window repair, sliding wheel replacement, stair steel railings, and sliding iron gate rollers.',
    bioUr: 'راولپنڈی اور اسلام آباد میں ایلومینیم کھڑکی، شیشہ اور لوہے کے گیٹ کا کام۔'
  },
  {
    fullName: 'Imtiaz AC & Heating Tech',
    phoneNumber: '03001110025',
    email: 'imtiaz.ac@qrs.pk',
    primaryTrade: 'ac_hvac',
    profession: 'Heat-and-Cool Inverter AC & Freezer Specialist',
    skills: ['Split & Inverter AC Service', 'AC Gas Refilling (R410/R22)', 'PCB & Compressor Repair', 'Deep Freezer & Dispenser'],
    city: 'Rawalpindi',
    area: 'Bahria Town Rawalpindi',
    coords: [73.1172, 33.5228],
    visitFee: 600,
    exp: 8,
    avail: true,
    verified: true,
    score: 86,
    tier: 'Trusted Pro',
    rating: 4.7,
    reviews: 23,
    jobs: 30,
    repeat: 7,
    onTime: 92,
    respMin: 12,
    sub: { skillQuality: 4.8, punctuality: 4.6, behavior: 4.7, fairPricing: 4.7 },
    bio: 'Heat & cool inverter mode troubleshooting, outdoor unit relocation, and commercial deep freezer gas charging in Bahria Phases 1-8 & DHA.',
    bioUr: 'بحریہ ٹاؤن راولپنڈی میں ہیٹ اینڈ کول انورٹر اے سی اور فریزر کے ماہر۔'
  },

  // HYDERABAD & FAISALABAD (4 Service Providers)
  {
    fullName: 'Ghulam Mustafa Electrician',
    phoneNumber: '03001110026',
    email: 'mustafa.hyd@qrs.pk',
    primaryTrade: 'electrical',
    profession: 'Solar Inverter, UPS & House Wiring Specialist',
    skills: ['Solar Panel Wiring', 'UPS & Inverter Setup', 'House Wiring', 'Ceiling Fan & Lights'],
    city: 'Hyderabad',
    area: 'Latifabad',
    coords: [68.3615, 25.3672],
    visitFee: 400,
    exp: 10,
    avail: true,
    verified: true,
    score: 90,
    tier: 'Trusted Pro',
    rating: 4.8,
    reviews: 29,
    jobs: 38,
    repeat: 11,
    onTime: 95,
    respMin: 9,
    sub: { skillQuality: 4.9, punctuality: 4.8, behavior: 4.8, fairPricing: 4.9 },
    bio: 'Trusted electrician in Latifabad & Qasimabad for solar hybrid systems, tubular battery maintenance, and complete house rewiring.',
    bioUr: 'لطیف آباد اور قاسم آباد حیدرآباد میں سولر، یو پی ایس اور بجلی وائرنگ کے ماہر۔'
  },
  {
    fullName: 'Allah Dino',
    phoneNumber: '03001110027',
    email: 'allahdino.hyd@qrs.pk',
    primaryTrade: 'plumbing',
    profession: 'Water Pump, Boring Motor & Sanitary Fitter',
    skills: ['Water Motor & Pump Repair', 'Pipe Leak Repair', 'Overhead Tank Fitting', 'Bathroom Sanitary Fitting'],
    city: 'Hyderabad',
    area: 'Qasimabad',
    coords: [68.3329, 25.3978],
    visitFee: 400,
    exp: 12,
    avail: true,
    verified: false,
    score: 84,
    tier: 'Trusted Pro',
    rating: 4.7,
    reviews: 18,
    jobs: 25,
    repeat: 7,
    onTime: 91,
    respMin: 13,
    sub: { skillQuality: 4.8, punctuality: 4.5, behavior: 4.8, fairPricing: 4.8 },
    bio: 'Donkey pump & centrifugal motor seal/bearing repair, PPRC roof tank piping, and washroom tap fitting in Qasimabad.',
    bioUr: 'قاسم آباد حیدرآباد میں پانی کی موٹر اور پائپ فٹنگ کے تجربہ کار کاریگر۔'
  },
  {
    fullName: 'Mubashir Hassan',
    phoneNumber: '03001110028',
    email: 'mubashir.fsd@qrs.pk',
    primaryTrade: 'ac_hvac',
    profession: 'Split AC Service, Gas & Fridge Cooling Expert',
    skills: ['Split & Inverter AC Service', 'AC Gas Refilling (R410/R22)', 'Refrigerator Cooling Fix', 'AC Mounting & Dismounting'],
    city: 'Faisalabad',
    area: 'Peoples Colony & D Ground',
    coords: [73.1062, 31.4091],
    visitFee: 500,
    exp: 9,
    avail: true,
    verified: true,
    score: 89,
    tier: 'Trusted Pro',
    rating: 4.8,
    reviews: 26,
    jobs: 34,
    repeat: 9,
    onTime: 94,
    respMin: 10,
    sub: { skillQuality: 4.8, punctuality: 4.8, behavior: 4.8, fairPricing: 4.8 },
    bio: 'Fast doorstep AC power-wash service, copper coil leak welding, and refrigerator relay/compressor replacement in Peoples Colony & Madina Town.',
    bioUr: 'فیصل آباد پیپلز کالونی میں اے سی سروس، گیس اور فریج مرمت کے ماہر۔'
  },
  {
    fullName: 'shakeel Clean & Tank Crew',
    phoneNumber: '03001110029',
    email: 'shakeel.fsd@qrs.pk',
    primaryTrade: 'cleaning_labor',
    profession: 'Tank Cleaning, Fumigation & Shifting Helpers',
    skills: ['Underground & Roof Tank Cleaning', 'Termite & Dengue Fumigation', 'Sofa & Mattress Shampoo Wash', 'House Shifting Heavy Labor'],
    city: 'Faisalabad',
    area: 'Madina Town & Canal Road',
    coords: [73.1181, 31.4298],
    visitFee: 500,
    exp: 6,
    avail: true,
    verified: false,
    score: 80,
    tier: 'Verified Skilled',
    rating: 4.6,
    reviews: 15,
    jobs: 20,
    repeat: 5,
    onTime: 90,
    respMin: 14,
    sub: { skillQuality: 4.6, punctuality: 4.5, behavior: 4.7, fairPricing: 4.7 },
    bio: 'Complete residential tank sludge removal, odorless termite treatment, and reliable loader/shifting helpers across Canal Road.',
    bioUr: 'مدینہ ٹاؤن فیصل آباد میں پانی کی ٹینکی صفائی، دیمک اسپرے اور شفٹنگ مزدور۔'
  }
];

const CLIENT_SEED = [
  { fullName: 'Ali Raza', phoneNumber: '03001110002', email: 'ali.client@qrs.pk', city: 'Karachi', area: 'Gulshan-e-Iqbal', coords: [67.0931, 24.9212] },
  { fullName: 'Sana Tariq', phoneNumber: '03001110003', email: 'sana.client@qrs.pk', city: 'Karachi', area: 'DHA & Clifton', coords: [67.0581, 24.8051] },
  { fullName: 'Bilal Siddiqui', phoneNumber: '03001110031', email: 'bilal.client@qrs.pk', city: 'Lahore', area: 'Johar Town', coords: [74.2731, 31.4695] },
  { fullName: 'Fatima Noor', phoneNumber: '03001110032', email: 'fatima.client@qrs.pk', city: 'Lahore', area: 'Gulberg', coords: [74.3439, 31.5201] },
  { fullName: 'Hamza Qureshi', phoneNumber: '03001110033', email: 'hamza.client@qrs.pk', city: 'Islamabad', area: 'F-10 & F-11', coords: [73.0129, 33.6911] },
  { fullName: 'Zainab Memon', phoneNumber: '03001110034', email: 'zainab.client@qrs.pk', city: 'Hyderabad', area: 'Latifabad', coords: [68.3612, 25.3669] }
];

async function seedDatabase() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for Phase 1 seeding...');

  const passwordHash = await bcrypt.hash('Password123', 10);

  // Clean previous seeded records while keeping collection indexes healthy
  await Service.deleteMany({});
  await User.deleteMany({});

  // 1. Admin
  await User.create({
    fullName: 'QRS Platform Admin',
    phoneNumber: '03001110001',
    email: 'admin@qrs.pk',
    password: passwordHash,
    role: 'admin',
    city: 'Karachi',
    area: 'Gulshan-e-Iqbal',
    location: { type: 'Point', coordinates: [67.0924, 24.9207] },
    avatarUrl: '/brand/default-avatar.svg'
  });

  // 2. Clients
  const createdClients = [];
  for (const c of CLIENT_SEED) {
    const doc = await User.create({
      fullName: c.fullName,
      phoneNumber: c.phoneNumber,
      email: c.email,
      password: passwordHash,
      role: 'client',
      city: c.city,
      area: c.area,
      location: { type: 'Point', coordinates: c.coords },
      avatarUrl: '/brand/default-avatar.svg'
    });
    createdClients.push(doc);
  }

  // 3. 26 Geo-Located Skilled Laborers + 36+ Services
  const createdLaborers = [];
  let serviceCounter = 0;

  const tradePortraitMap = {
    electrical: '/assets/avatars/ustad-1.webp',
    plumbing: '/assets/avatars/ustad-2.webp',
    ac_hvac: '/assets/avatars/ustad-3.webp',
    carpentry: '/assets/avatars/ustad-4.webp',
    masonry: '/assets/avatars/ustad-5.webp',
    painting: '/assets/avatars/ustad-6.webp',
    welding: '/assets/avatars/ustad-7.webp',
    appliances: '/assets/avatars/ustad-8.webp',
    cleaning_labor: '/assets/avatars/ustad-6.webp'
  };

  for (let i = 0; i < LABORER_SEED.length; i++) {
    const item = LABORER_SEED[i];
    const tradeMeta = HARD_LABOR_TRADES.find((t) => t.id === item.primaryTrade) || HARD_LABOR_TRADES[0];
    const avatarUrl = tradePortraitMap[item.primaryTrade] || `/assets/avatars/ustad-${(i % 8) + 1}.webp`;

    const laborer = await User.create({
      fullName: item.fullName.trim(),
      phoneNumber: item.phoneNumber,
      email: item.email,
      password: passwordHash,
      role: 'laborer',
      avatarUrl,
      primaryTrade: item.primaryTrade,
      profession: item.profession,
      skills: item.skills,
      bio: item.bio,
      bioUr: item.bioUr,
      experienceYears: item.exp,
      startingVisitFeePkr: item.visitFee,
      isAvailableNow: item.avail,
      serviceRadiusKm: 15,
      city: item.city,
      area: item.area,
      location: { type: 'Point', coordinates: item.coords },
      portfolioPhotos: [
        { url: tradeMeta.image, caption: `${tradeMeta.nameEn} on-site project in ${item.area}` }
      ],
      workHistoryHighlights: [
        {
          clientName: 'Farhan A.',
          area: item.area,
          jobTitle: `${item.skills[0]} & Full Inspection`,
          rating: 5,
          comment: 'Arrived right on promised ETA, neat workmanship and very honest direct rate.',
          completedDate: 'Recent Verified Visit'
        },
        {
          clientName: 'Ayesha K.',
          area: item.city,
          jobTitle: item.skills[1] || item.skills[0],
          rating: item.rating >= 4.8 ? 5 : 4,
          comment: 'Polite behavior, brought own tools, solved the fault on first visit.',
          completedDate: 'Verified Client'
        }
      ],
      verification: {
        isPhoneVerified: true,
        isIdentityVerified: item.verified,
        status: item.verified ? 'verified' : 'unsubmitted',
        badgeLabel: item.verified ? 'CNIC & Trade Verified' : ''
      },
      credibility: {
        score: item.score,
        tier: item.tier,
        averageRating: item.rating,
        totalReviews: item.reviews,
        completedJobs: item.jobs,
        repeatClients: item.repeat,
        onTimeRate: item.onTime,
        responseRate: 98,
        avgResponseMinutes: item.respMin,
        subRatings: item.sub
      }
    });

    createdLaborers.push(laborer);

    // Primary 3-tier service for every laborer
    await Service.create({
      laborer: laborer._id,
      title: `${item.skills[0]} & ${tradeMeta.nameEn} by ${laborer.fullName}`,
      titleUr: `${item.area} میں ${tradeMeta.nameUr} کی معیاری سروس`,
      category: item.primaryTrade,
      subSkills: item.skills,
      description: `${item.bio}\n\n• 100% Free Appointment Booking on QuickRepair\n• Direct cash or bank transfer settlement with your Service Provider after your satisfaction\n• Tools & digital fault inspection included on visit.`,
      descriptionUr: item.bioUr,
      startingPricePkr: item.visitFee,
      packages: [
        {
          tierKey: 'visit_diagnosis',
          tierName: 'Visit & Fault Diagnosis',
          tierNameUr: 'معائنہ اور فالٹ چیکنگ',
          description: 'On-site arrival, complete fault check, minor adjustment, and transparent labor estimate.',
          estimatedPricePkr: item.visitFee,
          estimatedDuration: '30 - 60 mins',
          includedItems: ['Doorstep Visit', 'Fault Inspection', 'Direct On-Site Quote']
        },
        {
          tierKey: 'standard_repair',
          tierName: 'Standard Repair Job',
          tierNameUr: 'معمول کی مکمل مرمت',
          description: `Complete ${item.skills[0]} or ${item.skills[1] || 'repair'} job with full testing.`,
          estimatedPricePkr: item.visitFee * 3,
          estimatedDuration: '1.5 - 3 hours',
          includedItems: [item.skills[0], 'Safety & Load Testing', '7-Day Workmanship Check']
        },
        {
          tierKey: 'complete_overhaul',
          tierName: 'Major Fitting / Full Day Work',
          tierNameUr: 'مکمل فٹنگ اور بڑا کام',
          description: `Comprehensive ${tradeMeta.nameEn.toLowerCase()} installation or multi-point overhaul.`,
          estimatedPricePkr: item.visitFee * 7,
          estimatedDuration: '4 - 7 hours',
          includedItems: ['Multi-Point Work', 'Complete Setup & Cleanup', '15-Day Checkup Guarantee']
        }
      ],
      addons: [
        { title: 'Urgent 45-Minute Priority Arrival', estimatedPricePkr: 300 },
        { title: 'Market Spare-Parts Fetching Assistance', estimatedPricePkr: 250 }
      ],
      galleryUrls: [tradeMeta.image],
      faqs: [
        {
          question: 'Do I pay anything online on QuickRepair?',
          answer: 'No! QuickRepair charges Rs. 0 platform fee. You settle directly with the Service Provider after inspection or work completion.'
        },
        {
          question: 'What if spare parts or materials are needed?',
          answer: 'You can provide your own parts or ask the Service Provider to purchase genuine parts with a shop receipt.'
        }
      ],
      emergencySameDay: item.avail,
      city: item.city,
      area: item.area,
      coveredAreas: [item.area, item.city],
      location: { type: 'Point', coordinates: item.coords },
      averageRating: item.rating,
      reviewsCount: item.reviews,
      bookingsCount: item.jobs
    });
    serviceCounter++;

    // Add a second specialized service for the top 10 laborers (reaching 36 total services)
    if (i < 10 && item.skills.length >= 3) {
      await Service.create({
        laborer: laborer._id,
        title: `Specialized ${item.skills[2]} & Emergency Fix (${item.area})`,
        titleUr: `${item.area} میں فوری ${tradeMeta.nameUr}`,
        category: item.primaryTrade,
        subSkills: item.skills.slice(1, 5),
        description: `Dedicated specialist package for ${item.skills[2]} and ${item.skills[1]} across ${item.area}, ${item.city}. Zero platform commission — direct settlement after work.`,
        descriptionUr: item.bioUr,
        startingPricePkr: item.visitFee + 200,
        packages: [
          {
            tierKey: 'visit_diagnosis',
            tierName: 'Quick Site Assessment',
            tierNameUr: 'فوری معائنہ',
            description: `Focused checkup for ${item.skills[2]}.`,
            estimatedPricePkr: item.visitFee + 200,
            estimatedDuration: '45 mins',
            includedItems: ['Site Assessment', 'Exact Material List']
          },
          {
            tierKey: 'standard_repair',
            tierName: `Complete ${item.skills[2]}`,
            tierNameUr: 'مکمل مرمت',
            description: `Full execution of ${item.skills[2]} with professional equipment.`,
            estimatedPricePkr: (item.visitFee + 200) * 3,
            estimatedDuration: '2 - 4 hours',
            includedItems: [item.skills[2], 'Full Testing', 'Clean Handover']
          }
        ],
        addons: [{ title: 'Same-Evening Completion', estimatedPricePkr: 350 }],
        galleryUrls: [tradeMeta.image],
        emergencySameDay: true,
        city: item.city,
        area: item.area,
        coveredAreas: [item.area, item.city],
        location: { type: 'Point', coordinates: item.coords },
        averageRating: item.rating,
        reviewsCount: Math.max(5, Math.floor(item.reviews / 2)),
        bookingsCount: Math.max(8, Math.floor(item.jobs / 2))
      });
      serviceCounter++;
    }
  }

  // Pre-save 3 favorite providers on Ali Raza's client account so /saved looks great right away
  if (createdClients[0] && createdLaborers.length >= 3) {
    createdClients[0].savedLaborers = [createdLaborers[0]._id, createdLaborers[1]._id, createdLaborers[2]._id];
    await createdClients[0].save();
  }

  // Seed realistic sample bookings across statuses
  await Booking.deleteMany({});
  if (createdClients[0] && createdLaborers.length >= 3) {
    const today = new Date().toISOString().split('T')[0];
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = tomorrowDate.toISOString().split('T')[0];
    const ahmedSrv = await Service.findOne({ laborer: createdLaborers[0]._id });
    const jabbarSrv = await Service.findOne({ laborer: createdLaborers[1]._id });
    const wazeerSrv = await Service.findOne({ laborer: createdLaborers[2]._id });

    await Booking.insertMany([
      {
        bookingCode: 'QR-1041',
        client: createdClients[0]._id,
        provider: createdLaborers[0]._id,
        service: ahmedSrv?._id || null,
        serviceTitle: ahmedSrv?.title || 'House Wiring & Breaker Panel Service',
        tradeCategory: 'electrical',
        packageName: 'Standard Repair Job',
        estimatedRatePkr: 1500,
        urgency: 'scheduled',
        scheduledDate: today,
        timeSlot: 'Afternoon (12 PM – 4 PM)',
        city: 'Karachi',
        area: 'Gulshan-e-Iqbal',
        addressLine: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal',
        landmark: 'Near Practical Center',
        clientLocation: { type: 'Point', coordinates: [67.0931, 24.9212] },
        problemNote: 'Main distribution board breaker keeps tripping when kitchen appliances run.',
        status: 'en_route',
        etaMinutes: 20,
        expectedArrivalAt: new Date(Date.now() + 20 * 60 * 1000),
        timeline: [
          { status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' },
          { status: 'accepted', label: 'Confirmed by service provider', actorRole: 'provider' },
          { status: 'en_route', label: 'Service provider on the way (ETA ~20 mins)', actorRole: 'provider' }
        ]
      },
      {
        bookingCode: 'QR-1042',
        client: (createdClients[1] || createdClients[0])._id,
        provider: createdLaborers[0]._id,
        service: ahmedSrv?._id || null,
        serviceTitle: ahmedSrv?.title || 'UPS & Solar Inverter Checkup',
        tradeCategory: 'electrical',
        packageName: 'Visit & Fault Diagnosis',
        estimatedRatePkr: 500,
        urgency: 'scheduled',
        scheduledDate: tomorrow,
        timeSlot: 'Morning (9 AM – 12 PM)',
        city: 'Karachi',
        area: 'DHA & Clifton',
        addressLine: '44-C, Lane 6, Bukhari Commercial, DHA Phase 6',
        landmark: 'Opposite Meezan Bank',
        clientLocation: { type: 'Point', coordinates: [67.0581, 24.8051] },
        problemNote: 'Hybrid solar inverter battery backup changeover delay checkup needed.',
        status: 'requested',
        timeline: [{ status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' }]
      },
      {
        bookingCode: 'QR-1039',
        client: createdClients[0]._id,
        provider: createdLaborers[1]._id,
        service: jabbarSrv?._id || null,
        serviceTitle: jabbarSrv?.title || 'Pipe Leak & Water Motor Service',
        tradeCategory: 'plumbing',
        packageName: 'Visit & Fault Diagnosis',
        estimatedRatePkr: 500,
        urgency: 'scheduled',
        scheduledDate: tomorrow,
        timeSlot: 'Evening (4 PM – 8 PM)',
        city: 'Karachi',
        area: 'Gulshan-e-Iqbal',
        addressLine: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal',
        landmark: 'Near Practical Center',
        clientLocation: { type: 'Point', coordinates: [67.0931, 24.9212] },
        problemNote: 'Overhead tank automatic float switch & kitchen mixer tap dripping.',
        status: 'accepted',
        timeline: [
          { status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' },
          { status: 'accepted', label: 'Confirmed by service provider', actorRole: 'provider' }
        ]
      },
      {
        bookingCode: 'QR-1035',
        client: createdClients[0]._id,
        provider: createdLaborers[2]._id,
        service: wazeerSrv?._id || null,
        serviceTitle: wazeerSrv?.title || 'Split Inverter AC Service',
        tradeCategory: 'ac_hvac',
        packageName: 'Standard Repair Job',
        estimatedRatePkr: 1800,
        urgency: 'scheduled',
        scheduledDate: today,
        timeSlot: 'Morning (9 AM – 12 PM)',
        city: 'Karachi',
        area: 'Gulshan-e-Iqbal',
        addressLine: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal',
        landmark: 'Near Practical Center',
        clientLocation: { type: 'Point', coordinates: [67.0931, 24.9212] },
        problemNote: '1.5-ton DC Inverter split AC indoor unit chemical wash & pressure check.',
        status: 'completed',
        timeline: [
          { status: 'requested', label: 'Booking requested by homeowner', actorRole: 'client' },
          { status: 'accepted', label: 'Confirmed by service provider', actorRole: 'provider' },
          { status: 'work_done', label: 'Work marked finished', actorRole: 'provider' },
          { status: 'completed', label: 'Job confirmed completed by homeowner', actorRole: 'client' }
        ]
      }
    ]);
  }

  await User.syncIndexes();
  await Service.syncIndexes();
  await Booking.syncIndexes();

  // Seed Phase 3 Protected Conversations, Location Pin, Call Log, Live ETA & Notifications
  await Message.deleteMany({});
  await Conversation.deleteMany({});
  await Notification.deleteMany({});

  if (createdClients[0] && createdLaborers.length >= 2) {
    const b1041 = await Booking.findOne({ bookingCode: 'QR-1041' });
    const b1039 = await Booking.findOne({ bookingCode: 'QR-1039' });
    const eta20 = new Date(Date.now() + 20 * 60 * 1000);

    const conv1 = await Conversation.create({
      participants: [createdClients[0]._id, createdLaborers[0]._id],
      linkedBooking: b1041 ? b1041._id : null,
      lastMessageText: 'Service provider arriving in ~20 mins',
      lastMessageType: 'eta_update',
      lastMessageAt: new Date(),
      unreadCounts: {
        [String(createdClients[0]._id)]: 1,
        [String(createdLaborers[0]._id)]: 0
      },
      activeEta: {
        minutes: 20,
        expectedArrivalAt: eta20,
        statusText: 'Service provider arriving in ~20 mins',
        updatedAt: new Date(),
        updatedBy: createdLaborers[0]._id
      }
    });

    await Message.insertMany([
      {
        conversation: conv1._id,
        sender: createdClients[0]._id,
        messageType: 'text',
        text: 'Assalam-o-Alaikum Ahmed sahib, our main distribution board breaker keeps tripping when kitchen appliances run.',
        readBy: [createdClients[0]._id, createdLaborers[0]._id]
      },
      {
        conversation: conv1._id,
        sender: createdClients[0]._id,
        messageType: 'location',
        text: 'Exact house entrance pin shared',
        locationPin: {
          lat: 24.9212,
          lng: 67.0931,
          addressLabel: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal, Karachi',
          landmark: 'Near Practical Center'
        },
        readBy: [createdClients[0]._id, createdLaborers[0]._id]
      },
      {
        conversation: conv1._id,
        sender: createdLaborers[0]._id,
        messageType: 'call_log',
        text: 'Platform Voice Call · 1m 42s',
        callLog: {
          status: 'completed',
          durationSec: 102,
          initiatedBy: createdLaborers[0]._id
        },
        readBy: [createdClients[0]._id, createdLaborers[0]._id]
      },
      {
        conversation: conv1._id,
        sender: createdLaborers[0]._id,
        messageType: 'eta_update',
        text: 'Service provider arriving in ~20 mins',
        etaUpdate: {
          minutes: 20,
          expectedArrivalAt: eta20,
          statusLabel: 'Service provider arriving in ~20 mins'
        },
        readBy: [createdLaborers[0]._id]
      }
    ]);

    const conv2 = await Conversation.create({
      participants: [createdClients[0]._id, createdLaborers[1]._id],
      linkedBooking: b1039 ? b1039._id : null,
      lastMessageText: 'Confirmed! I will bring PPRC fittings and automatic float switch tomorrow evening.',
      lastMessageType: 'text',
      lastMessageAt: new Date(Date.now() - 30 * 60 * 1000),
      unreadCounts: {
        [String(createdClients[0]._id)]: 0,
        [String(createdLaborers[1]._id)]: 0
      }
    });

    await Message.create({
      conversation: conv2._id,
      sender: createdLaborers[1]._id,
      messageType: 'text',
      text: 'Confirmed! I will bring PPRC fittings and automatic float switch tomorrow evening.',
      readBy: [createdClients[0]._id, createdLaborers[1]._id]
    });

    await Notification.insertMany([
      {
        recipient: createdClients[0]._id,
        actor: createdLaborers[0]._id,
        type: 'eta_updated',
        title: `Live ETA update from ${createdLaborers[0].fullName}`,
        body: 'Service provider arriving in ~20 mins · Booking #QR-1041',
        linkUrl: `/messages/${conv1._id}`,
        isRead: false
      },
      {
        recipient: createdLaborers[0]._id,
        actor: createdClients[0]._id,
        type: 'new_message',
        title: `${createdClients[0].fullName} shared a location pin`,
        body: 'House B-42, Block 13-D/2, Gulshan-e-Iqbal, Karachi',
        linkUrl: `/messages/${conv1._id}`,
        isRead: false
      }
    ]);
  }

  console.log(
    `Seeding Complete: 1 Admin, ${createdClients.length} Homeowners, ${createdLaborers.length} Service Providers, ${serviceCounter} Services, 4 Bookings, Conversations & Notifications.`
  );
  await mongoose.disconnect();
}

if (require.main === module) {
  seedDatabase().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = seedDatabase;
