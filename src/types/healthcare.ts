export type Language = 'en' | 'kn' | 'hi';

export type AppMode = 'appointments' | 'blood' | 'ambulance' | 'authority';

export type DepartmentId =
  | 'general_medicine'
  | 'cardiology'
  | 'orthopedics'
  | 'pediatrics'
  | 'neurology'
  | 'maternity';

export interface DepartmentSlot {
  departmentId: DepartmentId;
  slotsAvailable: number;
  timeSlots: string[];
}

export interface Hospital {
  id: string;
  name: string;
  area: string;
  city: string;
  state: string;
  address: string;
  distanceKm: number;
  phone: string;
  departments: DepartmentSlot[];
}

export interface AppointmentConfirmation {
  tokenId: string;
  hospitalId: string;
  hospitalName: string;
  hospitalArea: string;
  departmentId: DepartmentId;
  patientName: string;
  age: number;
  phone: string;
  timeSlot: string;
  bookedAt: string;
}

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type BloodUrgency = 'critical' | 'scheduled';

export interface BloodRequest {
  id: string;
  caseLabel: string;
  bloodGroup: BloodGroup;
  urgency: BloodUrgency;
  hospitalName: string;
  area: string;
  unitsNeeded: number;
  unitsPledged: number;
  postedAt: string;
}

export type EmergencyType = 'cardiac' | 'trauma' | 'maternity' | 'general';

export type AmbulanceVehicleType = 'BLS' | 'ALS' | 'ICU';

export type AmbulanceStatus = 'available' | 'en_route' | 'dispatched';

export interface AmbulanceUnit {
  id: string;
  unitCode: string;
  vehicleType: AmbulanceVehicleType;
  status: AmbulanceStatus;
  etaMinutes: number;
  baseArea: string;
}

export interface AmbulanceDispatchRecord {
  dispatchId: string;
  unitId: string;
  unitCode: string;
  vehicleType: AmbulanceVehicleType;
  etaMinutes: number;
  patientName: string;
  phone: string;
  pickupLocation: string;
  destinationHospital: string;
  emergencyType: EmergencyType;
  dispatchedAt: string;
  state: 'active' | 'arrived';
}
