export interface ChatDoctorSlot {
  slotId: string;
  time: string;
  available: boolean;
}

export interface ChatHospitalCard {
  hospitalId: string;
  hospitalName: string;
  area: string;
  city: string;
  distanceKm: number;
  isFreeOrGovt: boolean;
  insuranceBadge: string;
  insuranceAccepted: string[];
  estimatedFeeInr: number;
  feeLabel: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  date: string;
  slots: ChatDoctorSlot[];
}

export interface ChatEmergencyCard {
  dispatchId: string;
  status: 'dispatched' | 'awaiting_location';
  unitCode: string;
  vehicleType: string;
  etaMinutes: number;
  driverName: string;
  driverContact: string;
  location: string;
  emergencyType: string;
  helplines: Array<{ label: string; number: string }>;
}

export interface ChatBloodStockCard {
  bankId: string;
  bankName: string;
  city: string;
  address: string;
  phone: string;
  bloodGroup: string;
  component: string;
  availableUnits: number;
  requestedUnits: number;
  isGovtOrFree: boolean;
  reserved?: boolean;
  reservationCode?: string;
}

export interface ChatDonorAlertCard {
  alertId: string;
  bloodGroup: string;
  location: string;
  hospitalName: string;
  notifiedCount: number;
  message: string;
}

export interface ChatBloodCampCard {
  eligible: boolean;
  daysSinceLastDonation: number | null;
  daysRemaining: number;
  guidance: string;
  camps: Array<{
    campId: string;
    name: string;
    city: string;
    address: string;
    date: string;
    timings: string;
  }>;
  registrationId?: string;
}

export interface ChatBookingConfirmationCard {
  tokenId: string;
  hospitalId: string;
  hospitalName: string;
  doctorName: string;
  specialty: string;
  slotTime: string;
  patientName: string;
  phone: string;
  feeLabel: string;
}

export interface ChatRichPayload {
  emergencyCard?: ChatEmergencyCard;
  hospitalCards?: ChatHospitalCard[];
  bloodCards?: ChatBloodStockCard[];
  donorAlertCard?: ChatDonorAlertCard;
  bloodCampCard?: ChatBloodCampCard;
  bookingConfirmation?: ChatBookingConfirmationCard;
}

export interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface ChatApiResponse {
  reply: string;
  cards?: ChatRichPayload;
  bypassedLlm?: boolean;
  cached?: boolean;
  error?: string;
  retryAfterSeconds?: number;
}
