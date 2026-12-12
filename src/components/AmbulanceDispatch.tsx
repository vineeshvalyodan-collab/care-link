import { useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  Baby,
  CheckCircle2,
  Clock,
  HeartPulse,
  MapPin,
  Navigation,
  Phone,
  ShieldAlert,
  Siren,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import {
  AmbulanceDispatchRecord,
  AmbulanceUnit,
  EmergencyType,
  Hospital,
} from '../types/healthcare';

interface AmbulanceDispatchProps {
  ambulances: AmbulanceUnit[];
  hospitals: Hospital[];
  activeDispatch: AmbulanceDispatchRecord | null;
  onDispatch: (payload: {
    patientName: string;
    phone: string;
    pickupLocation: string;
    destinationHospital: string;
    emergencyType: EmergencyType;
  }) => boolean;
  onMarkArrived: () => void;
  onCancelDispatch: () => void;
  onStartNewRequest: () => void;
  t: TranslationDictionary;
}

const EMERGENCY_TYPES: { id: EmergencyType; icon: typeof HeartPulse }[] = [
  { id: 'cardiac', icon: HeartPulse },
  { id: 'trauma', icon: ShieldAlert },
  { id: 'maternity', icon: Baby },
  { id: 'general', icon: Stethoscope },
];

export default function AmbulanceDispatch({
  ambulances,
  hospitals,
  activeDispatch,
  onDispatch,
  onMarkArrived,
  onCancelDispatch,
  onStartNewRequest,
  t,
}: AmbulanceDispatchProps) {
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupLocation, setPickupLocation] = useState('');
  const [destinationHospital, setDestinationHospital] = useState('nearest');
  const [emergencyType, setEmergencyType] = useState<EmergencyType>('cardiac');
  const [errors, setErrors] = useState<{
    patientName?: string;
    phone?: string;
    pickupLocation?: string;
  }>({});
  const [noUnitsError, setNoUnitsError] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const availableUnitsCount = ambulances.filter((a) => a.status === 'available').length;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    const trimmedName = patientName.trim();
    const cleanedPhone = phone.replace(/\D/g, '');
    const trimmedPickup = pickupLocation.trim();

    if (trimmedName.length < 2) {
      nextErrors.patientName = t.ambulance.errors.nameRequired;
    }
    if (cleanedPhone.length < 10) {
      nextErrors.phone = t.ambulance.errors.phoneInvalid;
    }
    if (trimmedPickup.length < 4) {
      nextErrors.pickupLocation = t.ambulance.errors.pickupRequired;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const resolvedDestination =
      destinationHospital === 'nearest'
        ? t.ambulance.nearestHospitalOption
        : destinationHospital;

    const dispatched = onDispatch({
      patientName: trimmedName,
      phone: phone.trim(),
      pickupLocation: trimmedPickup,
      destinationHospital: resolvedDestination,
      emergencyType,
    });

    if (!dispatched) {
      setNoUnitsError(true);
      return;
    }

    setNoUnitsError(false);
    setErrors({});
    setConfirmingCancel(false);
    setPatientName('');
    setPhone('');
    setPickupLocation('');
  };

  const handleConfirmCancel = () => {
    setConfirmingCancel(false);
    onCancelDispatch();
  };

  const handleMarkArrivedClick = () => {
    setConfirmingCancel(false);
    onMarkArrived();
  };

  return (
    <section aria-labelledby="ambulance-heading" className="space-y-6">
      {/* Header */}
      <div className="max-w-2xl">
        <h1
          id="ambulance-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100"
        >
          {t.ambulance.heading}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[#475569] dark:text-slate-400">{t.ambulance.subheading}</p>
      </div>

      {/* Main 2-column Emergency Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Dispatch Confirmation OR High-Contrast Request Form */}
        <div className="lg:col-span-7 space-y-5">
          {activeDispatch ? (
            <div
              className={`bg-white dark:bg-[#0F172A] border-2 rounded-xl overflow-hidden ${
                activeDispatch.state === 'active'
                  ? 'border-[#E11D48]'
                  : 'border-[#10B981]'
              }`}
            >
              {/* Status Banner Header */}
              <div
                className={`px-6 py-4 flex items-center justify-between gap-4 ${
                  activeDispatch.state === 'active'
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-[#10B981] text-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {activeDispatch.state === 'active' ? (
                    <Siren className="w-6 h-6 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                  )}
                  <h2 className="text-base sm:text-lg font-bold leading-snug">
                    {activeDispatch.state === 'active'
                      ? t.ambulance.dispatchCard.activeHeading
                      : t.ambulance.dispatchCard.arrivedHeading}
                  </h2>
                </div>
                <span className="font-mono text-sm font-bold bg-white/15 px-3 py-1 rounded-md whitespace-nowrap shrink-0 tabular-nums">
                  {activeDispatch.dispatchId}
                </span>
              </div>

              <div className="p-6 space-y-5">
                {/* Key Dispatch Metrics Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t.ambulance.dispatchCard.dispatchId}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] dark:text-slate-100 tabular-nums">
                      {activeDispatch.dispatchId}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t.ambulance.dispatchCard.assignedUnit}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[#E11D48] dark:text-[#FB7185] tabular-nums">
                      {activeDispatch.unitCode} · {activeDispatch.vehicleType}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {t.ambulance.vehicleTypes[activeDispatch.vehicleType].label}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t.ambulance.dispatchCard.estimatedArrival}
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] dark:text-slate-100 tabular-nums">
                      {activeDispatch.state === 'arrived'
                        ? t.ambulance.dispatchCard.arrivedHeading
                        : `${activeDispatch.etaMinutes} ${t.ambulance.etaMinutes}`}
                    </p>
                  </div>
                </div>

                {/* Details Summary */}
                <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <dt className="text-slate-500 dark:text-slate-400">{t.ambulance.dispatchCard.patient}</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-slate-100">
                      {activeDispatch.patientName} ·{' '}
                      <span className="font-mono tabular-nums">{activeDispatch.phone}</span>
                    </dd>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <dt className="text-slate-500 dark:text-slate-400">{t.ambulance.dispatchCard.emergency}</dt>
                    <dd className="font-semibold text-[#E11D48] dark:text-[#FB7185]">
                      {t.ambulance.emergencyTypes[activeDispatch.emergencyType]}
                    </dd>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <dt className="text-slate-500 dark:text-slate-400">{t.ambulance.dispatchCard.pickup}</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-slate-100 sm:text-right">
                      {activeDispatch.pickupLocation}
                    </dd>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <dt className="text-slate-500 dark:text-slate-400">{t.ambulance.dispatchCard.destination}</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-slate-100 sm:text-right">
                      {activeDispatch.destinationHospital}
                    </dd>
                  </div>
                </dl>

                {/* Active Actions vs Arrived Notice */}
                {activeDispatch.state === 'active' ? (
                  <div className="pt-2 space-y-3">
                    {confirmingCancel ? (
                      <div
                        role="alertdialog"
                        aria-labelledby="cancel-dispatch-prompt"
                        className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl p-4 space-y-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle
                            className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <p
                            id="cancel-dispatch-prompt"
                            className="text-sm font-semibold text-amber-950 dark:text-amber-200"
                          >
                            {t.ambulance.dispatchCard.cancelConfirmPrompt}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => setConfirmingCancel(false)}
                            className="px-4 py-2.5 min-h-[44px] rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                          >
                            {t.ambulance.dispatchCard.keepActive}
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirmCancel}
                            className="px-4 py-2.5 min-h-[44px] rounded-lg bg-[#E11D48] text-white text-sm font-semibold hover:bg-[#BE123C]"
                          >
                            {t.ambulance.dispatchCard.confirmCancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={handleMarkArrivedClick}
                          className="min-h-[48px] px-5 py-3 rounded-lg bg-[#10B981] text-white text-sm font-semibold hover:bg-[#059669] transition-colors inline-flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.ambulance.dispatchCard.markArrived}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingCancel(true)}
                          className="min-h-[48px] px-5 py-3 rounded-lg bg-white dark:bg-slate-800 border-2 border-[#FFE4E6] dark:border-[#E11D48]/40 text-[#E11D48] dark:text-[#FB7185] text-sm font-semibold hover:bg-[#FFE4E6]/60 dark:hover:bg-[#E11D48]/15 hover:border-[#E11D48]/50 transition-colors inline-flex items-center justify-center gap-2"
                        >
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.ambulance.dispatchCard.cancelDispatch}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="pt-2 space-y-4">
                    <p className="text-sm text-emerald-950 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-[#10B981]/35 rounded-lg px-4 py-3">
                      {t.ambulance.dispatchCard.arrivedNotice}
                    </p>
                    <button
                      type="button"
                      onClick={onStartNewRequest}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0F172A] dark:bg-slate-700 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors"
                    >
                      {t.ambulance.dispatchCard.newRequestButton}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* High-Contrast Emergency Request Form */
            <div className="bg-white dark:bg-[#0F172A] border-2 border-[#E11D48]/30 dark:border-[#E11D48]/40 rounded-xl overflow-hidden">
              <div className="bg-[#0F172A] dark:bg-[#020617] text-white px-6 py-4 flex items-center gap-3 border-b border-slate-800">
                <Siren className="w-5 h-5 text-[#E11D48] shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-bold">{t.ambulance.formTitle}</h2>
              </div>

              <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
                {noUnitsError && (
                  <div
                    role="alert"
                    className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-lg p-3.5 text-sm font-medium text-amber-950 dark:text-amber-200"
                  >
                    {t.ambulance.noUnitsAvailable}
                  </div>
                )}

                {/* Emergency Type Large Tappable Buttons */}
                <div>
                  <span className="block text-sm font-bold text-[#0F172A] dark:text-slate-100 mb-2">
                    {t.ambulance.emergencyType} <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
                  </span>
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    role="group"
                    aria-label={t.ambulance.emergencyType}
                  >
                    {EMERGENCY_TYPES.map((item) => {
                      const Icon = item.icon;
                      const isSelected = emergencyType === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setEmergencyType(item.id)}
                          aria-pressed={isSelected}
                          className={`min-h-[52px] px-4 py-3 rounded-lg border-2 text-left text-sm font-semibold flex items-center gap-3 transition-colors ${
                            isSelected
                              ? 'bg-[#E11D48] text-white border-[#E11D48]'
                              : 'bg-white dark:bg-slate-800/80 text-[#0F172A] dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-[#E11D48]/50 hover:bg-[#FFE4E6]/40 dark:hover:bg-[#E11D48]/15'
                          }`}
                        >
                          <Icon
                            className={`w-5 h-5 shrink-0 ${
                              isSelected ? 'text-white' : 'text-[#E11D48] dark:text-[#FB7185]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{t.ambulance.emergencyTypes[item.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Patient Name & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="amb-patient-name"
                      className="block text-sm font-bold text-[#0F172A] dark:text-slate-200 mb-1.5"
                    >
                      {t.ambulance.patientName} <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
                    </label>
                    <input
                      id="amb-patient-name"
                      type="text"
                      value={patientName}
                      onChange={(e) => {
                        setPatientName(e.target.value);
                        if (errors.patientName)
                          setErrors((p) => ({ ...p, patientName: undefined }));
                      }}
                      placeholder={t.ambulance.patientNamePlaceholder}
                      aria-invalid={Boolean(errors.patientName)}
                      className={`w-full min-h-[48px] px-4 py-3 rounded-lg border text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        errors.patientName
                          ? 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-[#FFE4E6]/30 dark:bg-[#E11D48]/10'
                          : 'border-slate-300 dark:border-slate-700 focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-white dark:bg-slate-800'
                      }`}
                    />
                    {errors.patientName && (
                      <p className="mt-1 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]" role="alert">
                        {errors.patientName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="amb-phone"
                      className="block text-sm font-bold text-[#0F172A] dark:text-slate-200 mb-1.5"
                    >
                      {t.ambulance.phone} <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
                    </label>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="amb-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                        }}
                        placeholder={t.ambulance.phonePlaceholder}
                        aria-invalid={Boolean(errors.phone)}
                        className={`w-full min-h-[48px] pl-10 pr-4 py-3 rounded-lg border text-sm font-mono text-[#0F172A] dark:text-slate-100 tabular-nums placeholder:font-sans placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                          errors.phone
                            ? 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-[#FFE4E6]/30 dark:bg-[#E11D48]/10'
                            : 'border-slate-300 dark:border-slate-700 focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-white dark:bg-slate-800'
                        }`}
                      />
                    </div>
                    {errors.phone && (
                      <p className="mt-1 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Pickup Location / Landmark */}
                <div>
                  <label
                    htmlFor="amb-pickup"
                    className="block text-sm font-bold text-[#0F172A] dark:text-slate-200 mb-1.5"
                  >
                    {t.ambulance.pickupLocation} <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
                  </label>
                  <div className="relative">
                    <MapPin
                      className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="amb-pickup"
                      type="text"
                      value={pickupLocation}
                      onChange={(e) => {
                        setPickupLocation(e.target.value);
                        if (errors.pickupLocation)
                          setErrors((p) => ({ ...p, pickupLocation: undefined }));
                      }}
                      placeholder={t.ambulance.pickupPlaceholder}
                      aria-invalid={Boolean(errors.pickupLocation)}
                      className={`w-full min-h-[48px] pl-10 pr-4 py-3 rounded-lg border text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        errors.pickupLocation
                          ? 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-[#FFE4E6]/30 dark:bg-[#E11D48]/10'
                          : 'border-slate-300 dark:border-slate-700 focus:border-[#E11D48] focus:ring-[#E11D48]/20 bg-white dark:bg-slate-800'
                      }`}
                    />
                  </div>
                  {errors.pickupLocation && (
                    <p className="mt-1 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]" role="alert">
                      {errors.pickupLocation}
                    </p>
                  )}
                </div>

                {/* Destination Hospital Selector */}
                <div>
                  <label
                    htmlFor="amb-destination"
                    className="block text-sm font-bold text-[#0F172A] dark:text-slate-200 mb-1.5"
                  >
                    {t.ambulance.destinationHospital}
                  </label>
                  <select
                    id="amb-destination"
                    value={destinationHospital}
                    onChange={(e) => setDestinationHospital(e.target.value)}
                    className="w-full min-h-[48px] px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-[#0F172A] dark:text-slate-100 focus:border-[#E11D48] focus:ring-2 focus:ring-[#E11D48]/20 focus:outline-none"
                  >
                    <option value="nearest">{t.ambulance.nearestHospitalOption}</option>
                    {hospitals.map((hospital) => (
                      <option key={hospital.id} value={`${hospital.name}, ${hospital.area}`}>
                        {hospital.name} — {hospital.area}
                      </option>
                    ))}
                  </select>
                </div>

                {/* High-Contrast Dispatch CTA */}
                <button
                  type="submit"
                  disabled={availableUnitsCount === 0}
                  className={`w-full min-h-[54px] px-6 py-3.5 rounded-lg text-base font-bold transition-colors inline-flex items-center justify-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] ${
                    availableUnitsCount > 0
                      ? 'bg-[#E11D48] text-white hover:bg-[#BE123C]'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Siren className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.ambulance.dispatchButton}</span>
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right: Nearby Ambulance Units Fleet */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-slate-100">{t.ambulance.fleetTitle}</h2>
            <span className="text-sm font-semibold text-[#059669] dark:text-[#34D399] tabular-nums">
              {availableUnitsCount} / {ambulances.length} {t.ambulance.statuses.available}
            </span>
          </div>

          <div className="space-y-3">
            {ambulances.map((unit) => {
              const isAvailable = unit.status === 'available';
              const isDispatched = unit.status === 'dispatched';
              const isAssignedHere = activeDispatch?.unitId === unit.id && activeDispatch.state === 'active';

              return (
                <article
                  key={unit.id}
                  className={`bg-white dark:bg-[#0F172A] border rounded-xl p-4 sm:p-5 transition-colors ${
                    isAssignedHere
                      ? 'border-[#E11D48] bg-[#FFE4E6]/35 dark:bg-[#E11D48]/15'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                          isAvailable
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#10B981]'
                            : isDispatched
                              ? 'bg-[#E11D48] text-white'
                              : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        <Ambulance className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-mono text-base font-bold text-[#0F172A] dark:text-slate-100 tabular-nums">
                            {unit.unitCode}
                          </h3>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <span className="font-mono text-xs font-bold text-[#475569] dark:text-slate-400">
                            {t.ambulance.vehicleTypes[unit.vehicleType].short}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-400 mt-0.5">
                          {t.ambulance.vehicleTypes[unit.vehicleType].label}
                        </p>
                      </div>
                    </div>

                    {/* Explicit Status Icon + Text */}
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                          isAvailable
                            ? 'text-[#059669] dark:text-[#34D399]'
                            : isDispatched
                              ? 'text-[#E11D48] dark:text-[#FB7185]'
                              : 'text-amber-800 dark:text-amber-400'
                        }`}
                      >
                        {isAvailable ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" aria-hidden="true" />
                        ) : isDispatched ? (
                          <Siren className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Navigation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{t.ambulance.statuses[unit.status]}</span>
                      </span>
                    </div>
                  </div>

                  {/* Base Area & ETA Row */}
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <span className="text-[#475569] dark:text-slate-400">
                      {t.ambulance.baseAreaLabel}:{' '}
                      <strong className="font-semibold text-[#0F172A] dark:text-slate-200">{unit.baseArea}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#0F172A] dark:text-slate-100 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                      <span>
                        {unit.etaMinutes} {t.ambulance.etaMinutes}
                      </span>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
