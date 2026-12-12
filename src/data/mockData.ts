import { AmbulanceUnit, BloodRequest, Hospital } from '../types/healthcare';

export const INITIAL_HOSPITALS: Hospital[] = [
  {
    id: 'hosp-1',
    name: 'Kaveri Multi-Specialty Hospital',
    area: 'Indiranagar',
    city: 'Bengaluru',
    address: '100 Feet Road, HAL 2nd Stage, Indiranagar',
    distanceKm: 1.8,
    phone: '+91 80 4120 7700',
    departments: [
      {
        departmentId: 'general_medicine',
        slotsAvailable: 5,
        timeSlots: ['10:30 AM', '11:15 AM', '12:00 PM', '03:30 PM', '05:00 PM'],
      },
      {
        departmentId: 'cardiology',
        slotsAvailable: 3,
        timeSlots: ['11:00 AM', '02:30 PM', '04:45 PM'],
      },
      {
        departmentId: 'pediatrics',
        slotsAvailable: 4,
        timeSlots: ['10:45 AM', '12:30 PM', '04:00 PM', '06:00 PM'],
      },
    ],
  },
  {
    id: 'hosp-2',
    name: 'Sagar Heritage Medical Centre',
    area: 'Jayanagar',
    city: 'Bengaluru',
    address: '4th Block, 11th Main Road, Jayanagar',
    distanceKm: 3.4,
    phone: '+91 80 2653 4400',
    departments: [
      {
        departmentId: 'orthopedics',
        slotsAvailable: 4,
        timeSlots: ['10:15 AM', '11:45 AM', '03:00 PM', '05:30 PM'],
      },
      {
        departmentId: 'cardiology',
        slotsAvailable: 2,
        timeSlots: ['12:15 PM', '04:30 PM'],
      },
      {
        departmentId: 'general_medicine',
        slotsAvailable: 6,
        timeSlots: ['10:00 AM', '11:00 AM', '01:00 PM', '03:15 PM', '04:30 PM', '06:15 PM'],
      },
    ],
  },
  {
    id: 'hosp-3',
    name: 'Sahyadri Care & Trauma Institute',
    area: 'Hebbal',
    city: 'Bengaluru',
    address: 'Bellary Road, Near Esteem Mall, Hebbal',
    distanceKm: 5.1,
    phone: '+91 80 4299 1800',
    departments: [
      {
        departmentId: 'neurology',
        slotsAvailable: 2,
        timeSlots: ['11:30 AM', '04:00 PM'],
      },
      {
        departmentId: 'orthopedics',
        slotsAvailable: 5,
        timeSlots: ['10:30 AM', '12:00 PM', '02:00 PM', '04:15 PM', '05:45 PM'],
      },
      {
        departmentId: 'cardiology',
        slotsAvailable: 3,
        timeSlots: ['10:45 AM', '01:30 PM', '05:00 PM'],
      },
    ],
  },
  {
    id: 'hosp-4',
    name: 'Vatsalya Mother & Child Hospital',
    area: 'Koramangala',
    city: 'Bengaluru',
    address: '80 Feet Road, 6th Block, Koramangala',
    distanceKm: 2.9,
    phone: '+91 80 4112 6200',
    departments: [
      {
        departmentId: 'maternity',
        slotsAvailable: 4,
        timeSlots: ['10:00 AM', '11:30 AM', '03:00 PM', '05:15 PM'],
      },
      {
        departmentId: 'pediatrics',
        slotsAvailable: 5,
        timeSlots: ['10:15 AM', '11:00 AM', '12:45 PM', '04:00 PM', '06:00 PM'],
      },
      {
        departmentId: 'general_medicine',
        slotsAvailable: 3,
        timeSlots: ['11:15 AM', '02:45 PM', '05:30 PM'],
      },
    ],
  },
  {
    id: 'hosp-5',
    name: 'Nandi Valley General Hospital',
    area: 'Whitefield',
    city: 'Bengaluru',
    address: 'ITPL Main Road, Brookefield, Whitefield',
    distanceKm: 7.6,
    phone: '+91 80 4880 9100',
    departments: [
      {
        departmentId: 'general_medicine',
        slotsAvailable: 4,
        timeSlots: ['10:30 AM', '12:15 PM', '03:45 PM', '05:30 PM'],
      },
      {
        departmentId: 'orthopedics',
        slotsAvailable: 2,
        timeSlots: ['11:45 AM', '04:30 PM'],
      },
      {
        departmentId: 'neurology',
        slotsAvailable: 3,
        timeSlots: ['10:15 AM', '02:00 PM', '05:00 PM'],
      },
    ],
  },
  {
    id: 'hosp-6',
    name: 'Sankey Heart & Vascular Clinic',
    area: 'Malleshwaram',
    city: 'Bengaluru',
    address: '18th Cross, Sampige Road, Malleshwaram',
    distanceKm: 4.3,
    phone: '+91 80 2334 8900',
    departments: [
      {
        departmentId: 'cardiology',
        slotsAvailable: 4,
        timeSlots: ['10:00 AM', '11:30 AM', '03:15 PM', '05:00 PM'],
      },
      {
        departmentId: 'general_medicine',
        slotsAvailable: 3,
        timeSlots: ['10:45 AM', '01:00 PM', '04:30 PM'],
      },
      {
        departmentId: 'maternity',
        slotsAvailable: 2,
        timeSlots: ['12:00 PM', '04:00 PM'],
      },
    ],
  },
];

export const INITIAL_BLOOD_REQUESTS: BloodRequest[] = [
  {
    id: 'bld-101',
    caseLabel: 'Emergency Cardiac Bypass — Ward 3B',
    bloodGroup: 'O-',
    urgency: 'critical',
    hospitalName: 'Kaveri Multi-Specialty Hospital',
    area: 'Indiranagar',
    unitsNeeded: 4,
    unitsPledged: 1,
    postedAt: '18 mins ago',
  },
  {
    id: 'bld-102',
    caseLabel: 'Road Accident Trauma Care — ICU Bed 5',
    bloodGroup: 'B+',
    urgency: 'critical',
    hospitalName: 'Sahyadri Care & Trauma Institute',
    area: 'Hebbal',
    unitsNeeded: 3,
    unitsPledged: 1,
    postedAt: '35 mins ago',
  },
  {
    id: 'bld-103',
    caseLabel: 'Maternity Delivery Standby — Labour Wing',
    bloodGroup: 'AB-',
    urgency: 'scheduled',
    hospitalName: 'Vatsalya Mother & Child Hospital',
    area: 'Koramangala',
    unitsNeeded: 2,
    unitsPledged: 0,
    postedAt: '1 hr ago',
  },
  {
    id: 'bld-104',
    caseLabel: 'Scheduled Orthopedic Surgery — OT 2',
    bloodGroup: 'A+',
    urgency: 'scheduled',
    hospitalName: 'Sagar Heritage Medical Centre',
    area: 'Jayanagar',
    unitsNeeded: 3,
    unitsPledged: 2,
    postedAt: '2 hrs ago',
  },
];

export const INITIAL_AMBULANCES: AmbulanceUnit[] = [
  {
    id: 'amb-1',
    unitCode: 'AMB-101',
    vehicleType: 'ICU',
    status: 'available',
    etaMinutes: 6,
    baseArea: 'Indiranagar',
  },
  {
    id: 'amb-2',
    unitCode: 'AMB-104',
    vehicleType: 'ALS',
    status: 'available',
    etaMinutes: 8,
    baseArea: 'Koramangala',
  },
  {
    id: 'amb-3',
    unitCode: 'AMB-108',
    vehicleType: 'BLS',
    status: 'available',
    etaMinutes: 5,
    baseArea: 'Jayanagar',
  },
  {
    id: 'amb-4',
    unitCode: 'AMB-112',
    vehicleType: 'ALS',
    status: 'en_route',
    etaMinutes: 14,
    baseArea: 'Hebbal',
  },
];
