export type FeedbackSection = 'ambulance' | 'hospital' | 'blood';

export interface FeedbackEntry {
  id: string;
  section: FeedbackSection;
  rating: number;
  category: string;
  comment: string;
  reporterName?: string;
  referenceLabel?: string; // Hospital Name, Incident/Unit ID, or Blood Group & City
  createdAt: string;
}

export interface AuthorityHospitalRecord {
  hospitalId: string;
  hospitalName: string;
  area: string;
  city: string;
  state?: string;
  pinCode: string;
  distanceKm: number;
  isFreeOrGovt: boolean;
  insuranceBadge: string;
  insuranceAccepted: string[];
  estimatedFeeInr: number;
  specialties: string[];
  doctorName: string;
  slots: Array<{ slotId: string; time: string; available: boolean }>;
  active: boolean;
  deactivatedReason?: string;
}

export interface AuthorityAmbulanceRecord {
  id: string;
  unitCode: string;
  vehicleType: 'BLS' | 'ALS' | 'ICU';
  driverName: string;
  driverPhone: string;
  baseArea: string;
  supportedEmergencies: string[];
  status: 'available' | 'en_route' | 'dispatched' | 'offline';
  etaMinutes: number;
  active: boolean;
  deactivatedReason?: string;
}

export interface RegisteredDonorRecord {
  donorId: string;
  fullName: string;
  bloodGroup: string;
  phone: string;
  city: string;
  area: string;
  lastDonationDate: string;
  verified: boolean;
  status: 'active' | 'suspended' | 'removed';
  flaggedReason?: string;
}

export interface AuditLogEntry {
  id: string;
  created_by: string;
  action:
    | 'ADD_HOSPITAL'
    | 'DEACTIVATE_HOSPITAL'
    | 'ADD_AMBULANCE'
    | 'REMOVE_AMBULANCE'
    | 'SUSPEND_DONOR';
  target_type: 'hospital' | 'ambulance' | 'donor';
  target_id: string;
  target_label: string;
  reason: string;
  timestamp: string;
}

export interface AuthoritySessionInfo {
  token: string;
  officerName: string;
  role: 'authority';
  expiresAt: string;
}

export interface AuthorityOverviewResponse {
  hospitals: AuthorityHospitalRecord[];
  ambulances: AuthorityAmbulanceRecord[];
  donors: RegisteredDonorRecord[];
  auditLogs: AuditLogEntry[];
  feedbackCounts: {
    ambulance: number;
    hospital: number;
    blood: number;
    total: number;
  };
}
