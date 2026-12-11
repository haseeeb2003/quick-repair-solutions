// Single source of truth for Hard-Labor Skilled Trades (ZERO digital skills)
// and Pakistani Cities & Neighborhoods GeoJSON Directory [longitude, latitude]

const HARD_LABOR_TRADES = [
  {
    id: 'electrical',
    nameEn: 'Electrical Work',
    nameUr: 'الیکٹریشن (بجلی کا کام)',
    romanUr: 'Bijli / Electrician',
    shortDescEn: 'House wiring, breaker panels, UPS/solar setup, fans & fault repair',
    shortDescUr: 'گھر کی وائرنگ، بریکر پینل، یو پی ایس، سولر اور پنکھوں کی مرمت',
    image: '/assets/trades/electrical.webp',
    defaultVisitFeePkr: 500,
    commonSkills: [
      'House Wiring',
      'Breaker & DB Panel',
      'UPS & Inverter Setup',
      'Solar Panel Wiring',
      'Ceiling Fan & Lights',
      'Short Circuit Fault Repair',
      'Earthing & Voltage Stabilizer'
    ]
  },
  {
    id: 'plumbing',
    nameEn: 'Plumbing & Sanitary',
    nameUr: 'پلمبر اور سینیٹری',
    romanUr: 'Plumber / Pani & Pipe',
    shortDescEn: 'Pipe leaks, water motor/pump, tank fitting, sanitary & blocked drains',
    shortDescUr: 'پائپ لیکیج، پانی کی موٹر، ٹینکی فٹنگ، باتھ روم سینیٹری اور نالی صفائی',
    image: '/assets/trades/plumbing.webp',
    defaultVisitFeePkr: 500,
    commonSkills: [
      'Pipe Leak Repair',
      'Water Motor & Pump Repair',
      'Bathroom Sanitary Fitting',
      'Kitchen Sink & Mixer Tap',
      'Overhead Tank Fitting',
      'Drain & Sewerage Unblocking',
      'Geyser Pipe Connection'
    ]
  },
  {
    id: 'ac_hvac',
    nameEn: 'AC, Fridge & HVAC Repair',
    nameUr: 'اے سی اور فریج مکینک',
    romanUr: 'AC & Fridge Specialist',
    shortDescEn: 'Inverter AC service, gas refill, installation, refrigerator & freezer repair',
    shortDescUr: 'انورٹر اے سی سروس، گیس ری فلنگ، انسٹالیشن، فریج اور ڈیپ فریزر مرمت',
    image: '/assets/trades/ac_hvac.webp',
    defaultVisitFeePkr: 600,
    commonSkills: [
      'Split & Inverter AC Service',
      'AC Gas Refilling (R410/R22)',
      'AC Mounting & Dismounting',
      'PCB & Compressor Repair',
      'Refrigerator Cooling Fix',
      'Deep Freezer & Dispenser'
    ]
  },
  {
    id: 'carpentry',
    nameEn: 'Carpentry & Woodwork',
    nameUr: 'کارپینٹر (لکڑی کا کام)',
    romanUr: 'Carpenter / Lakri Ka Kaam',
    shortDescEn: 'Door & lock repair, kitchen cabinets, wardrobes, bed & furniture fixing',
    shortDescUr: 'دروازے اور تالے، کچن کیبنٹ، الماری اور فرنیچر کی مرمت',
    image: '/assets/trades/carpentry.webp',
    defaultVisitFeePkr: 500,
    commonSkills: [
      'Door & Smart Lock Fitting',
      'Kitchen Cabinets & Hinges',
      'Wardrobe & Closet Repair',
      'Bed & Sofa Frame Repair',
      'Wooden Flooring & Molding',
      'Window & Mesh Door Frame'
    ]
  },
  {
    id: 'masonry',
    nameEn: 'Masonry, Tile & Civil Repair',
    nameUr: 'راج مستری اور ٹائل ورک',
    romanUr: 'Raj Mistri & Tile Fitting',
    shortDescEn: 'Floor/bathroom tiling, wall plaster, roof waterproofing & concrete repair',
    shortDescUr: 'فرش اور باتھ روم ٹائل، پلستر، چھت کی لیکیج اور تعمیراتی مرمت',
    image: '/assets/trades/masonry.webp',
    defaultVisitFeePkr: 700,
    commonSkills: [
      'Floor & Bathroom Tile Fixing',
      'Marble & Granite Fitting',
      'Wall Plaster & Brick Repair',
      'Roof Seepage & Waterproofing',
      'Kitchen Counter Slab',
      'Boundary Wall & Ramp Repair'
    ]
  },
  {
    id: 'painting',
    nameEn: 'Painting, Polish & Ceiling',
    nameUr: 'پینٹر، پالش اور فالس سیلنگ',
    romanUr: 'Painter & False Ceiling',
    shortDescEn: 'Interior/exterior paint, wall putty, seepage treatment, wood polish & POP ceiling',
    shortDescUr: 'گھر کا رنگ و روغن، وال پٹی، سیم ٹریٹمنٹ، فرنیچر پالش اور سیلنگ',
    image: '/assets/trades/painting.webp',
    defaultVisitFeePkr: 500,
    commonSkills: [
      'Interior Emulsion Paint',
      'Exterior WeatherShield',
      'Dampness & Seepage Putty',
      'Furniture Wood Polish & Deco',
      'Gypsum & POP False Ceiling',
      'Door & Iron Gate Enamel Paint'
    ]
  },
  {
    id: 'welding',
    nameEn: 'Welding, Iron & Aluminum',
    nameUr: 'ویلڈنگ، لوہا اور ایلومینیم',
    romanUr: 'Welder / Gate & Window',
    shortDescEn: 'Iron gate/grill welding, roof sheds, stair railings, aluminum windows & glass',
    shortDescUr: 'لوہے کے گیٹ، گرل ویلڈنگ، شیڈ، ریلنگ، ایلومینیم کھڑکی اور شیشہ',
    image: '/assets/trades/welding.webp',
    defaultVisitFeePkr: 600,
    commonSkills: [
      'Main Gate & Hinge Welding',
      'Safety Window Grills',
      'Fiber & Iron Carport Shed',
      'Aluminum Sliding Windows',
      'Tempered Glass Door Fitting',
      'Solar Stand Fabrication'
    ]
  },
  {
    id: 'appliances',
    nameEn: 'Home Appliances Technician',
    nameUr: 'گھریلو مشینری مکینک',
    romanUr: 'Washing Machine & Geyser Tech',
    shortDescEn: 'Washing machine, geyser, microwave, stove/cooking range & LED TV mounting',
    shortDescUr: 'واشنگ مشین، گیزر، مائیکروویو، چولہا اور ایل ای ڈی ٹی وی فٹنگ',
    image: '/assets/trades/appliances.webp',
    defaultVisitFeePkr: 500,
    commonSkills: [
      'Automatic Washing Machine',
      'Gas & Electric Geyser Repair',
      'Microwave Oven & Air Fryer',
      'Cooking Range & Hood Service',
      'LED TV Wall Mounting',
      'Water Purifier (RO Plant)'
    ]
  },
  {
    id: 'cleaning_labor',
    nameEn: 'Deep Cleaning, Tank & Heavy Labor',
    nameUr: 'صفائی، ٹینکی اور مزدوری',
    romanUr: 'Tank Safai & Mazdoori',
    shortDescEn: 'Water tank cleaning, sofa/carpet wash, pest fumigation & shifting helpers',
    shortDescUr: 'پانی کی ٹینکی صفائی، صوفہ واش، اسپرے اور سامان شفٹنگ مزدور',
    image: '/assets/trades/cleaning.webp',
    defaultVisitFeePkr: 500,
    commonSkills: [
      'Underground & Roof Tank Cleaning',
      'Full Home Deep Cleaning',
      'Sofa & Mattress Shampoo Wash',
      'Termite & Dengue Fumigation',
      'House Shifting Heavy Labor',
      'Lawn & Garden Clearing'
    ]
  }
];

const PAKISTAN_LOCATIONS = [
  {
    city: 'Karachi',
    center: [67.0822, 24.9056],
    areas: [
      { name: 'Gulshan-e-Iqbal', coords: [67.0924, 24.9207] },
      { name: 'Johar (Gulistan-e-Johar)', coords: [67.1329, 24.9180] },
      { name: 'DHA & Clifton', coords: [67.0584, 24.8055] },
      { name: 'North Nazimabad', coords: [67.0422, 24.9372] },
      { name: 'PECHS & Bahadurabad', coords: [67.0652, 24.8768] },
      { name: 'Saddar & Garden', coords: [67.0282, 24.8607] },
      { name: 'Korangi & Landhi', coords: [67.1476, 24.8347] },
      { name: 'Malir & Model Colony', coords: [67.1895, 24.8965] },
      { name: 'Federal B Area', coords: [67.0641, 24.9325] }
    ]
  },
  {
    city: 'Lahore',
    center: [74.3436, 31.5204],
    areas: [
      { name: 'Johar Town', coords: [74.2728, 31.4697] },
      { name: 'Gulberg', coords: [74.3441, 31.5204] },
      { name: 'DHA Lahore', coords: [74.3853, 31.4729] },
      { name: 'Model Town & Faisal Town', coords: [74.3239, 31.4839] },
      { name: 'Allama Iqbal Town', coords: [74.2896, 31.5124] },
      { name: 'Bahria Town Lahore', coords: [74.1844, 31.3676] },
      { name: 'Cantt & Walton', coords: [74.3712, 31.5194] }
    ]
  },
  {
    city: 'Islamabad',
    center: [73.0479, 33.6844],
    areas: [
      { name: 'F-10 & F-11', coords: [73.0126, 33.6914] },
      { name: 'G-10 & G-11', coords: [72.9997, 33.6694] },
      { name: 'I-8 & I-9', coords: [73.0714, 33.6682] },
      { name: 'Blue Area & F-6/F-7', coords: [73.0651, 33.7195] },
      { name: 'DHA & Bahria Enclave Isb', coords: [73.2225, 33.6841] }
    ]
  },
  {
    city: 'Rawalpindi',
    center: [73.0515, 33.5973],
    areas: [
      { name: 'Satellite Town & Commercial Market', coords: [73.0692, 33.6352] },
      { name: 'Saddar & Peshawar Road', coords: [73.0515, 33.5973] },
      { name: 'Bahria Town Rawalpindi', coords: [73.1167, 33.5223] },
      { name: 'Chaklala Scheme 3', coords: [73.0938, 33.5889] }
    ]
  },
  {
    city: 'Hyderabad',
    center: [68.3610, 25.3792],
    areas: [
      { name: 'Latifabad', coords: [68.3610, 25.3667] },
      { name: 'Qasimabad', coords: [68.3324, 25.3982] },
      { name: 'Saddar & Hirabad', coords: [68.3737, 25.3924] }
    ]
  },
  {
    city: 'Faisalabad',
    center: [73.0791, 31.4187],
    areas: [
      { name: 'Peoples Colony & D Ground', coords: [73.1058, 31.4087] },
      { name: 'Madina Town & Canal Road', coords: [73.1185, 31.4302] },
      { name: 'Ghulam Muhammad Abad', coords: [73.0432, 31.4391] }
    ]
  }
];

function haversineKm(lat1, lng1, lat2, lng2) {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number' ||
    Number.isNaN(lat1) ||
    Number.isNaN(lng1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lng2)
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

module.exports = {
  HARD_LABOR_TRADES,
  PAKISTAN_LOCATIONS,
  haversineKm
};
