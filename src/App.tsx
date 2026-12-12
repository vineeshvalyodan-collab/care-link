import { useState } from 'react';
import AmbulanceDispatch from './components/AmbulanceDispatch';
import AppointmentBooking from './components/AppointmentBooking';
import BloodDonation from './components/BloodDonation';
import Navbar from './components/Navbar';
import SevaCareChatWidget from './components/SevaCareChatWidget';
import {
  INITIAL_AMBULANCES,
  INITIAL_BLOOD_REQUESTS,
  INITIAL_HOSPITALS,
} from './data/mockData';
import { TRANSLATIONS } from './i18n/translations';
import type { ChatBookingConfirmationCard } from './types/chat';
import {
  AmbulanceDispatchRecord,
  AmbulanceUnit,
  AppMode,
  AppointmentConfirmation,
  BloodRequest,
  DepartmentId,
  EmergencyType,
  Hospital,
  Language,
} from './types/healthcare';

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [activeMode, setActiveMode] = useState<AppMode>('appointments');

  const [hospitals, setHospitals] = useState<Hospital[]>(INITIAL_HOSPITALS);
  const [bookings, setBookings] = useState<AppointmentConfirmation[]>([]);
  const [bloodRequests, setBloodRequests] = useState<BloodRequest[]>(INITIAL_BLOOD_REQUESTS);
  const [ambulances, setAmbulances] = useState<AmbulanceUnit[]>(INITIAL_AMBULANCES);
  const [activeDispatch, setActiveDispatch] = useState<AmbulanceDispatchRecord | null>(null);

  const t = TRANSLATIONS[language];

  const handleConfirmBooking = (
    bookingInput: Omit<AppointmentConfirmation, 'tokenId' | 'bookedAt'>
  ): AppointmentConfirmation => {
    const tokenNumber = 2000 + Math.floor(Math.random() * 7900);
    const confirmation: AppointmentConfirmation = {
      ...bookingInput,
      tokenId: `SC-${tokenNumber}`,
      bookedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setHospitals((prev) =>
      prev.map((hospital) => {
        if (hospital.id !== bookingInput.hospitalId) return hospital;
        return {
          ...hospital,
          departments: hospital.departments.map((dept) => {
            if (dept.departmentId !== bookingInput.departmentId) return dept;
            return {
              ...dept,
              slotsAvailable: Math.max(0, dept.slotsAvailable - 1),
              timeSlots: dept.timeSlots.filter((slot) => slot !== bookingInput.timeSlot),
            };
          }),
        };
      })
    );

    setBookings((prev) => [confirmation, ...prev]);
    return confirmation;
  };

  const handlePledgeUnit = (requestId: string) => {
    setBloodRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? { ...req, unitsPledged: Math.min(req.unitsNeeded, req.unitsPledged + 1) }
          : req
      )
    );
  };

  const handleAddBloodRequest = (
    newRequest: Omit<BloodRequest, 'id' | 'unitsPledged' | 'postedAt'>
  ) => {
    const created: BloodRequest = {
      ...newRequest,
      id: `bld-${Date.now()}`,
      unitsPledged: 0,
      postedAt: 'just_now',
    };
    setBloodRequests((prev) => [created, ...prev]);
  };

  const handleDispatchAmbulance = (payload: {
    patientName: string;
    phone: string;
    pickupLocation: string;
    destinationHospital: string;
    emergencyType: EmergencyType;
  }): boolean => {
    const availableUnits = ambulances.filter((unit) => unit.status === 'available');
    if (availableUnits.length === 0) return false;

    const prefersAdvanced =
      payload.emergencyType === 'cardiac' || payload.emergencyType === 'trauma';

    const selectedUnit =
      (prefersAdvanced && availableUnits.find((u) => u.vehicleType === 'ICU')) ||
      (prefersAdvanced && availableUnits.find((u) => u.vehicleType === 'ALS')) ||
      [...availableUnits].sort((a, b) => a.etaMinutes - b.etaMinutes)[0];

    const dispatchNumber = 4000 + Math.floor(Math.random() * 5900);
    const dispatchRecord: AmbulanceDispatchRecord = {
      dispatchId: `EMG-${dispatchNumber}`,
      unitId: selectedUnit.id,
      unitCode: selectedUnit.unitCode,
      vehicleType: selectedUnit.vehicleType,
      etaMinutes: selectedUnit.etaMinutes,
      patientName: payload.patientName,
      phone: payload.phone,
      pickupLocation: payload.pickupLocation,
      destinationHospital: payload.destinationHospital,
      emergencyType: payload.emergencyType,
      dispatchedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      state: 'active',
    };

    setAmbulances((prev) =>
      prev.map((unit) =>
        unit.id === selectedUnit.id ? { ...unit, status: 'dispatched' } : unit
      )
    );
    setActiveDispatch(dispatchRecord);
    return true;
  };

  const handleMarkArrived = () => {
    if (!activeDispatch) return;
    const unitId = activeDispatch.unitId;
    setActiveDispatch({ ...activeDispatch, state: 'arrived' });
    setAmbulances((prev) =>
      prev.map((unit) => (unit.id === unitId ? { ...unit, status: 'available' } : unit))
    );
  };

  const handleCancelDispatch = () => {
    if (!activeDispatch) return;
    const unitId = activeDispatch.unitId;
    setAmbulances((prev) =>
      prev.map((unit) => (unit.id === unitId ? { ...unit, status: 'available' } : unit))
    );
    setActiveDispatch(null);
  };

  const handleStartNewRequest = () => {
    setActiveDispatch(null);
  };

  const mapSpecialtyToDepartment = (specialty: string): DepartmentId => {
    const lower = specialty.toLowerCase();
    if (lower.includes('cardio')) return 'cardiology';
    if (lower.includes('ortho')) return 'orthopedics';
    if (lower.includes('pediat')) return 'pediatrics';
    if (lower.includes('neuro')) return 'neurology';
    if (lower.includes('matern')) return 'maternity';
    return 'general_medicine';
  };

  const handleChatBookingConfirmed = (chatBooking: ChatBookingConfirmationCard) => {
    const deptId = mapSpecialtyToDepartment(chatBooking.specialty);
    const confirmation: AppointmentConfirmation = {
      tokenId: chatBooking.tokenId,
      hospitalId: chatBooking.hospitalId,
      hospitalName: chatBooking.hospitalName,
      hospitalArea: 'Bengaluru',
      departmentId: deptId,
      patientName: chatBooking.patientName,
      age: 30,
      phone: chatBooking.phone,
      timeSlot: chatBooking.slotTime,
      bookedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setBookings((prev) => [confirmation, ...prev]);
    setHospitals((prev) =>
      prev.map((hospital) => {
        if (hospital.id !== chatBooking.hospitalId) return hospital;
        return {
          ...hospital,
          departments: hospital.departments.map((dept) => {
            if (dept.departmentId !== deptId) return dept;
            return {
              ...dept,
              slotsAvailable: Math.max(0, dept.slotsAvailable - 1),
              timeSlots: dept.timeSlots.filter((s) => s !== chatBooking.slotTime),
            };
          }),
        };
      })
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Navbar
        activeMode={activeMode}
        onModeChange={setActiveMode}
        language={language}
        onLanguageChange={setLanguage}
        t={t}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24">
        {activeMode === 'appointments' && (
          <AppointmentBooking
            hospitals={hospitals}
            bookings={bookings}
            onConfirmBooking={handleConfirmBooking}
            t={t}
          />
        )}

        {activeMode === 'blood' && (
          <BloodDonation
            requests={bloodRequests}
            hospitals={hospitals}
            onPledgeUnit={handlePledgeUnit}
            onAddRequest={handleAddBloodRequest}
            t={t}
          />
        )}

        {activeMode === 'ambulance' && (
          <AmbulanceDispatch
            ambulances={ambulances}
            hospitals={hospitals}
            activeDispatch={activeDispatch}
            onDispatch={handleDispatchAmbulance}
            onMarkArrived={handleMarkArrived}
            onCancelDispatch={handleCancelDispatch}
            onStartNewRequest={handleStartNewRequest}
            t={t}
          />
        )}
      </main>

      <SevaCareChatWidget
        language={language}
        onChatBookingConfirmed={handleChatBookingConfirmed}
      />
    </div>
  );
}
