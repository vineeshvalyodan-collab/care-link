import { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import {
  AppointmentConfirmation,
  DepartmentId,
  Hospital,
} from '../types/healthcare';

interface AppointmentBookingProps {
  hospitals: Hospital[];
  bookings: AppointmentConfirmation[];
  onConfirmBooking: (booking: Omit<AppointmentConfirmation, 'tokenId' | 'bookedAt'>) => AppointmentConfirmation;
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
  const [selectedArea, setSelectedArea] = useState<string>('all');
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
  const [confirmedBooking, setConfirmedBooking] = useState<AppointmentConfirmation | null>(null);

  const uniqueAreas = useMemo(() => {
    const areas = Array.from(new Set(hospitals.map((h) => h.area)));
    return areas.sort();
  }, [hospitals]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedArea !== 'all' || selectedDepartment !== 'all';

  const filteredHospitals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hospitals.filter((hospital) => {
      const matchesQuery =
        q === '' ||
        hospital.name.toLowerCase().includes(q) ||
        hospital.area.toLowerCase().includes(q) ||
        hospital.city.toLowerCase().includes(q);
      const matchesArea = selectedArea === 'all' || hospital.area === selectedArea;
      const matchesDepartment =
        selectedDepartment === 'all' ||
        hospital.departments.some((d) => d.departmentId === selectedDepartment);
      return matchesQuery && matchesArea && matchesDepartment;
    });
  }, [hospitals, searchQuery, selectedArea, selectedDepartment]);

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
    setSelectedArea('all');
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
    setConfirmedBooking(null);
  };

  const closeModal = () => {
    setActiveHospitalId(null);
    setConfirmedBooking(null);
    setErrors({});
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

  const handleSubmitBooking = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeHospital || !activeDepartmentSlot) return;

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

    const confirmation = onConfirmBooking({
      hospitalId: activeHospital.id,
      hospitalName: activeHospital.name,
      hospitalArea: activeHospital.area,
      departmentId: activeDepartmentSlot.departmentId,
      patientName: trimmedName,
      age: parsedAge,
      phone: phone.trim(),
      timeSlot: selectedTimeSlot,
    });

    setConfirmedBooking(confirmation);
    setErrors({});
  };

  return (
    <section aria-labelledby="appointments-heading" className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1
            id="appointments-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            {t.appointments.heading}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600">
            {t.appointments.subheading}
          </p>
        </div>
        <div className="text-sm font-medium text-slate-600 tabular-nums whitespace-nowrap">
          <span className="font-bold text-slate-900">{filteredHospitals.length}</span>{' '}
          {t.appointments.hospitalsFound}
        </div>
      </div>

      {/* Recent Bookings Banner (if user has booked slots in this session) */}
      {bookings.length > 0 && (
        <div className="bg-sky-50/80 border border-sky-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-900 mb-3">
            <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
            <span>{t.appointments.recentBookingsTitle}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {bookings.map((booking) => (
              <div
                key={booking.tokenId}
                className="bg-white border border-sky-200/80 rounded-lg px-4 py-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {booking.hospitalName}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 truncate">
                    {booking.patientName} · {t.departments[booking.departmentId]} ·{' '}
                    <span className="font-mono">{booking.timeSlot}</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-[11px] text-slate-500">
                    {t.appointments.tokenLabel}
                  </span>
                  <span className="font-mono text-sm font-bold text-sky-800 tabular-nums">
                    {booking.tokenId}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <label htmlFor="hospital-search" className="sr-only">
              {t.appointments.searchPlaceholder}
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="hospital-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.appointments.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none transition-colors"
            />
          </div>

          {/* Area Filter */}
          <div className="md:col-span-3">
            <label htmlFor="area-filter" className="sr-only">
              {t.appointments.areaLabel}
            </label>
            <select
              id="area-filter"
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none transition-colors"
            >
              <option value="all">{t.appointments.allAreas}</option>
              {uniqueAreas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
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
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none transition-colors"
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
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.appointments.departmentLabel}>
            <button
              type="button"
              onClick={() => setSelectedDepartment('all')}
              className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                selectedDepartment === 'all'
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
                    ? 'bg-sky-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-lg text-xs sm:text-sm font-semibold text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.appointments.resetFilters}</span>
            </button>
          )}
        </div>
      </div>

      {/* Hospital Grid or Friendly Empty State */}
      {filteredHospitals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
            <Search className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">{t.appointments.emptyTitle}</h2>
          <p className="mt-1.5 text-sm text-slate-600">{t.appointments.emptyDescription}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold bg-sky-700 text-white hover:bg-sky-800 transition-colors"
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
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5 transition-colors hover:border-slate-300"
              >
                <div className="space-y-4">
                  {/* Card Heading & Clean Unboxed Location Metadata */}
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 leading-snug">
                      {hospital.name}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      <span>{hospital.area}, {hospital.city}</span>
                      <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
                      <span className="font-mono text-xs sm:text-sm text-slate-700 tabular-nums">
                        {hospital.distanceKm.toFixed(1)} {t.appointments.kmAway}
                      </span>
                    </p>
                  </div>

                  {/* Department Availability Rows */}
                  <div className="divide-y divide-slate-100 border-y border-slate-100">
                    {visibleDepts.map((dept) => {
                      const hasSlots = dept.slotsAvailable > 0;
                      return (
                        <div
                          key={dept.departmentId}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">
                              {t.departments[dept.departmentId]}
                            </p>
                            {hasSlots && dept.timeSlots[0] ? (
                              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                {t.appointments.nextAvailable}:{' '}
                                <span className="font-mono font-medium text-slate-700">
                                  {dept.timeSlots[0]}
                                </span>
                              </p>
                            ) : (
                              <p className="text-xs text-slate-400 mt-0.5">
                                {t.appointments.noSlotsLeft}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <span
                              className={`text-xs sm:text-sm font-semibold tabular-nums ${
                                hasSlots ? 'text-sky-800' : 'text-slate-400'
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
                  <div className="text-xs text-slate-600 min-w-0">
                    {nextSlotTime ? (
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-sky-700 shrink-0" aria-hidden="true" />
                        <span className="truncate font-mono font-semibold text-slate-800 tabular-nums">
                          {nextSlotTime}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-400">{t.appointments.noSlotsLeft}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={totalSlots === 0}
                    onClick={() => openBookingModal(hospital, primaryDept?.departmentId)}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                      totalSlots > 0
                        ? 'bg-sky-700 text-white hover:bg-sky-800'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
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
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <h2 id="booking-modal-title" className="text-lg font-bold text-slate-900">
                  {confirmedBooking
                    ? t.appointments.modal.confirmedTitle
                    : t.appointments.modal.title}
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  {activeHospital.name} · {activeHospital.area}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label={t.appointments.modal.close}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {confirmedBooking ? (
              /* Confirmation State */
              <div className="p-6 space-y-5">
                <div className="bg-sky-50 border border-sky-200 rounded-xl p-5 text-center">
                  <CheckCircle2
                    className="w-9 h-9 text-sky-700 mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <p className="text-xs font-semibold text-sky-800">
                    {t.appointments.modal.digitalToken}
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-slate-900 tabular-nums">
                    {confirmedBooking.tokenId}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    {t.appointments.modal.confirmedSubtitle}
                  </p>
                </div>

                <dl className="divide-y divide-slate-100 border-y border-slate-100 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">{t.appointments.modal.hospital}</dt>
                    <dd className="font-semibold text-slate-900 text-right">
                      {confirmedBooking.hospitalName}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">{t.appointments.modal.department}</dt>
                    <dd className="font-semibold text-slate-900 text-right">
                      {t.departments[confirmedBooking.departmentId]}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">{t.appointments.modal.patient}</dt>
                    <dd className="font-semibold text-slate-900 text-right">
                      {confirmedBooking.patientName} ({confirmedBooking.age} {t.common.years})
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">{t.appointments.modal.phone}</dt>
                    <dd className="font-mono font-semibold text-slate-900 text-right tabular-nums">
                      {confirmedBooking.phone}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">{t.appointments.modal.timeSlot}</dt>
                    <dd className="font-mono font-bold text-sky-800 text-right tabular-nums">
                      {confirmedBooking.timeSlot}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-sky-700 text-white font-semibold text-sm hover:bg-sky-800 transition-colors"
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
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    {t.appointments.modal.department}
                  </label>
                  <select
                    id="modal-department"
                    value={modalDepartment}
                    onChange={(e) => handleDepartmentChangeInModal(e.target.value as DepartmentId)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium text-slate-900 focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none"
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
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    {t.appointments.modal.patientName} <span className="text-red-600">*</span>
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
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      errors.patientName
                        ? 'border-red-600 focus:border-red-600 focus:ring-red-600/20 bg-red-50/30'
                        : 'border-slate-300 focus:border-sky-700 focus:ring-sky-700/20 bg-white'
                    }`}
                  />
                  {errors.patientName && (
                    <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                      {errors.patientName}
                    </p>
                  )}
                </div>

                {/* Age & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label
                      htmlFor="booking-age"
                      className="block text-sm font-semibold text-slate-800 mb-1.5"
                    >
                      {t.appointments.modal.age} <span className="text-red-600">*</span>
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
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        errors.age
                          ? 'border-red-600 focus:border-red-600 focus:ring-red-600/20 bg-red-50/30'
                          : 'border-slate-300 focus:border-sky-700 focus:ring-sky-700/20 bg-white'
                      }`}
                    />
                    {errors.age && (
                      <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                        {errors.age}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="booking-phone"
                      className="block text-sm font-semibold text-slate-800 mb-1.5"
                    >
                      {t.appointments.modal.phone} <span className="text-red-600">*</span>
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
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        errors.phone
                          ? 'border-red-600 focus:border-red-600 focus:ring-red-600/20 bg-red-50/30'
                          : 'border-slate-300 focus:border-sky-700 focus:ring-sky-700/20 bg-white'
                      }`}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Preferred Time Slot */}
                <div>
                  <span className="block text-sm font-semibold text-slate-800 mb-2">
                    {t.appointments.modal.preferredSlot} <span className="text-red-600">*</span>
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
                                ? 'bg-sky-700 text-white border-sky-700'
                                : 'bg-white text-slate-800 border-slate-300 hover:border-sky-600 hover:bg-sky-50'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">{t.appointments.noSlotsLeft}</p>
                  )}
                  {errors.timeSlot && (
                    <p className="mt-1.5 text-xs font-medium text-red-700" role="alert">
                      {errors.timeSlot}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400 hidden sm:inline">
                    {t.common.pressEscHint}
                  </span>
                  <div className="flex items-center gap-2.5 ml-auto">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      {t.appointments.modal.cancel}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 min-h-[44px] rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
                    >
                      {t.appointments.modal.confirmBooking}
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
