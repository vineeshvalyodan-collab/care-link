import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  HeartHandshake,
  Info,
  PlusCircle,
  X,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import {
  BloodGroup,
  BloodRequest,
  BloodUrgency,
  Hospital,
} from '../types/healthcare';

interface BloodDonationProps {
  requests: BloodRequest[];
  hospitals: Hospital[];
  onPledgeUnit: (requestId: string) => void;
  onAddRequest: (
    request: Omit<BloodRequest, 'id' | 'unitsPledged' | 'postedAt'>
  ) => void;
  t: TranslationDictionary;
}

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

type EligibilityAnswer = boolean | null;

export default function BloodDonation({
  requests,
  hospitals,
  onPledgeUnit,
  onAddRequest,
  t,
}: BloodDonationProps) {
  // Post Request Form state
  const [caseLabel, setCaseLabel] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [unitsNeeded, setUnitsNeeded] = useState('2');
  const [hospitalName, setHospitalName] = useState('');
  const [urgency, setUrgency] = useState<BloodUrgency>('critical');
  const [formErrors, setFormErrors] = useState<{
    caseLabel?: string;
    hospitalName?: string;
    unitsNeeded?: string;
  }>({});
  const [showPostedBanner, setShowPostedBanner] = useState(false);

  // Eligibility Modal state
  const [pledgeTargetId, setPledgeTargetId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<[EligibilityAnswer, EligibilityAnswer, EligibilityAnswer]>([
    null,
    null,
    null,
  ]);
  const [showAnswerPrompt, setShowAnswerPrompt] = useState(false);
  const [pledgeStep, setPledgeStep] = useState<'questions' | 'ineligible' | 'confirmed'>('questions');

  const pledgeTarget = requests.find((r) => r.id === pledgeTargetId) ?? null;

  const openEligibilityModal = (requestId: string) => {
    setPledgeTargetId(requestId);
    setAnswers([null, null, null]);
    setShowAnswerPrompt(false);
    setPledgeStep('questions');
  };

  const closeEligibilityModal = () => {
    setPledgeTargetId(null);
    setAnswers([null, null, null]);
    setShowAnswerPrompt(false);
    setPledgeStep('questions');
  };

  useEffect(() => {
    if (!pledgeTargetId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeEligibilityModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pledgeTargetId]);

  const handleAnswerChange = (index: 0 | 1 | 2, value: boolean) => {
    setAnswers((prev) => {
      const next: [EligibilityAnswer, EligibilityAnswer, EligibilityAnswer] = [...prev];
      next[index] = value;
      return next;
    });
    setShowAnswerPrompt(false);
  };

  const handleCheckEligibilityAndPledge = () => {
    if (!pledgeTarget) return;

    if (answers.some((a) => a === null)) {
      setShowAnswerPrompt(true);
      return;
    }

    if (answers.some((a) => a === false)) {
      setPledgeStep('ineligible');
      return;
    }

    onPledgeUnit(pledgeTarget.id);
    setPledgeStep('confirmed');
  };

  const handleSubmitRequest = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof formErrors = {};
    const trimmedCase = caseLabel.trim();
    const trimmedHospital = hospitalName.trim();
    const parsedUnits = Number(unitsNeeded);

    if (trimmedCase.length < 3) {
      nextErrors.caseLabel = t.blood.form.errors.caseRequired;
    }
    if (trimmedHospital.length < 3) {
      nextErrors.hospitalName = t.blood.form.errors.hospitalRequired;
    }
    if (!unitsNeeded || Number.isNaN(parsedUnits) || parsedUnits < 1 || parsedUnits > 10) {
      nextErrors.unitsNeeded = t.blood.form.errors.unitsInvalid;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    const matchedHospital = hospitals.find(
      (h) => h.name.toLowerCase() === trimmedHospital.toLowerCase()
    );

    onAddRequest({
      caseLabel: trimmedCase,
      bloodGroup,
      unitsNeeded: parsedUnits,
      hospitalName: trimmedHospital,
      area: matchedHospital?.area ?? 'Bengaluru',
      urgency,
    });

    setCaseLabel('');
    setHospitalName('');
    setUnitsNeeded('2');
    setUrgency('critical');
    setFormErrors({});
    setShowPostedBanner(true);
  };

  const questionsList = [
    t.blood.eligibility.q1,
    t.blood.eligibility.q2,
    t.blood.eligibility.q3,
  ];

  return (
    <section aria-labelledby="blood-heading" className="space-y-6">
      {/* Header */}
      <div className="max-w-2xl">
        <h1
          id="blood-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
        >
          {t.blood.heading}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600">{t.blood.subheading}</p>
      </div>

      {/* Confirmation Banner after posting a new blood request */}
      {showPostedBanner && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{t.blood.requestPostedBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowPostedBanner(false)}
            aria-label={t.blood.eligibility.close}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-800 hover:bg-emerald-100 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Urgent Blood Requests */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-900">{t.blood.activeRequestsTitle}</h2>
            <span className="text-sm font-medium text-slate-500 tabular-nums">
              {requests.length}
            </span>
          </div>

          <div className="space-y-4">
            {requests.map((req) => {
              const isCritical = req.urgency === 'critical';
              const isFulfilled = req.unitsPledged >= req.unitsNeeded;
              const pct = Math.min(100, Math.round((req.unitsPledged / req.unitsNeeded) * 100));

              return (
                <article
                  key={req.id}
                  className={`bg-white border rounded-xl p-5 space-y-4 ${
                    isCritical ? 'border-rose-200' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* Prominent Blood Group Tile */}
                    <div
                      aria-label={`Blood group ${req.bloodGroup}`}
                      className={`w-14 h-14 rounded-xl flex items-center justify-center font-mono text-xl font-bold shrink-0 ${
                        isCritical
                          ? 'bg-rose-700 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {req.bloodGroup}
                    </div>

                    <div className="min-w-0 flex-1">
                      {/* Urgency Level Row (Icon + Explicit Text) */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold">
                        <span
                          className={`inline-flex items-center gap-1.5 ${
                            isCritical ? 'text-rose-700' : 'text-amber-700'
                          }`}
                        >
                          {isCritical ? (
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {isCritical ? t.blood.criticalUrgency : t.blood.scheduledUrgency}
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-500 font-normal">
                          {req.postedAt === 'just_now' ? t.blood.postedJustNow : req.postedAt}
                        </span>
                      </div>

                      <h3 className="mt-1 text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {req.caseLabel}
                      </h3>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {req.hospitalName}
                        <span aria-hidden="true" className="mx-1.5 text-slate-400">
                          ·
                        </span>
                        <span>{req.area}</span>
                      </p>
                    </div>
                  </div>

                  {/* Units Progress & Action */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">
                          {t.blood.unitsPledgedLabel} / {t.blood.unitsNeededLabel}
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {req.unitsPledged} / {req.unitsNeeded} {t.common.units}
                        </span>
                      </div>
                      <div
                        className="h-2 w-full bg-slate-100 rounded-full overflow-hidden"
                        role="progressbar"
                        aria-valuenow={req.unitsPledged}
                        aria-valuemin={0}
                        aria-valuemax={req.unitsNeeded}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            isFulfilled
                              ? 'bg-emerald-600'
                              : isCritical
                                ? 'bg-rose-700'
                                : 'bg-amber-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isFulfilled}
                      onClick={() => openEligibilityModal(req.id)}
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 ${
                        isFulfilled
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                          : isCritical
                            ? 'bg-rose-700 text-white hover:bg-rose-800'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isFulfilled ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.blood.fulfilledLabel}</span>
                        </>
                      ) : (
                        <>
                          <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.blood.pledgeButton}</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Right: Post Urgent Blood Request Form */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
            <Droplets className="w-5 h-5 text-rose-700 shrink-0" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">{t.blood.postRequestTitle}</h2>
          </div>

          <form onSubmit={handleSubmitRequest} noValidate className="mt-5 space-y-4">
            {/* Case Label */}
            <div>
              <label
                htmlFor="blood-case-label"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                {t.blood.form.caseLabel} <span className="text-rose-700">*</span>
              </label>
              <input
                id="blood-case-label"
                type="text"
                value={caseLabel}
                onChange={(e) => {
                  setCaseLabel(e.target.value);
                  if (formErrors.caseLabel) setFormErrors((p) => ({ ...p, caseLabel: undefined }));
                }}
                placeholder={t.blood.form.casePlaceholder}
                aria-invalid={Boolean(formErrors.caseLabel)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  formErrors.caseLabel
                    ? 'border-red-600 focus:border-red-600 focus:ring-red-600/20 bg-red-50/30'
                    : 'border-slate-300 focus:border-rose-700 focus:ring-rose-700/20 bg-white'
                }`}
              />
              {formErrors.caseLabel && (
                <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                  {formErrors.caseLabel}
                </p>
              )}
            </div>

            {/* Blood Group Selector Grid */}
            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-2">
                {t.blood.form.bloodGroup} <span className="text-rose-700">*</span>
              </span>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label={t.blood.form.bloodGroup}>
                {BLOOD_GROUPS.map((group) => {
                  const isSelected = bloodGroup === group;
                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() => setBloodGroup(group)}
                      aria-pressed={isSelected}
                      className={`min-h-[44px] rounded-lg border font-mono text-sm font-bold transition-colors ${
                        isSelected
                          ? 'bg-rose-700 text-white border-rose-700'
                          : 'bg-white text-slate-800 border-slate-300 hover:border-rose-500 hover:bg-rose-50'
                      }`}
                    >
                      {group}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Units Needed & Hospital Name */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label
                  htmlFor="blood-units"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  {t.blood.form.unitsNeeded} <span className="text-rose-700">*</span>
                </label>
                <input
                  id="blood-units"
                  type="number"
                  min={1}
                  max={10}
                  value={unitsNeeded}
                  onChange={(e) => {
                    setUnitsNeeded(e.target.value);
                    if (formErrors.unitsNeeded)
                      setFormErrors((p) => ({ ...p, unitsNeeded: undefined }));
                  }}
                  aria-invalid={Boolean(formErrors.unitsNeeded)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm font-mono text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                    formErrors.unitsNeeded
                      ? 'border-red-600 focus:border-red-600 focus:ring-red-600/20 bg-red-50/30'
                      : 'border-slate-300 focus:border-rose-700 focus:ring-rose-700/20 bg-white'
                  }`}
                />
                {formErrors.unitsNeeded && (
                  <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                    {formErrors.unitsNeeded}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="blood-hospital"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  {t.blood.form.hospitalName} <span className="text-rose-700">*</span>
                </label>
                <input
                  id="blood-hospital"
                  type="text"
                  list="sevacare-hospitals-list"
                  value={hospitalName}
                  onChange={(e) => {
                    setHospitalName(e.target.value);
                    if (formErrors.hospitalName)
                      setFormErrors((p) => ({ ...p, hospitalName: undefined }));
                  }}
                  placeholder={t.blood.form.hospitalPlaceholder}
                  aria-invalid={Boolean(formErrors.hospitalName)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    formErrors.hospitalName
                      ? 'border-red-600 focus:border-red-600 focus:ring-red-600/20 bg-red-50/30'
                      : 'border-slate-300 focus:border-rose-700 focus:ring-rose-700/20 bg-white'
                  }`}
                />
                <datalist id="sevacare-hospitals-list">
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.name} />
                  ))}
                </datalist>
                {formErrors.hospitalName && (
                  <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                    {formErrors.hospitalName}
                  </p>
                )}
              </div>
            </div>

            {/* Urgency Selector */}
            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-2">
                {t.blood.form.urgencyLevel}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setUrgency('critical')}
                  aria-pressed={urgency === 'critical'}
                  className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    urgency === 'critical'
                      ? 'bg-rose-50 border-rose-700 text-rose-900'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                  <span>{t.blood.criticalUrgency}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency('scheduled')}
                  aria-pressed={urgency === 'scheduled'}
                  className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    urgency === 'scheduled'
                      ? 'bg-amber-50 border-amber-600 text-amber-900'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Clock className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>{t.blood.scheduledUrgency}</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800 transition-colors inline-flex items-center justify-center gap-2"
            >
              <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.blood.form.submitButton}</span>
            </button>
          </form>
        </aside>
      </div>

      {/* 3-Question Donor Eligibility Check Modal */}
      {pledgeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eligibility-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEligibilityModal();
          }}
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <h2 id="eligibility-modal-title" className="text-lg font-bold text-slate-900">
                  {pledgeStep === 'confirmed'
                    ? t.blood.eligibility.pledgeSuccessTitle
                    : pledgeStep === 'ineligible'
                      ? t.blood.eligibility.notEligibleTitle
                      : t.blood.eligibility.title}
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  <span className="font-mono font-bold text-rose-700">{pledgeTarget.bloodGroup}</span>
                  <span aria-hidden="true" className="mx-1.5 text-slate-400">
                    ·
                  </span>
                  <span>{pledgeTarget.hospitalName}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={closeEligibilityModal}
                aria-label={t.blood.eligibility.close}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {pledgeStep === 'questions' && (
              <div className="p-6 space-y-5">
                <p className="text-sm text-slate-600">{t.blood.eligibility.subtitle}</p>

                <div className="space-y-4">
                  {questionsList.map((question, idx) => {
                    const qIndex = idx as 0 | 1 | 2;
                    const currentVal = answers[qIndex];
                    return (
                      <div
                        key={qIndex}
                        className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0 space-y-2.5"
                      >
                        <p className="text-sm font-semibold text-slate-900">
                          {idx + 1}. {question}
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleAnswerChange(qIndex, true)}
                            aria-pressed={currentVal === true}
                            className={`min-h-[44px] rounded-lg border text-sm font-semibold transition-colors ${
                              currentVal === true
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {t.blood.eligibility.yes}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAnswerChange(qIndex, false)}
                            aria-pressed={currentVal === false}
                            className={`min-h-[44px] rounded-lg border text-sm font-semibold transition-colors ${
                              currentVal === false
                                ? 'bg-amber-700 text-white border-amber-700'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {t.blood.eligibility.no}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {showAnswerPrompt && (
                  <p className="text-xs font-semibold text-red-700" role="alert">
                    {t.blood.eligibility.answerAllPrompt}
                  </p>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400 hidden sm:inline">
                    {t.common.pressEscHint}
                  </span>
                  <div className="flex items-center gap-2.5 ml-auto">
                    <button
                      type="button"
                      onClick={closeEligibilityModal}
                      className="px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {t.blood.eligibility.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={handleCheckEligibilityAndPledge}
                      className="px-5 py-2.5 min-h-[44px] rounded-lg bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800 transition-colors"
                    >
                      {t.blood.eligibility.confirmPledge}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {pledgeStep === 'ineligible' && (
              <div className="p-6 space-y-5">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-base">
                    <Info className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                    <span>{t.blood.eligibility.notEligibleTitle}</span>
                  </div>
                  <p className="text-sm text-amber-950/90 leading-relaxed">
                    {t.blood.eligibility.notEligibleGuidance}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPledgeStep('questions')}
                    className="px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {t.blood.eligibility.reviewAnswers}
                  </button>
                  <button
                    type="button"
                    onClick={closeEligibilityModal}
                    className="px-5 py-2.5 min-h-[44px] rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                  >
                    {t.blood.eligibility.close}
                  </button>
                </div>
              </div>
            )}

            {pledgeStep === 'confirmed' && (
              <div className="p-6 space-y-5">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center space-y-2">
                  <CheckCircle2
                    className="w-10 h-10 text-emerald-700 mx-auto"
                    aria-hidden="true"
                  />
                  <h3 className="text-lg font-bold text-slate-900">
                    {t.blood.eligibility.pledgeSuccessTitle}
                  </h3>
                  <p className="text-sm text-slate-700">
                    {t.blood.eligibility.pledgeSuccessMessage}
                  </p>
                  <p className="text-xs text-slate-600 pt-1">
                    {t.blood.eligibility.hospitalContactNote}
                  </p>
                </div>

                <div className="text-sm bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1">
                  <p className="font-bold text-slate-900">{pledgeTarget.caseLabel}</p>
                  <p className="text-slate-600">
                    {pledgeTarget.hospitalName} · {pledgeTarget.area}
                  </p>
                  <p className="font-mono text-xs font-semibold text-emerald-800 pt-1 tabular-nums">
                    {pledgeTarget.unitsPledged} / {pledgeTarget.unitsNeeded} {t.blood.unitsProgress}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeEligibilityModal}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
                >
                  {t.blood.eligibility.done}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
