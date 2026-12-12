import { useCallback, useEffect, useState } from 'react';
import AmbulanceDispatch from './components/AmbulanceDispatch';
import AppointmentBooking from './components/AppointmentBooking';
import AuthorityPortal from './components/AuthorityPortal';
import BloodDonation from './components/BloodDonation';
import Navbar from './components/Navbar';
import SectionFeedbackCard from './components/SectionFeedbackCard';
import SevaCareChatWidget from './components/SevaCareChatWidget';
import { inferIndianState } from './data/indianStates';
import {
  INITIAL_AMBULANCES,
  INITIAL_BLOOD_REQUESTS,
  INITIAL_HOSPITALS,
} from './data/mockData';
import { TRANSLATIONS } from './i18n/translations';
import type {
  AuthorityAmbulanceRecord,
  AuthorityHospitalRecord,
  AuthoritySessionInfo,
} from './types/authority';
import type { ChatBookingConfirmationCard } from './types/chat';
import {
  AmbulanceDispatchRecord,
  AmbulanceStatus,
  AmbulanceUnit,
  AppMode,
  AppointmentConfirmation,
  BloodRequest,
  DepartmentId,
  DepartmentSlot,
  EmergencyType,
  Hospital,
  Language,
} from './types/healthcare';

function mapSpecialtyToDepartment(specialty: string): DepartmentId {
  const lower = specialty.toLowerCase();
  if (lower.includes('cardio')) return 'cardiology';
  if (lower.includes('ortho')) return 'orthopedics';
  if (lower.includes('pediat')) return 'pediatrics';
  if (lower.includes('neuro')) return 'neurology';
  if (lower.includes('matern') || lower.includes('gyn') || lower.includes('obstet')) {
    return 'maternity';
  }
  return 'general_medicine';
}

function mapAuthorityHospitalToUi(record: AuthorityHospitalRecord): Hospital {
  const baseline = INITIAL_HOSPITALS.find((h) => h.id === record.hospitalId);
  const availableSlotTimes = record.slots.filter((s) => s.available).map((s) => s.time);

  const uniqueDeptIds = Array.from(
    new Set(record.specialties.map((spec) => mapSpecialtyToDepartment(spec)))
  );
  const deptIds: DepartmentId[] =
    uniqueDeptIds.length > 0 ? uniqueDeptIds : ['general_medicine'];

  const departments: DepartmentSlot[] = deptIds.map((deptId) => {
    const baselineDept = baseline?.departments.find((d) => d.departmentId === deptId);
    const timeSlots =
      availableSlotTimes.length > 0
        ? availableSlotTimes
        : baselineDept?.timeSlots ?? [];
    return {
      departmentId: deptId,
      slotsAvailable: timeSlots.length,
      timeSlots,
    };
  });

  const pinSuffix = record.pinCode ? ` - ${record.pinCode}` : '';
  const feeTag = record.isFreeOrGovt
    ? 'Free / Govt Care'
    : `Est. Fee ₹${record.estimatedFeeInr}`;
  const address =
    baseline?.address ??
    `${record.area}, ${record.city}${pinSuffix} · ${feeTag} · ${record.insuranceBadge}`;

  return {
    id: record.hospitalId,
    name: record.hospitalName,
    area: record.area,
    city: record.city,
    state: inferIndianState(record.city, record.area, record.state),
    address,
    distanceKm: record.distanceKm,
    phone: baseline?.phone ?? '+91 80 2200 1080',
    departments,
  };
}

function mapAuthorityAmbulanceToUi(record: AuthorityAmbulanceRecord): AmbulanceUnit {
  const status: AmbulanceStatus =
    record.status === 'available' ||
    record.status === 'en_route' ||
    record.status === 'dispatched'
      ? record.status
      : 'dispatched';

  return {
    id: record.id,
    unitCode: record.unitCode,
    vehicleType: record.vehicleType,
    status,
    etaMinutes: record.etaMinutes,
    baseArea: record.baseArea,
  };
}

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('apnacare-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [activeMode, setActiveMode] = useState<AppMode>(() =>
    window.location.pathname.startsWith('/authority') ? 'authority' : 'appointments'
  );
  // Keep Authority Bearer session strictly in React memory (never localStorage/sessionStorage)
  const [authoritySession, setAuthoritySession] = useState<AuthoritySessionInfo | null>(null);

  const [hospitals, setHospitals] = useState<Hospital[]>(INITIAL_HOSPITALS);
  const [bookings, setBookings] = useState<AppointmentConfirmation[]>([]);
  const [bloodRequests, setBloodRequests] = useState<BloodRequest[]>(INITIAL_BLOOD_REQUESTS);
  const [ambulances, setAmbulances] = useState<AmbulanceUnit[]>(INITIAL_AMBULANCES);
  const [activeDispatch, setActiveDispatch] = useState<AmbulanceDispatchRecord | null>(null);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('apnacare-theme', theme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleModeChange = useCallback((mode: AppMode) => {
    setActiveMode(mode);
    const targetPath = mode === 'authority' ? '/authority' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  }, []);

  const syncPublicCatalog = useCallback(async () => {
    try {
      const response = await fetch('/api/public/catalog');
      if (!response.ok) return;
      const data = (await response.json()) as {
        hospitals?: AuthorityHospitalRecord[];
        ambulances?: AuthorityAmbulanceRecord[];
      };

      if (Array.isArray(data.hospitals)) {
        setHospitals(data.hospitals.map(mapAuthorityHospitalToUi));
      }
      if (Array.isArray(data.ambulances)) {
        setAmbulances(data.ambulances.map(mapAuthorityAmbulanceToUi));
      }
    } catch {
      // Keep fallback local state if backend is momentarily restarting
    }
  }, []);

  useEffect(() => {
    void syncPublicCatalog();
  }, [syncPublicCatalog]);

  const handleConfirmBooking = async (
    bookingInput: Omit<AppointmentConfirmation, 'tokenId' | 'bookedAt'>
  ): Promise<
    | { ok: true; confirmation: AppointmentConfirmation }
    | { ok: false; message: string }
  > => {
    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingInput),
      });

      const rawText = await response.text();
      let data: {
        ok?: boolean;
        confirmation?: AppointmentConfirmation;
        message?: string;
      } = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText) as typeof data;
        } catch {
          return {
            ok: false,
            message: `Server returned an unexpected response (HTTP ${response.status}). Please refresh the page and try again.`,
          };
        }
      }

      if (!response.ok || !data.ok || !data.confirmation) {
        return {
          ok: false,
          message:
            data.message || `Could not save appointment to Supabase (HTTP ${response.status}).`,
        };
      }

      const confirmation = data.confirmation;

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
      return { ok: true, confirmation };
    } catch {
      return {
        ok: false,
        message: 'Network error while saving your appointment. Please try again.',
      };
    }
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
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 flex flex-col transition-colors duration-150">
      <Navbar
        activeMode={activeMode}
        onModeChange={handleModeChange}
        language={language}
        onLanguageChange={setLanguage}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        t={t}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24">
        {activeMode === 'appointments' && (
          <div className="space-y-8">
            <AppointmentBooking
              hospitals={hospitals}
              bookings={bookings}
              onConfirmBooking={handleConfirmBooking}
              t={t}
            />
            <SectionFeedbackCard
              section="hospital"
              language={language}
              referenceOptions={hospitals.map((h) => h.name)}
            />
          </div>
        )}

        {activeMode === 'blood' && (
          <div className="space-y-8">
            <BloodDonation
              requests={bloodRequests}
              hospitals={hospitals}
              onPledgeUnit={handlePledgeUnit}
              onAddRequest={handleAddBloodRequest}
              t={t}
            />
            <SectionFeedbackCard
              section="blood"
              language={language}
              referenceOptions={[
                'O- · Bengaluru',
                'A+ · Bengaluru',
                'B+ · Bengaluru',
                'AB+ · Bengaluru',
              ]}
            />
          </div>
        )}

        {activeMode === 'ambulance' && (
          <div className="space-y-8">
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
            <SectionFeedbackCard
              section="ambulance"
              language={language}
              referenceOptions={ambulances.map((a) => `${a.unitCode} (${a.baseArea})`)}
            />
          </div>
        )}

        {activeMode === 'authority' && (
          <AuthorityPortal
            session={authoritySession}
            onSessionChange={setAuthoritySession}
            onCatalogMutated={() => void syncPublicCatalog()}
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
