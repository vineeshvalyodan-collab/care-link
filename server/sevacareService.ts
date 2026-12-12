import { FunctionDeclaration, Type } from '@google/genai';
import type {
  ChatBloodCampCard,
  ChatBloodStockCard,
  ChatBookingConfirmationCard,
  ChatDoctorSlot,
  ChatDonorAlertCard,
  ChatEmergencyCard,
  ChatHospitalCard,
} from '../src/types/chat.ts';

// ---------------------------------------------------------------------------
// 60-Second In-Memory Cache for Non-User-Specific Lookups (Quota & Load Saver)
// ---------------------------------------------------------------------------
const CACHE_TTL_MS = 60_000;
const queryCache = new Map<string, { expiresAt: number; data: unknown }>();

export function getCachedValue<T>(key: string): T | null {
  const entry = queryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    queryCache.delete(key);
    return null;
  }
  return entry.data as T;
}

export function setCachedValue<T>(key: string, data: T): void {
  if (queryCache.size > 200) {
    const oldestKey = queryCache.keys().next().value;
    if (oldestKey) queryCache.delete(oldestKey);
  }
  queryCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

export function clearQueryCache(): void {
  queryCache.clear();
}

// ---------------------------------------------------------------------------
// Mock Indian Healthcare Dataset
// [DB SWAP POINT]: Replace these arrays with PostgreSQL / Firestore / MongoDB queries
// ---------------------------------------------------------------------------
interface MockDoctorRecord {
  doctorId: string;
  doctorName: string;
  specialty: string;
  slots: ChatDoctorSlot[];
}

interface MockHospitalRecord {
  hospitalId: string;
  hospitalName: string;
  area: string;
  city: string;
  distanceKm: number;
  isFreeOrGovt: boolean;
  insuranceBadge: string;
  insuranceAccepted: string[];
  estimatedFeeInr: number;
  doctors: MockDoctorRecord[];
}

interface MockBloodBankRecord {
  bankId: string;
  bankName: string;
  city: string;
  area: string;
  address: string;
  phone: string;
  isGovtOrFree: boolean;
  stock: Record<string, Record<string, number>>; // bloodGroup -> component -> units
}

interface MockBloodCampRecord {
  campId: string;
  name: string;
  city: string;
  address: string;
  date: string;
  timings: string;
}

const MOCK_HOSPITALS: MockHospitalRecord[] = [
  {
    hospitalId: 'hosp-govt-1',
    hospitalName: 'Victoria Government Hospital (BMCRI)',
    area: 'KR Market',
    city: 'Bengaluru',
    distanceKm: 2.3,
    isFreeOrGovt: true,
    insuranceBadge: 'Govt Free · PM-JAY',
    insuranceAccepted: [
      'Ayushman Bharat PM-JAY',
      'PM-JAY',
      'Free',
      'Govt',
      'State Scheme',
      'ESIC',
      'Uninsured',
    ],
    estimatedFeeInr: 0,
    doctors: [
      {
        doctorId: 'doc-v1',
        doctorName: 'Dr. Ramesh Gowda',
        specialty: 'General Medicine',
        slots: [
          { slotId: 'v1-1000', time: '10:00 AM', available: true },
          { slotId: 'v1-1045', time: '10:45 AM', available: true },
          { slotId: 'v1-1430', time: '02:30 PM', available: true },
          { slotId: 'v1-1630', time: '04:30 PM', available: true },
        ],
      },
      {
        doctorId: 'doc-v2',
        doctorName: 'Dr. Kavitha Nair',
        specialty: 'Pediatrics',
        slots: [
          { slotId: 'v2-1030', time: '10:30 AM', available: true },
          { slotId: 'v2-1115', time: '11:15 AM', available: true },
          { slotId: 'v2-1500', time: '03:00 PM', available: true },
        ],
      },
      {
        doctorId: 'doc-v3',
        doctorName: 'Dr. Arvind Kulkarni',
        specialty: 'Orthopedics',
        slots: [
          { slotId: 'v3-1100', time: '11:00 AM', available: true },
          { slotId: 'v3-1215', time: '12:15 PM', available: true },
          { slotId: 'v3-1600', time: '04:00 PM', available: true },
        ],
      },
    ],
  },
  {
    hospitalId: 'hosp-govt-2',
    hospitalName: 'Sri Jayadeva Institute of Cardiology (Govt)',
    area: 'Jayanagar',
    city: 'Bengaluru',
    distanceKm: 3.1,
    isFreeOrGovt: true,
    insuranceBadge: 'Govt Free · Ayushman PM-JAY',
    insuranceAccepted: [
      'Ayushman Bharat PM-JAY',
      'PM-JAY',
      'Free',
      'Govt',
      'State Scheme',
      'CGHS',
      'ESIC',
      'Uninsured',
    ],
    estimatedFeeInr: 0,
    doctors: [
      {
        doctorId: 'doc-j1',
        doctorName: 'Dr. Manjunath Rao',
        specialty: 'Cardiology',
        slots: [
          { slotId: 'j1-1015', time: '10:15 AM', available: true },
          { slotId: 'j1-1130', time: '11:30 AM', available: true },
          { slotId: 'j1-1415', time: '02:15 PM', available: true },
        ],
      },
    ],
  },
  {
    hospitalId: 'hosp-govt-3',
    hospitalName: 'Bowring & Lady Curzon Govt Hospital',
    area: 'Shivajinagar',
    city: 'Bengaluru',
    distanceKm: 2.8,
    isFreeOrGovt: true,
    insuranceBadge: 'Govt Free · ESIC · PM-JAY',
    insuranceAccepted: [
      'Ayushman Bharat PM-JAY',
      'PM-JAY',
      'Free',
      'Govt',
      'ESIC',
      'State Scheme',
      'Uninsured',
    ],
    estimatedFeeInr: 0,
    doctors: [
      {
        doctorId: 'doc-b1',
        doctorName: 'Dr. Sunita Deshmukh',
        specialty: 'Maternity',
        slots: [
          { slotId: 'b1-1000', time: '10:00 AM', available: true },
          { slotId: 'b1-1115', time: '11:15 AM', available: true },
          { slotId: 'b1-1530', time: '03:30 PM', available: true },
        ],
      },
      {
        doctorId: 'doc-b2',
        doctorName: 'Dr. Prakash Shetty',
        specialty: 'General Medicine',
        slots: [
          { slotId: 'b2-1030', time: '10:30 AM', available: true },
          { slotId: 'b2-1200', time: '12:00 PM', available: true },
        ],
      },
    ],
  },
  {
    hospitalId: 'hosp-1',
    hospitalName: 'Kaveri Multi-Specialty Hospital',
    area: 'Indiranagar',
    city: 'Bengaluru',
    distanceKm: 1.8,
    isFreeOrGovt: false,
    insuranceBadge: 'PM-JAY · Star Health · ESIC',
    insuranceAccepted: [
      'Ayushman Bharat PM-JAY',
      'PM-JAY',
      'ESIC',
      'Star Health',
      'HDFC Ergo',
      'ICICI Lombard',
    ],
    estimatedFeeInr: 450,
    doctors: [
      {
        doctorId: 'doc-k1',
        doctorName: 'Dr. Ananya Sharma',
        specialty: 'Cardiology',
        slots: [
          { slotId: 'k1-1100', time: '11:00 AM', available: true },
          { slotId: 'k1-1430', time: '02:30 PM', available: true },
          { slotId: 'k1-1645', time: '04:45 PM', available: true },
        ],
      },
      {
        doctorId: 'doc-k2',
        doctorName: 'Dr. Vikram Menon',
        specialty: 'General Medicine',
        slots: [
          { slotId: 'k2-1030', time: '10:30 AM', available: true },
          { slotId: 'k2-1115', time: '11:15 AM', available: true },
          { slotId: 'k2-1200', time: '12:00 PM', available: true },
        ],
      },
      {
        doctorId: 'doc-k3',
        doctorName: 'Dr. Meera Krishnan',
        specialty: 'Pediatrics',
        slots: [
          { slotId: 'k3-1045', time: '10:45 AM', available: true },
          { slotId: 'k3-1230', time: '12:30 PM', available: true },
          { slotId: 'k3-1600', time: '04:00 PM', available: true },
        ],
      },
    ],
  },
  {
    hospitalId: 'hosp-2',
    hospitalName: 'Sagar Heritage Medical Centre',
    area: 'Jayanagar',
    city: 'Bengaluru',
    distanceKm: 3.4,
    isFreeOrGovt: false,
    insuranceBadge: 'CGHS · Star Health · HDFC Ergo',
    insuranceAccepted: ['CGHS', 'Star Health', 'HDFC Ergo', 'Bajaj Allianz'],
    estimatedFeeInr: 600,
    doctors: [
      {
        doctorId: 'doc-s1',
        doctorName: 'Dr. Naveen Hegde',
        specialty: 'Orthopedics',
        slots: [
          { slotId: 's1-1015', time: '10:15 AM', available: true },
          { slotId: 's1-1145', time: '11:45 AM', available: true },
          { slotId: 's1-1500', time: '03:00 PM', available: true },
        ],
      },
      {
        doctorId: 'doc-s2',
        doctorName: 'Dr. Priya Bhat',
        specialty: 'Cardiology',
        slots: [
          { slotId: 's2-1215', time: '12:15 PM', available: true },
          { slotId: 's2-1630', time: '04:30 PM', available: true },
        ],
      },
    ],
  },
  {
    hospitalId: 'hosp-trust-1',
    hospitalName: 'Seva Sadan Charitable Trust Hospital',
    area: 'Koramangala',
    city: 'Bengaluru',
    distanceKm: 2.5,
    isFreeOrGovt: true,
    insuranceBadge: 'Charitable Trust · PM-JAY · Free OPD',
    insuranceAccepted: [
      'Ayushman Bharat PM-JAY',
      'PM-JAY',
      'Free',
      'Charitable Trust',
      'State Scheme',
      'Uninsured',
    ],
    estimatedFeeInr: 50,
    doctors: [
      {
        doctorId: 'doc-t1',
        doctorName: 'Dr. Ashok Verma',
        specialty: 'General Medicine',
        slots: [
          { slotId: 't1-1015', time: '10:15 AM', available: true },
          { slotId: 't1-1130', time: '11:30 AM', available: true },
          { slotId: 't1-1500', time: '03:00 PM', available: true },
        ],
      },
      {
        doctorId: 'doc-t2',
        doctorName: 'Dr. Deepa Joshi',
        specialty: 'Maternity',
        slots: [
          { slotId: 't2-1045', time: '10:45 AM', available: true },
          { slotId: 't2-1215', time: '12:15 PM', available: true },
        ],
      },
    ],
  },
  {
    hospitalId: 'hosp-delhi-1',
    hospitalName: 'Safdarjung Government Hospital',
    area: 'Ansari Nagar',
    city: 'Delhi',
    distanceKm: 3.0,
    isFreeOrGovt: true,
    insuranceBadge: 'Govt Free · CGHS · PM-JAY',
    insuranceAccepted: [
      'Ayushman Bharat PM-JAY',
      'PM-JAY',
      'CGHS',
      'ESIC',
      'Free',
      'Govt',
      'Uninsured',
    ],
    estimatedFeeInr: 0,
    doctors: [
      {
        doctorId: 'doc-d1',
        doctorName: 'Dr. Rajesh Khanna',
        specialty: 'General Medicine',
        slots: [
          { slotId: 'd1-1000', time: '10:00 AM', available: true },
          { slotId: 'd1-1130', time: '11:30 AM', available: true },
        ],
      },
      {
        doctorId: 'doc-d2',
        doctorName: 'Dr. Neha Gupta',
        specialty: 'Cardiology',
        slots: [
          { slotId: 'd2-1030', time: '10:30 AM', available: true },
          { slotId: 'd2-1400', time: '02:00 PM', available: true },
        ],
      },
    ],
  },
  {
    hospitalId: 'hosp-mumbai-1',
    hospitalName: 'KEM Government Municipal Hospital',
    area: 'Parel',
    city: 'Mumbai',
    distanceKm: 2.6,
    isFreeOrGovt: true,
    insuranceBadge: 'Govt Free · PM-JAY · MJPJAY',
    insuranceAccepted: [
      'Ayushman Bharat PM-JAY',
      'PM-JAY',
      'State Scheme',
      'Free',
      'Govt',
      'Uninsured',
    ],
    estimatedFeeInr: 0,
    doctors: [
      {
        doctorId: 'doc-m1',
        doctorName: 'Dr. Sanjay Patil',
        specialty: 'General Medicine',
        slots: [
          { slotId: 'm1-1015', time: '10:15 AM', available: true },
          { slotId: 'm1-1200', time: '12:00 PM', available: true },
        ],
      },
      {
        doctorId: 'doc-m2',
        doctorName: 'Dr. Sneha Kulkarni',
        specialty: 'Orthopedics',
        slots: [
          { slotId: 'm2-1100', time: '11:00 AM', available: true },
          { slotId: 'm2-1530', time: '03:30 PM', available: true },
        ],
      },
    ],
  },
];

const MOCK_BLOOD_BANKS: MockBloodBankRecord[] = [
  {
    bankId: 'bb-1',
    bankName: 'Indian Red Cross Society Blood Centre',
    city: 'Bengaluru',
    area: 'Race Course Road',
    address: '26, Red Cross Bhavan, Race Course Road, Bengaluru',
    phone: '+91 80 2226 8435',
    isGovtOrFree: true,
    stock: {
      'O+': { 'Whole Blood': 14, Platelets: 6, Plasma: 8 },
      'O-': { 'Whole Blood': 2, Platelets: 0, Plasma: 2 },
      'A+': { 'Whole Blood': 11, Platelets: 5, Plasma: 7 },
      'A-': { 'Whole Blood': 3, Platelets: 1, Plasma: 2 },
      'B+': { 'Whole Blood': 16, Platelets: 8, Plasma: 9 },
      'B-': { 'Whole Blood': 2, Platelets: 1, Plasma: 1 },
      'AB+': { 'Whole Blood': 6, Platelets: 3, Plasma: 5 },
      'AB-': { 'Whole Blood': 0, Platelets: 0, Plasma: 1 },
    },
  },
  {
    bankId: 'bb-2',
    bankName: 'Victoria Government Hospital Blood Bank',
    city: 'Bengaluru',
    area: 'KR Market',
    address: 'Fort Road, KR Market, Bengaluru',
    phone: '+91 80 2670 1150',
    isGovtOrFree: true,
    stock: {
      'O+': { 'Whole Blood': 9, Platelets: 4, Plasma: 6 },
      'O-': { 'Whole Blood': 1, Platelets: 0, Plasma: 1 },
      'A+': { 'Whole Blood': 8, Platelets: 3, Plasma: 4 },
      'A-': { 'Whole Blood': 1, Platelets: 0, Plasma: 1 },
      'B+': { 'Whole Blood': 12, Platelets: 4, Plasma: 6 },
      'B-': { 'Whole Blood': 1, Platelets: 0, Plasma: 1 },
      'AB+': { 'Whole Blood': 4, Platelets: 2, Plasma: 3 },
      'AB-': { 'Whole Blood': 0, Platelets: 0, Plasma: 0 },
    },
  },
  {
    bankId: 'bb-3',
    bankName: 'Rotary TTK Blood Bank',
    city: 'Bengaluru',
    area: 'Indiranagar',
    address: 'New Thippasandra Main Road, Indiranagar, Bengaluru',
    phone: '+91 80 2528 7903',
    isGovtOrFree: false,
    stock: {
      'O+': { 'Whole Blood': 10, Platelets: 7, Plasma: 9 },
      'O-': { 'Whole Blood': 3, Platelets: 1, Plasma: 2 },
      'A+': { 'Whole Blood': 7, Platelets: 4, Plasma: 5 },
      'A-': { 'Whole Blood': 2, Platelets: 1, Plasma: 1 },
      'B+': { 'Whole Blood': 9, Platelets: 5, Plasma: 6 },
      'B-': { 'Whole Blood': 2, Platelets: 1, Plasma: 2 },
      'AB+': { 'Whole Blood': 5, Platelets: 3, Plasma: 4 },
      'AB-': { 'Whole Blood': 1, Platelets: 0, Plasma: 1 },
    },
  },
  {
    bankId: 'bb-4',
    bankName: 'Safdarjung Govt Blood Centre',
    city: 'Delhi',
    area: 'Ansari Nagar',
    address: 'Ring Road, Ansari Nagar West, New Delhi',
    phone: '+91 11 2670 7444',
    isGovtOrFree: true,
    stock: {
      'O+': { 'Whole Blood': 15, Platelets: 6, Plasma: 8 },
      'O-': { 'Whole Blood': 2, Platelets: 0, Plasma: 1 },
      'A+': { 'Whole Blood': 9, Platelets: 4, Plasma: 5 },
      'B+': { 'Whole Blood': 14, Platelets: 6, Plasma: 7 },
      'AB-': { 'Whole Blood': 0, Platelets: 0, Plasma: 1 },
    },
  },
];

const MOCK_BLOOD_CAMPS: MockBloodCampRecord[] = [
  {
    campId: 'camp-1',
    name: 'Red Cross Community Blood Donation Drive',
    city: 'Bengaluru',
    address: 'Red Cross Bhavan, Race Course Road, Bengaluru',
    date: 'Tomorrow (Saturday)',
    timings: '09:00 AM – 04:00 PM',
  },
  {
    campId: 'camp-2',
    name: 'Indiranagar Civic Health Blood Camp',
    city: 'Bengaluru',
    address: '100 Feet Road Community Hall, Indiranagar',
    date: 'This Sunday',
    timings: '09:30 AM – 03:30 PM',
  },
  {
    campId: 'camp-3',
    name: 'AIIMS Voluntary Donor Centre',
    city: 'Delhi',
    address: 'Ansari Nagar East, New Delhi',
    date: 'Open Daily',
    timings: '08:30 AM – 06:00 PM',
  },
];

const MOCK_AMBULANCE_DRIVERS = [
  { unitCode: 'AMB-101', vehicleType: 'ICU Mobile Care', etaMinutes: 6, driverName: 'Suresh Kumar', driverContact: '+91 98450 11208' },
  { unitCode: 'AMB-104', vehicleType: 'ALS Advanced Support', etaMinutes: 7, driverName: 'Ravi Shankar', driverContact: '+91 98451 44108' },
  { unitCode: 'AMB-108', vehicleType: 'BLS Emergency Unit', etaMinutes: 5, driverName: 'Mahesh Naik', driverContact: '+91 98802 77112' },
];

// ---------------------------------------------------------------------------
// 7 SevaCare Tool Service Functions
// ---------------------------------------------------------------------------

export function dispatch_ambulance(args: {
  location?: string;
  emergency_type?: string;
  contact_number?: string;
}): ChatEmergencyCard {
  // [DB SWAP POINT]: Insert emergency dispatch record into DB & notify fleet dispatch API
  const locationText = (args.location || '').trim();
  const emergencyType = (args.emergency_type || 'Medical Emergency').trim();
  const driver =
    MOCK_AMBULANCE_DRIVERS[Math.floor(Math.random() * MOCK_AMBULANCE_DRIVERS.length)];

  const hasLocation = locationText.length >= 3 && locationText.toLowerCase() !== 'pending';
  const dispatchId = `EMG-${1000 + Math.floor(Math.random() * 8900)}`;

  return {
    dispatchId,
    status: hasLocation ? 'dispatched' : 'awaiting_location',
    unitCode: driver.unitCode,
    vehicleType: driver.vehicleType,
    etaMinutes: driver.etaMinutes,
    driverName: driver.driverName,
    driverContact: driver.driverContact,
    location: hasLocation ? locationText : 'Awaiting pickup landmark',
    emergencyType,
    helplines: [
      { label: 'Ambulance Helpline', number: '108' },
      { label: 'National Emergency', number: '112' },
    ],
  };
}

function parseSlotHour24(timeLabel: string): number | null {
  const match = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hour !== 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  return hour;
}

function matchesSlotWindow(
  slot: ChatDoctorSlot,
  window: 'any' | 'morning' | 'afternoon' | 'evening'
): boolean {
  if (!slot.available) return false;
  if (window === 'any') return true;
  const hour = parseSlotHour24(slot.time);
  if (hour === null) return true;
  if (window === 'morning') return hour < 12;
  if (window === 'afternoon') return hour >= 12 && hour < 16;
  return hour >= 16;
}

export function search_hospitals(args: {
  location?: string;
  specialty?: string;
  insurance_provider?: string;
  max_budget?: number;
  free_or_govt_only?: boolean;
  slot_time_window?: 'any' | 'morning' | 'afternoon' | 'evening';
}): { hospitals: ChatHospitalCard[]; totalMatched: number } {
  const cacheKey = `search_hospitals:${JSON.stringify(args).toLowerCase()}`;
  const cached = getCachedValue<{ hospitals: ChatHospitalCard[]; totalMatched: number }>(cacheKey);
  if (cached) return cached;

  // [DB SWAP POINT]: Query hospitals + doctors + available slots from PostgreSQL / Firestore
  const loc = (args.location || '').trim().toLowerCase();
  const spec = (args.specialty || '').trim().toLowerCase();
  const ins = (args.insurance_provider || '').trim().toLowerCase();
  const slotWindow = args.slot_time_window || 'any';
  const freeOnly =
    Boolean(args.free_or_govt_only) ||
    (typeof args.max_budget === 'number' && args.max_budget === 0);
  const maxBudget = typeof args.max_budget === 'number' ? args.max_budget : undefined;

  let filtered = MOCK_HOSPITALS.filter((h) => {
    if (freeOnly && !h.isFreeOrGovt && h.estimatedFeeInr > 100) return false;
    if (typeof maxBudget === 'number' && maxBudget > 0 && h.estimatedFeeInr > maxBudget) {
      return false;
    }
    if (ins && ins !== 'any') {
      if (ins === 'none' || ins === 'uninsured' || ins === 'uninsured / free') {
        if (!h.isFreeOrGovt && h.estimatedFeeInr > 100) return false;
      } else {
        const matchesIns = h.insuranceAccepted.some(
          (i) => i.toLowerCase().includes(ins) || ins.includes(i.toLowerCase())
        );
        if (!matchesIns) return false;
      }
    }
    return true;
  });

  // Prioritize matching location first (city or area), fallback gracefully if city not in sample set
  if (loc) {
    const locMatches = filtered.filter(
      (h) =>
        h.city.toLowerCase().includes(loc) ||
        h.area.toLowerCase().includes(loc) ||
        loc.includes(h.city.toLowerCase()) ||
        loc.includes(h.area.toLowerCase())
    );
    if (locMatches.length > 0) {
      filtered = locMatches;
    }
  }

  // Prioritize matching specialty
  if (spec) {
    const specMatches = filtered.filter((h) =>
      h.doctors.some(
        (d) =>
          d.specialty.toLowerCase().includes(spec) || spec.includes(d.specialty.toLowerCase())
      )
    );
    if (specMatches.length > 0) {
      filtered = specMatches;
    }
  }

  // Filter by doctor slot time window (morning / afternoon / evening / any available)
  if (slotWindow !== 'any') {
    filtered = filtered.filter((h) =>
      h.doctors.some((d) => {
        const specOk =
          !spec ||
          d.specialty.toLowerCase().includes(spec) ||
          spec.includes(d.specialty.toLowerCase());
        return specOk && d.slots.some((s) => matchesSlotWindow(s, slotWindow));
      })
    );
  }

  // Sort: Free/Govt first if requested, otherwise by distance
  filtered.sort((a, b) => {
    if (freeOnly && a.isFreeOrGovt !== b.isFreeOrGovt) {
      return a.isFreeOrGovt ? -1 : 1;
    }
    return a.distanceKm - b.distanceKm;
  });

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });

  const cards: ChatHospitalCard[] = filtered.slice(0, 4).map((h) => {
    const matchingDoctors = h.doctors.filter((d) => {
      const specOk =
        !spec ||
        d.specialty.toLowerCase().includes(spec) ||
        spec.includes(d.specialty.toLowerCase());
      const slotOk =
        slotWindow === 'any' || d.slots.some((s) => matchesSlotWindow(s, slotWindow));
      return specOk && slotOk;
    });

    const chosenDoctor = matchingDoctors[0] ?? h.doctors[0];
    const filteredSlots =
      slotWindow === 'any'
        ? chosenDoctor.slots.map((s) => ({ ...s }))
        : chosenDoctor.slots
            .filter((s) => matchesSlotWindow(s, slotWindow))
            .map((s) => ({ ...s }));

    return {
      hospitalId: h.hospitalId,
      hospitalName: h.hospitalName,
      area: h.area,
      city: h.city,
      distanceKm: h.distanceKm,
      isFreeOrGovt: h.isFreeOrGovt,
      insuranceBadge: h.insuranceBadge,
      insuranceAccepted: h.insuranceAccepted,
      estimatedFeeInr: h.estimatedFeeInr,
      feeLabel: h.estimatedFeeInr === 0 ? '₹0 / Free' : `₹${h.estimatedFeeInr}`,
      doctorId: chosenDoctor.doctorId,
      doctorName: chosenDoctor.doctorName,
      specialty: chosenDoctor.specialty,
      date: todayLabel,
      slots: filteredSlots,
    };
  });

  const result = { hospitals: cards, totalMatched: filtered.length };
  setCachedValue(cacheKey, result);
  return result;
}

export function get_doctor_slots(args: {
  hospital_id?: string;
  specialty?: string;
  doctor_name?: string;
  date?: string;
}): { hospitalCard: ChatHospitalCard | null; slots: ChatDoctorSlot[] } {
  const cacheKey = `get_doctor_slots:${JSON.stringify(args).toLowerCase()}`;
  const cached = getCachedValue<{ hospitalCard: ChatHospitalCard | null; slots: ChatDoctorSlot[] }>(
    cacheKey
  );
  if (cached) return cached;

  // [DB SWAP POINT]: Query live doctor schedule table for hospital_id / date
  const hosp =
    MOCK_HOSPITALS.find((h) => h.hospitalId === args.hospital_id) ??
    (args.doctor_name
      ? MOCK_HOSPITALS.find((h) =>
          h.doctors.some((d) =>
            d.doctorName.toLowerCase().includes(args.doctor_name!.toLowerCase())
          )
        )
      : undefined) ??
    MOCK_HOSPITALS[0];

  if (!hosp) return { hospitalCard: null, slots: [] };

  const spec = (args.specialty || '').trim().toLowerCase();
  const docName = (args.doctor_name || '').trim().toLowerCase();

  const doctor =
    (docName
      ? hosp.doctors.find((d) => d.doctorName.toLowerCase().includes(docName))
      : undefined) ??
    (spec
      ? hosp.doctors.find(
          (d) =>
            d.specialty.toLowerCase().includes(spec) || spec.includes(d.specialty.toLowerCase())
        )
      : undefined) ??
    hosp.doctors[0];

  const dateLabel =
    args.date?.trim() ||
    new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  const card: ChatHospitalCard = {
    hospitalId: hosp.hospitalId,
    hospitalName: hosp.hospitalName,
    area: hosp.area,
    city: hosp.city,
    distanceKm: hosp.distanceKm,
    isFreeOrGovt: hosp.isFreeOrGovt,
    insuranceBadge: hosp.insuranceBadge,
    insuranceAccepted: hosp.insuranceAccepted,
    estimatedFeeInr: hosp.estimatedFeeInr,
    feeLabel: hosp.estimatedFeeInr === 0 ? '₹0 / Free' : `₹${hosp.estimatedFeeInr}`,
    doctorId: doctor.doctorId,
    doctorName: doctor.doctorName,
    specialty: doctor.specialty,
    date: dateLabel,
    slots: doctor.slots.map((s) => ({ ...s })),
  };

  const result = { hospitalCard: card, slots: card.slots };
  setCachedValue(cacheKey, result);
  return result;
}

export function book_appointment(args: {
  hospital_id: string;
  doctor_id?: string;
  slot_id: string;
  patient_name: string;
  phone: string;
}): { success: boolean; confirmation?: ChatBookingConfirmationCard; error?: string } {
  // [DB SWAP POINT]: Run transactional slot reservation + insert appointment in DB
  const hosp = MOCK_HOSPITALS.find((h) => h.hospitalId === args.hospital_id);
  if (!hosp) {
    return { success: false, error: 'Selected hospital was not found.' };
  }

  let matchedDoctor: MockDoctorRecord | undefined;
  let matchedSlot: ChatDoctorSlot | undefined;

  for (const doc of hosp.doctors) {
    if (args.doctor_id && doc.doctorId !== args.doctor_id) continue;
    const found = doc.slots.find(
      (s) =>
        s.slotId === args.slot_id ||
        s.time.toLowerCase() === args.slot_id.trim().toLowerCase()
    );
    if (found) {
      matchedDoctor = doc;
      matchedSlot = found;
      break;
    }
  }

  if (!matchedDoctor || !matchedSlot) {
    // Fallback: search all doctors in hospital by slotId or time
    for (const doc of hosp.doctors) {
      const found = doc.slots.find(
        (s) =>
          s.slotId === args.slot_id ||
          s.time.toLowerCase() === args.slot_id.trim().toLowerCase()
      );
      if (found) {
        matchedDoctor = doc;
        matchedSlot = found;
        break;
      }
    }
  }

  if (!matchedDoctor || !matchedSlot) {
    return { success: false, error: 'That time slot is no longer available.' };
  }

  if (!matchedSlot.available) {
    return { success: false, error: 'That time slot has already been booked.' };
  }

  matchedSlot.available = false;
  clearQueryCache();

  const tokenId = `SC-${2000 + Math.floor(Math.random() * 7900)}`;

  return {
    success: true,
    confirmation: {
      tokenId,
      hospitalId: hosp.hospitalId,
      hospitalName: hosp.hospitalName,
      doctorName: matchedDoctor.doctorName,
      specialty: matchedDoctor.specialty,
      slotTime: matchedSlot.time,
      patientName: args.patient_name.trim(),
      phone: args.phone.trim(),
      feeLabel: hosp.estimatedFeeInr === 0 ? '₹0 / Free' : `₹${hosp.estimatedFeeInr}`,
    },
  };
}

function normalizeBloodGroup(raw?: string): string {
  if (!raw) return 'O+';
  const cleaned = raw
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace('POSITIVE', '+')
    .replace('POS', '+')
    .replace('NEGATIVE', '-')
    .replace('NEG', '-');
  const valid = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  return valid.includes(cleaned) ? cleaned : 'O+';
}

function normalizeComponent(raw?: string): string {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('platelet')) return 'Platelets';
  if (lower.includes('plasma')) return 'Plasma';
  return 'Whole Blood';
}

export function search_blood_stock(args: {
  blood_group?: string;
  component?: string;
  location?: string;
  units?: number;
}): {
  bloodGroup: string;
  component: string;
  totalAvailable: number;
  banks: ChatBloodStockCard[];
} {
  const bloodGroup = normalizeBloodGroup(args.blood_group);
  const component = normalizeComponent(args.component);
  const units = Math.max(1, Number(args.units) || 1);
  const loc = (args.location || '').trim().toLowerCase();

  const cacheKey = `search_blood_stock:${bloodGroup}:${component}:${loc}:${units}`;
  const cached = getCachedValue<{
    bloodGroup: string;
    component: string;
    totalAvailable: number;
    banks: ChatBloodStockCard[];
  }>(cacheKey);
  if (cached) return cached;

  // [DB SWAP POINT]: Query live e-RaktKosh / hospital blood inventory table
  let banks = MOCK_BLOOD_BANKS;
  if (loc) {
    const locMatches = banks.filter(
      (b) =>
        b.city.toLowerCase().includes(loc) ||
        b.area.toLowerCase().includes(loc) ||
        loc.includes(b.city.toLowerCase())
    );
    if (locMatches.length > 0) banks = locMatches;
  }

  const cards: ChatBloodStockCard[] = banks
    .map((b) => {
      const availableUnits = b.stock[bloodGroup]?.[component] ?? 0;
      return {
        bankId: b.bankId,
        bankName: b.bankName,
        city: b.city,
        address: b.address,
        phone: b.phone,
        bloodGroup,
        component,
        availableUnits,
        requestedUnits: units,
        isGovtOrFree: b.isGovtOrFree,
      };
    })
    .sort((a, b) => b.availableUnits - a.availableUnits);

  const totalAvailable = cards.reduce((sum, c) => sum + c.availableUnits, 0);
  const result = { bloodGroup, component, totalAvailable, banks: cards.slice(0, 3) };
  setCachedValue(cacheKey, result);
  return result;
}

export function reserve_blood_unit(args: {
  bank_id: string;
  blood_group: string;
  component: string;
  units?: number;
}): { success: boolean; reservationCode?: string; bank?: ChatBloodStockCard; error?: string } {
  // [DB SWAP POINT]: Decrement available units in blood inventory table with a hold TTL
  const bank = MOCK_BLOOD_BANKS.find((b) => b.bankId === args.bank_id);
  const group = normalizeBloodGroup(args.blood_group);
  const comp = normalizeComponent(args.component);
  const units = Math.max(1, Number(args.units) || 1);

  if (!bank) return { success: false, error: 'Blood bank not found.' };
  const current = bank.stock[group]?.[comp] ?? 0;
  if (current < units) {
    return { success: false, error: 'Not enough units currently in stock at this centre.' };
  }

  bank.stock[group][comp] = current - units;
  clearQueryCache();

  const reservationCode = `BLD-${3000 + Math.floor(Math.random() * 6900)}`;
  return {
    success: true,
    reservationCode,
    bank: {
      bankId: bank.bankId,
      bankName: bank.bankName,
      city: bank.city,
      address: bank.address,
      phone: bank.phone,
      bloodGroup: group,
      component: comp,
      availableUnits: bank.stock[group][comp],
      requestedUnits: units,
      isGovtOrFree: bank.isGovtOrFree,
      reserved: true,
      reservationCode,
    },
  };
}

export function alert_voluntary_donors(args: {
  blood_group?: string;
  location?: string;
  hospital_name?: string;
}): ChatDonorAlertCard {
  // [DB SWAP POINT]: Trigger SMS / WhatsApp / Push alert to verified voluntary donors nearby
  const bloodGroup = normalizeBloodGroup(args.blood_group);
  const location = (args.location || 'Bengaluru').trim();
  const hospitalName = (args.hospital_name || 'Nearest Hospital Blood Bank').trim();
  const alertId = `DNR-${5000 + Math.floor(Math.random() * 4900)}`;

  return {
    alertId,
    bloodGroup,
    location,
    hospitalName,
    notifiedCount: 18,
    message: `Urgent ${bloodGroup} donor alert sent to 18 verified voluntary donors near ${location} for ${hospitalName}.`,
  };
}

export function register_or_find_blood_camp(args: {
  blood_group?: string;
  location?: string;
  last_donation_date?: string;
}): ChatBloodCampCard {
  // [DB SWAP POINT]: Query blood_camps table & save donor camp registration
  const loc = (args.location || '').trim().toLowerCase();
  const rawDate = (args.last_donation_date || '').trim();

  let daysSince: number | null = null;
  let eligible = true;
  let daysRemaining = 0;

  if (
    rawDate &&
    !['never', 'none', 'first time', 'first', 'no', 'नहीं', 'पहली बार'].includes(
      rawDate.toLowerCase()
    )
  ) {
    const parsed = Date.parse(rawDate);
    if (!Number.isNaN(parsed)) {
      const diffMs = Date.now() - parsed;
      daysSince = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      if (daysSince < 90) {
        eligible = false;
        daysRemaining = 90 - daysSince;
      }
    }
  }

  let camps = MOCK_BLOOD_CAMPS;
  if (loc) {
    const matching = camps.filter(
      (c) => c.city.toLowerCase().includes(loc) || loc.includes(c.city.toLowerCase())
    );
    if (matching.length > 0) camps = matching;
  }

  const guidance = eligible
    ? 'You meet the 90-day donation gap requirement. Please bring a valid photo ID and eat well before donating.'
    : `For your safety, please wait ${daysRemaining} more day(s) to complete the mandatory 90-day gap between blood donations.`;

  return {
    eligible,
    daysSinceLastDonation: daysSince,
    daysRemaining,
    guidance,
    camps,
    registrationId: eligible ? `CMP-${2000 + Math.floor(Math.random() * 7900)}` : undefined,
  };
}

// ---------------------------------------------------------------------------
// Gemini Function Calling Tool Declarations (7 Tools)
// ---------------------------------------------------------------------------
export const SEVACARE_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'dispatch_ambulance',
    description:
      'Dispatch an emergency ambulance immediately and return ETA, driver details, and 108/112 helplines.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: {
          type: Type.STRING,
          description: 'Pickup address, street, or nearest landmark.',
        },
        emergency_type: {
          type: Type.STRING,
          description: 'Condition such as chest pain, accident, bleeding, maternity, breathing.',
        },
        contact_number: {
          type: Type.STRING,
          description: 'Caller mobile number if provided.',
        },
      },
      required: ['location', 'emergency_type'],
    },
  },
  {
    name: 'search_hospitals',
    description:
      'Search Indian hospitals by location, specialty, insurance/scheme (PM-JAY, ESIC, CGHS, private), and budget or free/government filter.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: { type: Type.STRING, description: 'City or neighborhood area.' },
        specialty: {
          type: Type.STRING,
          description: 'Medical department such as General Medicine, Cardiology, Orthopedics, Pediatrics, Maternity.',
        },
        insurance_provider: {
          type: Type.STRING,
          description: 'Ayushman Bharat PM-JAY, ESIC, CGHS, State Scheme, private insurer, or none.',
        },
        max_budget: {
          type: Type.NUMBER,
          description: 'Maximum consultation fee in INR. Use 0 for free/low-income requests.',
        },
        free_or_govt_only: {
          type: Type.BOOLEAN,
          description: 'Set true when patient requests free, govt, poor, or charitable care.',
        },
      },
    },
  },
  {
    name: 'get_doctor_slots',
    description: 'Fetch live doctor appointment slots for a hospital, specialty, or doctor.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        hospital_id: { type: Type.STRING, description: 'Hospital ID returned by search_hospitals.' },
        specialty: { type: Type.STRING, description: 'Medical department or specialty.' },
        doctor_name: { type: Type.STRING, description: 'Optional doctor name.' },
        date: { type: Type.STRING, description: 'Optional date string.' },
      },
    },
  },
  {
    name: 'book_appointment',
    description: 'Confirm and book a specific doctor time slot for a patient.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        hospital_id: { type: Type.STRING, description: 'Hospital ID.' },
        doctor_id: { type: Type.STRING, description: 'Doctor ID.' },
        slot_id: { type: Type.STRING, description: 'Slot ID or time string (e.g., 10:30 AM).' },
        patient_name: { type: Type.STRING, description: 'Patient full name.' },
        phone: { type: Type.STRING, description: 'Patient 10-digit mobile number.' },
      },
      required: ['hospital_id', 'slot_id', 'patient_name', 'phone'],
    },
  },
  {
    name: 'search_blood_stock',
    description: 'Search blood bank stock by blood group, component, city/location, and units needed.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        blood_group: { type: Type.STRING, description: 'Blood group (A+, A-, B+, B-, AB+, AB-, O+, O-).' },
        component: { type: Type.STRING, description: 'Whole Blood, Platelets, or Plasma.' },
        location: { type: Type.STRING, description: 'City or area.' },
        units: { type: Type.NUMBER, description: 'Number of units needed.' },
      },
      required: ['blood_group'],
    },
  },
  {
    name: 'alert_voluntary_donors',
    description: 'Alert nearby verified voluntary blood donors when blood bank stock is zero.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        blood_group: { type: Type.STRING, description: 'Needed blood group.' },
        location: { type: Type.STRING, description: 'City or neighborhood.' },
        hospital_name: { type: Type.STRING, description: 'Hospital where patient is admitted.' },
      },
      required: ['blood_group', 'location'],
    },
  },
  {
    name: 'register_or_find_blood_camp',
    description:
      'Check a blood donor 90-day eligibility gap and find nearby blood donation camps or banks.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        blood_group: { type: Type.STRING, description: 'Donor blood group.' },
        location: { type: Type.STRING, description: 'Donor city or area.' },
        last_donation_date: {
          type: Type.STRING,
          description: 'Last donation date (YYYY-MM-DD) or "never" for first-time donors.',
        },
      },
    },
  },
];
