import { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
} from '../data/indianStates';
import { TranslationDictionary } from '../i18n/translations';
import {
  AppointmentConfirmation,
  DepartmentId,
  Hospital,
} from '../types/healthcare';

interface AppointmentBookingProps {
  hospitals: Hospital[];
  bookings: AppointmentConfirmation[];
  onConfirmBooking: (
    booking: Omit<AppointmentConfirmation, 'tokenId' | 'bookedAt'>
  ) => Promise<
    | { ok: true; confirmation: AppointmentConfirmation }
    | { ok: false; message: string }
  >;
  t: TranslationDictionary;
}

const ALL_DEPARTMENTS: DepartmentId[] = [
  'general_medicine',
  'cardiology',
  'orthopedics',
  'pediatrics',
  'neurology',
  'maternity',
];

export default function AppointmentBooking({
  hospitals,
  bookings,
  onConfirmBooking,
  t,
}: AppointmentBookingProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentId | 'all'>('all');

  // Booking modal state
  const [activeHospitalId, setActiveHospitalId] = useState<string | null>(null);
  const [modalDepartment, setModalDepartment] = useState<DepartmentId>('general_medicine');
  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [errors, setErrors] = useState<{
    patientName?: string;
    age?: string;
    phone?: string;
    timeSlot?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<AppointmentConfirmation | null>(null);

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedState !== 'all' || selectedDepartment !== 'all';

  const filteredHospitals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hospitals.filter((hospital) => {
      const matchesQuery =
        q === '' ||
        hospital.name.toLowerCase().includes(q) ||
        hospital.area.toLowerCase().includes(q) ||
        hospital.city.toLowerCase().includes(q) ||
        hospital.state.toLowerCase().includes(q);
      const matchesState = selectedState === 'all' || hospital.state === selectedState;
      const matchesDepartment =
        selectedDepartment === 'all' ||
        hospital.departments.some((d) => d.departmentId === selectedDepartment);
      return matchesQuery && matchesState && matchesDepartment;
    });
  }, [hospitals, searchQuery, selectedState, selectedDepartment]);

  const activeHospital = useMemo(
    () => hospitals.find((h) => h.id === activeHospitalId) ?? null,
    [hospitals, activeHospitalId]
  );

  const activeDepartmentSlot = useMemo(() => {
    if (!activeHospital) return null;
    return (
      activeHospital.departments.find((d) => d.departmentId === modalDepartment) ??
      activeHospital.departments[0] ??
      null
    );
  }, [activeHospital, modalDepartment]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedState('all');
    setSelectedDepartment('all');
  };

  const openBookingModal = (hospital: Hospital, preferredDept?: DepartmentId) => {
    const firstAvailableDept =
      (preferredDept &&
        hospital.departments.find((d) => d.departmentId === preferredDept && d.slotsAvailable > 0)) ||
      (selectedDepartment !== 'all' &&
        hospital.departments.find(
          (d) => d.departmentId === selectedDepartment && d.slotsAvailable > 0
        )) ||
      hospital.departments.find((d) => d.slotsAvailable > 0) ||
      hospital.departments[0];

    setActiveHospitalId(hospital.id);
    setModalDepartment(firstAvailableDept.departmentId);
    setSelectedTimeSlot(firstAvailableDept.timeSlots[0] ?? '');
    setPatientName('');
    setAge('');
    setPhone('');
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(false);
    setConfirmedBooking(null);
  };

  const closeModal = () => {
    setActiveHospitalId(null);
    setConfirmedBooking(null);
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(false);
  };

  useEffect(() => {
    if (!activeHospitalId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeHospitalId]);

  const handleDepartmentChangeInModal = (deptId: DepartmentId) => {
    setModalDepartment(deptId);
    const slotInfo = activeHospital?.departments.find((d) => d.departmentId === deptId);
    setSelectedTimeSlot(slotInfo?.timeSlots[0] ?? '');
    setErrors((prev) => ({ ...prev, timeSlot: undefined }));
  };

  const handleSubmitBooking = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeHospital || !activeDepartmentSlot || isSubmitting) return;

    const nextErrors: typeof errors = {};
    const trimmedName = patientName.trim();
    const parsedAge = Number(age);
    const cleanedPhone = phone.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      nextErrors.patientName = t.appointments.modal.errors.nameRequired;
    }
    if (!age || Number.isNaN(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      nextErrors.age = t.appointments.modal.errors.ageInvalid;
    }
    if (cleanedPhone.length < 10) {
      nextErrors.phone = t.appointments.modal.errors.phoneInvalid;
    }
    if (!selectedTimeSlot || activeDepartmentSlot.slotsAvailable <= 0) {
      nextErrors.timeSlot = t.appointments.modal.errors.slotRequired;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    const result = await onConfirmBooking({
      hospitalId: activeHospital.id,
      hospitalName: activeHospital.name,
      hospitalArea: activeHospital.area,
      departmentId: activeDepartmentSlot.departmentId,
      patientName: trimmedName,
      age: parsedAge,
      phone: phone.trim(),
      timeSlot: selectedTimeSlot,
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }

    setConfirmedBooking(result.confirmation);
  };

  return (
    <section aria-labelledby="appointments-heading" className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1
            id="appointments-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100"
          >
            {t.appointments.heading}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#475569] dark:text-slate-400">
            {t.appointments.subheading}
          </p>
        </div>
        <div className="text-sm font-medium text-[#475569] dark:text-slate-400 tabular-nums whitespace-nowrap">
          <span className="font-bold text-[#0F172A] dark:text-slate-100">{filteredHospitals.length}</span>{' '}
          {t.appointments.hospitalsFound}
        </div>
      </div>

      {/* Recent Bookings Banner (if user has booked slots in this session) */}
      {bookings.length > 0 && (
        <div className="bg-[#CCFBF1]/50 dark:bg-[#0D9488]/15 border border-[#0D9488]/30 dark:border-[#0D9488]/40 rounded-xl p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-slate-100 mb-3">
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
            <span>{t.appointments.recentBookingsTitle}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {bookings.map((booking) => (
              <div
                key={booking.tokenId}
                className="bg-white dark:bg-[#0F172A] border border-[#0D9488]/25 dark:border-[#0D9488]/40 rounded-lg px-4 py-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                    {booking.hospitalName}
                  </p>
                  <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5 truncate">
                    {booking.patientName} · {t.departments[booking.departmentId]} ·{' '}
                    <span className="font-mono">{booking.timeSlot}</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-[11px] text-[#475569] dark:text-slate-400">
                    {t.appointments.tokenLabel}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#0F766E] dark:text-[#5EEAD4] tabular-nums">
                    {booking.tokenId}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <label htmlFor="hospital-search" className="sr-only">
              {t.appointments.searchPlaceholder}
            </label>
            <Search
              className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="hospital-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.appointments.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#475569] dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none transition-colors"
            />
          </div>

          {/* Indian States Filter */}
          <div className="md:col-span-3">
            <label htmlFor="state-filter" className="sr-only">
              {t.appointments.stateLabel}
            </label>
            <select
              id="state-filter"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium text-[#0F172A] dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none transition-colors"
            >
              <option value="all">{t.appointments.allStates}</option>
              <optgroup label="Indian States">
                {INDIAN_STATES.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Union Territories">
                {INDIAN_UNION_TERRITORIES.map((utName) => (
                  <option key={utName} value={utName}>
                    {utName}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Department Dropdown (mobile/quick select) + Reset Button */}
          <div className="md:col-span-3 flex items-center gap-2">
            <label htmlFor="dept-filter-select" className="sr-only">
              {t.appointments.departmentLabel}
            </label>
            <select
              id="dept-filter-select"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value as DepartmentId | 'all')}
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium text-[#0F172A] dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none transition-colors"
            >
              <option value="all">{t.appointments.allDepartments}</option>
              {ALL_DEPARTMENTS.map((deptId) => (
                <option key={deptId} value={deptId}>
                  {t.departments[deptId]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Department Filter Strip + Quick Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.appointments.departmentLabel}>
            <button
              type="button"
              onClick={() => setSelectedDepartment('all')}
              className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                selectedDepartment === 'all'
                  ? 'bg-[#0D9488] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-[#475569] dark:text-slate-300 hover:bg-[#CCFBF1]/60 dark:hover:bg-[#0D9488]/20 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {t.appointments.allDepartments}
            </button>
            {ALL_DEPARTMENTS.map((deptId) => (
              <button
                key={deptId}
                type="button"
                onClick={() => setSelectedDepartment(deptId)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  selectedDepartment === deptId
                    ? 'bg-[#0D9488] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-[#475569] dark:text-slate-300 hover:bg-[#CCFBF1]/60 dark:hover:bg-[#0D9488]/20 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {t.departments[deptId]}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-lg text-xs sm:text-sm font-semibold text-[#0F766E] dark:text-[#5EEAD4] bg-[#CCFBF1]/70 dark:bg-[#0D9488]/20 border border-[#0D9488]/30 hover:bg-[#CCFBF1] dark:hover:bg-[#0D9488]/30 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.appointments.resetFilters}</span>
            </button>
          )}
        </div>
      </div>

      {/* Hospital Grid or Friendly Empty State */}
      {filteredHospitals.length === 0 ? (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-[#CCFBF1] dark:bg-[#0D9488]/20 text-[#0D9488] dark:text-[#5EEAD4] flex items-center justify-center mx-auto mb-4">
            <Search className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-slate-100">{t.appointments.emptyTitle}</h2>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400">{t.appointments.emptyDescription}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold bg-[#0D9488] text-white hover:bg-[#0F766E] transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{t.appointments.resetFilters}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredHospitals.map((hospital) => {
            const visibleDepts =
              selectedDepartment === 'all'
                ? hospital.departments
                : hospital.departments.filter((d) => d.departmentId === selectedDepartment);

            const totalSlots = visibleDepts.reduce((sum, d) => sum + d.slotsAvailable, 0);
            const primaryDept =
              visibleDepts.find((d) => d.slotsAvailable > 0) ?? visibleDepts[0];
            const nextSlotTime = primaryDept?.timeSlots[0];

            return (
              <article
                key={hospital.id}
                className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-5 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="space-y-4">
                  {/* Card Heading & Clean Unboxed Location Metadata */}
                  <div>
                    <h2 className="text-lg font-bold text-[#0F172A] dark:text-slate-100 leading-snug">
                      {hospital.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
                      <span>{hospital.area}, {hospital.city}, {hospital.state}</span>
                      <span aria-hidden="true" className="mx-1.5 text-slate-400 dark:text-slate-600">·</span>
                      <span className="font-mono text-xs sm:text-sm text-[#475569] dark:text-slate-400 tabular-nums">
                        {hospital.distanceKm.toFixed(1)} {t.appointments.kmAway}
                      </span>
                    </p>
                  </div>

                  {/* Department Availability Rows */}
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800">
                    {visibleDepts.map((dept) => {
                      const hasSlots = dept.slotsAvailable > 0;
                      return (
                        <div
                          key={dept.departmentId}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                              {t.departments[dept.departmentId]}
                            </p>
                            {hasSlots && dept.timeSlots[0] ? (
                              <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5 tabular-nums">
                                {t.appointments.nextAvailable}:{' '}
                                <span className="font-mono font-medium text-[#0F172A] dark:text-slate-200">
                                  {dept.timeSlots[0]}
                                </span>
                              </p>
                            ) : (
                              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                {t.appointments.noSlotsLeft}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <span
                              className={`text-xs sm:text-sm font-semibold tabular-nums ${
                                hasSlots ? 'text-[#059669] dark:text-[#34D399]' : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {hasSlots
                                ? `${dept.slotsAvailable} ${t.appointments.slotsLeftToday}`
                                : t.appointments.fullyBooked}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Card Footer CTA */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-[#475569] dark:text-slate-400 min-w-0">
                    {nextSlotTime ? (
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#10B981] shrink-0" aria-hidden="true" />
                        <span className="truncate font-mono font-semibold text-[#0F172A] dark:text-slate-100 tabular-nums">
                          {nextSlotTime}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500">{t.appointments.noSlotsLeft}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={totalSlots === 0}
                    onClick={() => openBookingModal(hospital, primaryDept?.departmentId)}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                      totalSlots > 0
                        ? 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {totalSlots > 0 ? t.appointments.bookSlot : t.appointments.fullyBooked}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {activeHospital && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
              <div>
                <h2 id="booking-modal-title" className="text-lg font-bold text-[#0F172A] dark:text-slate-100">
                  {confirmedBooking
                    ? t.appointments.modal.confirmedTitle
                    : t.appointments.modal.title}
                </h2>
                <p className="text-sm text-[#475569] dark:text-slate-400 mt-0.5">
                  {activeHospital.name} · {activeHospital.area}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label={t.appointments.modal.close}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {confirmedBooking ? (
              /* Confirmation State */
              <div className="p-6 space-y-5">
                <div className="bg-[#CCFBF1]/60 dark:bg-[#0D9488]/20 border border-[#0D9488]/30 dark:border-[#0D9488]/40 rounded-xl p-5 text-center">
                  <CheckCircle2
                    className="w-9 h-9 text-[#10B981] mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <p className="text-xs font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
                    {t.appointments.modal.digitalToken}
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-[#0F172A] dark:text-white tabular-nums">
                    {confirmedBooking.tokenId}
                  </p>
                  <p className="mt-2 text-sm text-[#475569] dark:text-slate-300">
                    {t.appointments.modal.confirmedSubtitle}
                  </p>
                </div>

                <dl className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#475569] dark:text-slate-400">{t.appointments.modal.hospital}</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-slate-100 text-right">
                      {confirmedBooking.hospitalName}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#475569] dark:text-slate-400">{t.appointments.modal.department}</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-slate-100 text-right">
                      {t.departments[confirmedBooking.departmentId]}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#475569] dark:text-slate-400">{t.appointments.modal.patient}</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-slate-100 text-right">
                      {confirmedBooking.patientName} ({confirmedBooking.age} {t.common.years})
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#475569] dark:text-slate-400">{t.appointments.modal.phone}</dt>
                    <dd className="font-mono font-semibold text-[#0F172A] dark:text-slate-100 text-right tabular-nums">
                      {confirmedBooking.phone}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#475569] dark:text-slate-400">{t.appointments.modal.timeSlot}</dt>
                    <dd className="font-mono font-bold text-[#0F766E] dark:text-[#5EEAD4] text-right tabular-nums">
                      {confirmedBooking.timeSlot}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0D9488] text-white font-semibold text-sm hover:bg-[#0F766E] transition-colors"
                >
                  {t.appointments.modal.done}
                </button>
              </div>
            ) : (
              /* Booking Form */
              <form onSubmit={handleSubmitBooking} noValidate className="p-6 space-y-4">
                {/* Department Selector */}
                <div>
                  <label
                    htmlFor="modal-department"
                    className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                  >
                    {t.appointments.modal.department}
                  </label>
                  <select
                    id="modal-department"
                    value={modalDepartment}
                    onChange={(e) => handleDepartmentChangeInModal(e.target.value as DepartmentId)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8FAFC] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium text-[#0F172A] dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none"
                  >
                    {activeHospital.departments.map((dept) => (
                      <option
                        key={dept.departmentId}
                        value={dept.departmentId}
                        disabled={dept.slotsAvailable === 0}
                      >
                        {t.departments[dept.departmentId]} ({dept.slotsAvailable}{' '}
                        {t.appointments.slotsLeftToday})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Patient Name */}
                <div>
                  <label
                    htmlFor="booking-patient-name"
                    className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                  >
                    {t.appointments.modal.patientName} <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
                  </label>
                  <input
                    id="booking-patient-name"
                    type="text"
                    value={patientName}
                    onChange={(e) => {
                      setPatientName(e.target.value);
                      if (errors.patientName) setErrors((p) => ({ ...p, patientName: undefined }));
                    }}
                    placeholder={t.appointments.modal.patientNamePlaceholder}
                    aria-invalid={Boolean(errors.patientName)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                      errors.patientName
                        ? 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-[#FFE4E6]/30 dark:bg-[#E11D48]/10'
                        : 'border-slate-300 dark:border-slate-700 focus:border-[#0D9488] focus:ring-[#0D9488]/20 bg-white dark:bg-slate-800'
                    }`}
                  />
                  {errors.patientName && (
                    <p className="mt-1 text-xs font-medium text-[#E11D48] dark:text-[#FB7185]" role="alert">
                      {errors.patientName}
                    </p>
                  )}
                </div>

                {/* Age & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label
                      htmlFor="booking-age"
                      className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                    >
                      {t.appointments.modal.age} <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
                    </label>
                    <input
                      id="booking-age"
                      type="number"
                      min={1}
                      max={120}
                      value={age}
                      onChange={(e) => {
                        setAge(e.target.value);
                        if (errors.age) setErrors((p) => ({ ...p, age: undefined }));
                      }}
                      placeholder={t.appointments.modal.agePlaceholder}
                      aria-invalid={Boolean(errors.age)}
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-[#0F172A] dark:text-slate-100 tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        errors.age
                          ? 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-[#FFE4E6]/30 dark:bg-[#E11D48]/10'
                          : 'border-slate-300 dark:border-slate-700 focus:border-[#0D9488] focus:ring-[#0D9488]/20 bg-white dark:bg-slate-800'
                      }`}
                    />
                    {errors.age && (
                      <p className="mt-1 text-xs font-medium text-[#E11D48] dark:text-[#FB7185]" role="alert">
                        {errors.age}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="booking-phone"
                      className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                    >
                      {t.appointments.modal.phone} <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
                    </label>
                    <input
                      id="booking-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      placeholder={t.appointments.modal.phonePlaceholder}
                      aria-invalid={Boolean(errors.phone)}
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-[#0F172A] dark:text-slate-100 tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        errors.phone
                          ? 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-[#FFE4E6]/30 dark:bg-[#E11D48]/10'
                          : 'border-slate-300 dark:border-slate-700 focus:border-[#0D9488] focus:ring-[#0D9488]/20 bg-white dark:bg-slate-800'
                      }`}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs font-medium text-[#E11D48] dark:text-[#FB7185]" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Preferred Time Slot */}
                <div>
                  <span className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-2">
                    {t.appointments.modal.preferredSlot} <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
                  </span>
                  {activeDepartmentSlot && activeDepartmentSlot.timeSlots.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {activeDepartmentSlot.timeSlots.map((slot) => {
                        const isPicked = selectedTimeSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => {
                              setSelectedTimeSlot(slot);
                              if (errors.timeSlot)
                                setErrors((p) => ({ ...p, timeSlot: undefined }));
                            }}
                            className={`min-h-[44px] px-3 py-2 rounded-lg border text-sm font-mono font-semibold tabular-nums transition-colors ${
                              isPicked
                                ? 'bg-[#CCFBF1] dark:bg-[#0D9488]/25 text-[#0F172A] dark:text-[#5EEAD4] border-2 border-[#0D9488]'
                                : 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-[#0D9488] hover:bg-[#CCFBF1]/40 dark:hover:bg-[#0D9488]/15'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-[#475569] dark:text-slate-400">{t.appointments.noSlotsLeft}</p>
                  )}
                  {errors.timeSlot && (
                    <p className="mt-1.5 text-xs font-medium text-[#E11D48] dark:text-[#FB7185]" role="alert">
                      {errors.timeSlot}
                    </p>
                  )}
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#E11D48]/35 bg-[#FFE4E6]/60 dark:bg-[#E11D48]/15 px-3.5 py-2.5 text-xs font-medium text-[#9F1239] dark:text-[#FDA4AF]"
                  >
                    {submitError}
                  </div>
                )}

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">
                    {t.common.pressEscHint}
                  </span>
                  <div className="flex items-center gap-2.5 ml-auto">
                    <button
                      type="button"
                      onClick={closeModal}
                      disabled={isSubmitting}
                      className="px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-[#475569] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
                    >
                      {t.appointments.modal.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] disabled:opacity-60 transition-colors"
                    >
                      {isSubmitting ? 'Saving...' : t.appointments.modal.confirmBooking}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
