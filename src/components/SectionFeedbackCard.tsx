import { useState } from 'react';
import { CheckCircle2, MessageSquarePlus, Send, Star } from 'lucide-react';
import type { FeedbackSection } from '../types/authority';
import type { Language } from '../types/healthcare';

interface SectionFeedbackCardProps {
  section: FeedbackSection;
  language: Language;
  referenceOptions?: string[];
}

interface SectionConfig {
  title: { en: string; hi: string; kn: string };
  subtitle: { en: string; hi: string; kn: string };
  categories: string[];
  referenceLabel: { en: string; hi: string; kn: string };
  referencePlaceholder: { en: string; hi: string; kn: string };
  accentBorder: string;
  accentButton: string;
  accentRing: string;
}

const SECTION_CONFIG: Record<FeedbackSection, SectionConfig> = {
  hospital: {
    title: {
      en: 'Hospital & Doctor Booking Feedback',
      hi: 'अस्पताल और डॉक्टर बुकिंग फ़ीडबैक',
      kn: 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ವೈದ್ಯರ ಬುಕಿಂಗ್ ಪ್ರತಿಕ್ರಿಯೆ',
    },
    subtitle: {
      en: 'Help us keep fee details, PM-JAY/insurance acceptance, and doctor slot timings accurate.',
      hi: 'शुल्क, PM-JAY/बीमा जानकारी और डॉक्टर स्लॉट को सटीक रखने में मदद करें।',
      kn: 'ಶುಲ್ಕ, ವಿಮೆ/PM-JAY ಮಾಹಿತಿ ಮತ್ತು ವೈದ್ಯರ ಸ್ಲಾಟ್‌ಗಳನ್ನು ನಿಖರವಾಗಿಡಲು ಸಹಾಯ ಮಾಡಿ.',
    },
    categories: [
      'Fee / Insurance Accuracy',
      'Budget / Free-Care Clarity',
      'Doctor Slot Availability',
      'Hospital Experience',
    ],
    referenceLabel: {
      en: 'Hospital Name (Optional)',
      hi: 'अस्पताल का नाम (वैकल्पिक)',
      kn: 'ಆಸ್ಪತ್ರೆಯ ಹೆಸರು (ಐಚ್ಛಿಕ)',
    },
    referencePlaceholder: {
      en: 'e.g., Victoria Government Hospital or Kaveri Hospital',
      hi: 'जैसे: विक्टोरिया सरकारी अस्पताल',
      kn: 'ಉದಾ: ಕಾವೇರಿ ಮಲ್ಟಿ-ಸ್ಪೆಷಾಲಿಟಿ ಆಸ್ಪತ್ರೆ',
    },
    accentBorder: 'border-[#CCFBF1] dark:border-[#0D9488]/40',
    accentButton: 'bg-[#0D9488] hover:bg-[#0F766E]',
    accentRing: 'focus:border-[#0D9488] focus:ring-[#0D9488]/20',
  },
  blood: {
    title: {
      en: 'Blood Donation & Distribution Feedback',
      hi: 'रक्तदान और रक्त बैंक फ़ीडबैक',
      kn: 'ರಕ್ತದಾನ ಮತ್ತು ರಕ್ತನಿಧಿ ಪ್ರತಿಕ್ರಿಯೆ',
    },
    subtitle: {
      en: 'Report blood stock accuracy, urgent request coordination, or donor/camp experience.',
      hi: 'रक्त स्टॉक की सटीकता, आपातकालीन मदद या रक्तदान शिविर का अनुभव साझा करें।',
      kn: 'ರಕ್ತದ ಲಭ್ಯತೆ, ತುರ್ತು ಸಹಾಯ ಅಥವಾ ರಕ್ತದಾನ ಶಿಬಿರದ ಅನುಭವವನ್ನು ಹಂಚಿಕೊಳ್ಳಿ.',
    },
    categories: [
      'Blood Stock Accuracy',
      'Urgent Request Help',
      'Donor / Camp Coordination',
      'Unresponsive Donor / Contact Issue',
    ],
    referenceLabel: {
      en: 'Blood Group & City (Optional)',
      hi: 'रक्त समूह और शहर (वैकल्पिक)',
      kn: 'ರಕ್ತದ ಗುಂಪು ಮತ್ತು ನಗರ (ಐಚ್ಛಿಕ)',
    },
    referencePlaceholder: {
      en: 'e.g., O- · Bengaluru',
      hi: 'जैसे: O- · बेंगलुरु',
      kn: 'ಉದಾ: O- · ಬೆಂಗಳೂರು',
    },
    accentBorder: 'border-[#FFE4E6] dark:border-[#F43F5E]/40',
    accentButton: 'bg-[#F43F5E] hover:bg-[#E11D48]',
    accentRing: 'focus:border-[#F43F5E] focus:ring-[#F43F5E]/20',
  },
  ambulance: {
    title: {
      en: 'Ambulance Service Feedback',
      hi: 'एम्बुलेंस सेवा फ़ीडबैक',
      kn: 'ಆಂಬ್ಯುಲೆನ್ಸ್ ಸೇವಾ ಪ್ರತಿಕ್ರಿಯೆ',
    },
    subtitle: {
      en: 'Share feedback on response speed, driver conduct, or 108/112 dispatch accuracy.',
      hi: 'पहुँचने की गति, ड्राइवर व्यवहार या 108/112 डिस्पैच की सटीकता पर फ़ीडबैक दें।',
      kn: 'ಆಗಮನದ ವೇಗ, ಚಾಲಕರ ವರ್ತನೆ ಅಥವಾ 108/112 ಡಿಸ್ಪ್ಯಾಚ್ ನಿಖರತೆ ಬಗ್ಗೆ ತಿಳಿಸಿ.',
    },
    categories: [
      'Response Speed',
      'Driver Behavior',
      'Dispatch / 108-112 Info Accuracy',
      'Vehicle / Equipment Readiness',
    ],
    referenceLabel: {
      en: 'Incident / Unit ID (Optional)',
      hi: 'यूनिट / डिस्पैच आईडी (वैकल्पिक)',
      kn: 'ವಾಹನ / ಡಿಸ್ಪ್ಯಾಚ್ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)',
    },
    referencePlaceholder: {
      en: 'e.g., AMB-104 or EMG-4812',
      hi: 'जैसे: AMB-104 या EMG-4812',
      kn: 'ಉದಾ: AMB-104 ಅಥವಾ EMG-4812',
    },
    accentBorder: 'border-[#FFE4E6] dark:border-[#E11D48]/40',
    accentButton: 'bg-[#E11D48] hover:bg-[#BE123C]',
    accentRing: 'focus:border-[#E11D48] focus:ring-[#E11D48]/20',
  },
};

export default function SectionFeedbackCard({
  section,
  language,
  referenceOptions = [],
}: SectionFeedbackCardProps) {
  const cfg = SECTION_CONFIG[section];
  const [rating, setRating] = useState<number>(5);
  const [category, setCategory] = useState<string>(cfg.categories[0]);
  const [referenceLabel, setReferenceLabel] = useState<string>('');
  const [reporterName, setReporterName] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = comment.trim();
    if (trimmed.length < 5) {
      setError('Please enter at least 5 characters explaining your feedback.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(`/api/feedback/${section}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          category,
          comment: trimmed,
          reporterName: reporterName.trim() || undefined,
          referenceLabel: referenceLabel.trim() || undefined,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; entry?: { id: string }; message?: string };
      if (!response.ok || !data.ok) {
        setError(data.message || 'Could not submit feedback right now.');
        return;
      }
      setSubmittedId(data.entry?.id || 'saved');
      setComment('');
      setReferenceLabel('');
      setReporterName('');
      setRating(5);
    } catch {
      setError('Network error while submitting feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby={`feedback-heading-${section}`}
      className={`mt-8 bg-white dark:bg-[#0F172A] border ${cfg.accentBorder} rounded-xl p-5 sm:p-6`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2
            id={`feedback-heading-${section}`}
            className="text-lg font-bold text-[#0F172A] dark:text-slate-100 flex items-center gap-2"
          >
            <MessageSquarePlus className="w-5 h-5 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span>{cfg.title[language]}</span>
          </h2>
          <p className="text-sm text-[#475569] dark:text-slate-400 mt-0.5">{cfg.subtitle[language]}</p>
        </div>
      </div>

      {submittedId && (
        <div
          role="status"
          className="mt-4 bg-emerald-50 dark:bg-emerald-950/50 border border-[#10B981]/40 rounded-lg px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
            <span>
              Thank you! Your {section} feedback has been logged for verified ApnaCare authorities.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSubmittedId(null)}
            className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline shrink-0"
          >
            Submit another
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Star Rating */}
          <div>
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Rating ({rating}/5)
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="Service rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  aria-pressed={rating === star}
                  className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 flex items-center justify-center transition-colors"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= rating
                        ? 'fill-amber-500 text-amber-500'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Feedback Category */}
          <div>
            <label
              htmlFor={`fb-cat-${section}`}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Topic
            </label>
            <select
              id={`fb-cat-${section}`}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 ${cfg.accentRing}`}
            >
              {cfg.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Optional Reference Field (Hospital / Unit ID / Blood Group) */}
          <div>
            <label
              htmlFor={`fb-ref-${section}`}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {cfg.referenceLabel[language]}
            </label>
            <input
              id={`fb-ref-${section}`}
              type="text"
              list={referenceOptions.length > 0 ? `fb-ref-list-${section}` : undefined}
              value={referenceLabel}
              onChange={(e) => setReferenceLabel(e.target.value)}
              placeholder={cfg.referencePlaceholder[language]}
              className={`w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${cfg.accentRing}`}
            />
            {referenceOptions.length > 0 && (
              <datalist id={`fb-ref-list-${section}`}>
                {referenceOptions.map((opt) => (
                  <option key={opt} value={opt} />
                ))}
              </datalist>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-7">
            <label
              htmlFor={`fb-comment-${section}`}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Details <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
            </label>
            <textarea
              id={`fb-comment-${section}`}
              rows={2}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (error) setError('');
              }}
              placeholder="Share what worked well or flag any incorrect fee, slot, contact, or response issue..."
              className={`w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${cfg.accentRing}`}
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor={`fb-name-${section}`}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Your Name (Optional)
            </label>
            <input
              id={`fb-name-${section}`}
              type="text"
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              placeholder="e.g., Asha R."
              className={`w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${cfg.accentRing}`}
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className={`w-full min-h-[44px] px-4 py-2.5 rounded-lg text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50 ${cfg.accentButton}`}
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{submitting ? 'Sending...' : 'Submit'}</span>
            </button>
          </div>
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
