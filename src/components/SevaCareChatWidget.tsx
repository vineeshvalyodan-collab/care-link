import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Droplets,
  HeartHandshake,
  Loader2,
  MessageSquareHeart,
  Phone,
  RefreshCw,
  Send,
  Siren,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ChatApiResponse,
  ChatBloodStockCard,
  ChatBookingConfirmationCard,
  ChatDoctorSlot,
  ChatEmergencyCard,
  ChatHistoryItem,
  ChatHospitalCard,
  ChatRichPayload,
} from '../types/chat';
import type { Language } from '../types/healthcare';

interface SevaCareChatWidgetProps {
  language: Language;
  onChatBookingConfirmed?: (booking: ChatBookingConfirmationCard) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  cards?: ChatRichPayload;
  isError?: boolean;
  isRateLimited?: boolean;
  retryPayload?: {
    message?: string;
    directAction?: { type: string; payload?: Record<string, unknown> };
  };
  quickFollowUps?: Array<{
    label: string;
    action: { type: string; payload?: Record<string, unknown> };
  }>;
}

const CLIENT_CACHE_TTL_MS = 60_000;
const clientQueryCache = new Map<string, { expiresAt: number; data: ChatApiResponse }>();

function getClientCache(key: string): ChatApiResponse | null {
  const hit = clientQueryCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    clientQueryCache.delete(key);
    return null;
  }
  return hit.data;
}

function setClientCache(key: string, data: ChatApiResponse): void {
  if (clientQueryCache.size > 50) {
    const first = clientQueryCache.keys().next().value;
    if (first) clientQueryCache.delete(first);
  }
  clientQueryCache.set(key, { expiresAt: Date.now() + CLIENT_CACHE_TTL_MS, data });
}

interface PendingSlotBooking {
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  slot: ChatDoctorSlot;
}

export default function SevaCareChatWidget({
  language,
  onChatBookingConfirmed,
}: SevaCareChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [chatLang, setChatLang] = useState<'en' | 'hi'>(language === 'hi' ? 'hi' : 'en');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Inline slot booking state (zero-LLM direct confirmation)
  const [pendingBooking, setPendingBooking] = useState<PendingSlotBooking | null>(null);
  const [bookingName, setBookingName] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingError, setBookingError] = useState('');

  // Inline emergency pickup form state (zero-LLM direct dispatch)
  const [emergencyPickup, setEmergencyPickup] = useState('');
  const [emergencyCondition, setEmergencyCondition] = useState('');

  // Chat filter panel state (Budget, Slots, Health Insurance — zero-LLM direct action)
  const [showFilters, setShowFilters] = useState(false);
  const [filterBudget, setFilterBudget] = useState<'any' | 'free' | 'under_500' | 'under_1000'>('any');
  const [filterSlotWindow, setFilterSlotWindow] = useState<'any' | 'morning' | 'afternoon' | 'evening'>('any');
  const [filterInsurance, setFilterInsurance] = useState<string>('any');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastSentAtRef = useRef<number>(0);

  const activeFilterCount =
    (filterBudget !== 'any' ? 1 : 0) +
    (filterSlotWindow !== 'any' ? 1 : 0) +
    (filterInsurance !== 'any' ? 1 : 0);

  const handleClearChat = () => {
    setMessages([]);
    setPendingBooking(null);
    setBookingName('');
    setBookingPhone('');
    setBookingError('');
    setEmergencyPickup('');
    setEmergencyCondition('');
    setInputValue('');
  };

  const handleResetFilters = () => {
    setFilterBudget('any');
    setFilterSlotWindow('any');
    setFilterInsurance('any');
  };

  // Sync widget language when navbar switches between English and Hindi
  useEffect(() => {
    if (language === 'hi') setChatLang('hi');
    else if (language === 'en') setChatLang('en');
  }, [language]);

  // Close widget on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, pendingBooking, isLoading, isOpen]);

  const ui =
    chatLang === 'hi'
      ? {
          launcher: 'अपनाकेयर सहायता',
          title: 'अपनाकेयर AI सहायक',
          subtitle: 'एम्बुलेंस · किफ़ायती अस्पताल · रक्त बैंक',
          welcome:
            'नमस्ते! मैं अपनाकेयर सहायक हूँ। नीचे दिए गए बटन चुनें या अपना प्रश्न लिखें (जैसे: "बेंगलुरु में मुफ़्त या PM-JAY अस्पताल दिखाएं")।',
          placeholder: 'अस्पताल, स्लॉट, रक्त या मदद पूछें...',
          send: 'भेजें',
          retry: 'फिर प्रयास करें',
          close: 'बंद करें',
          thinking: 'जांच हो रही है...',
          chipEmergency: '🚑 आपातकालीन एम्बुलेंस',
          chipHospital: '🏥 अस्पताल खोजें (बजट व बीमा)',
          chipDoctor: '👨‍⚕️ डॉक्टर स्लॉट बुक करें',
          chipBlood: '🩸 रक्त चाहिए / रक्तदान',
          call108: '108 कॉल करें',
          call112: '112 कॉल करें',
          pickupPlaceholder: 'पिकअप स्थान / लैंडमार्क दर्ज करें',
          conditionPlaceholder: 'स्थिति (जैसे: सीने में दर्द, दुर्घटना)',
          dispatchNow: 'तुरंत एम्बुलेंस भेजें',
          patientName: 'मरीज़ का नाम',
          phone: '10 अंकों का मोबाइल नंबर',
          confirmSlot: 'स्लॉट पक्का करें',
          cancel: 'रद्द करें',
          reserveUnit: 'यूनिट रिज़र्व करें',
          alertDonors: 'रक्तदाताओं को अलर्ट भेजें',
          reservedBadge: 'रिज़र्व हो गया',
          availableUnits: 'यूनिट उपलब्ध',
          noStock: 'स्टॉक उपलब्ध नहीं (0)',
          clearChat: 'चैट साफ़ करें',
          filtersButton: 'फ़िल्टर',
          budgetLabel: 'बजट',
          budgetAny: 'कोई भी बजट',
          budgetFree: 'मुफ़्त / सरकारी (₹0)',
          budget500: '₹500 से कम',
          budget1000: '₹1,000 से कम',
          slotsLabel: 'डॉक्टर स्लॉट',
          slotAny: 'कोई भी उपलब्ध स्लॉट',
          slotMorning: 'सुबह (12 बजे से पहले)',
          slotAfternoon: 'दोपहर (12 – 4 बजे)',
          slotEvening: 'शाम (4 बजे के बाद)',
          insuranceLabel: 'स्वास्थ्य बीमा',
          insuranceAny: 'कोई भी बीमा / योजना',
          insuranceUninsured: 'बिना बीमा / मुफ़्त',
          applyFilters: 'फ़िल्टर लागू करें',
          resetFilters: 'रीसेट',
        }
      : {
          launcher: 'ApnaCare AI',
          title: 'ApnaCare Assistant',
          subtitle: 'Ambulance · Affordable Hospitals · Blood Bank',
          welcome:
            'Hello! I can help you find emergency ambulances, free/PM-JAY/budget hospitals, live doctor slots, and blood banks. Choose a quick option below or type your need.',
          placeholder: 'Ask for hospitals, PM-JAY, slots, blood...',
          send: 'Send',
          retry: 'Retry',
          close: 'Close',
          thinking: 'Checking live details...',
          chipEmergency: '🚑 Emergency Ambulance',
          chipHospital: '🏥 Find Hospital (Budget & Insurance)',
          chipDoctor: '👨‍⚕️ Book Doctor Slot',
          chipBlood: '🩸 Need / Donate Blood',
          call108: 'Call 108',
          call112: 'Call 112',
          pickupPlaceholder: 'Enter pickup address or landmark',
          conditionPlaceholder: 'Condition (e.g., chest pain, accident)',
          dispatchNow: 'Dispatch Ambulance Now',
          patientName: 'Patient Name',
          phone: '10-digit mobile number',
          confirmSlot: 'Confirm Slot',
          cancel: 'Cancel',
          reserveUnit: 'Reserve Unit',
          alertDonors: 'Alert Voluntary Donors',
          reservedBadge: 'Reserved',
          availableUnits: 'units available',
          noStock: 'Out of stock (0)',
          clearChat: 'Clear Chat',
          filtersButton: 'Filters',
          budgetLabel: 'Budget',
          budgetAny: 'Any Budget',
          budgetFree: 'Free / Govt (₹0)',
          budget500: 'Under ₹500',
          budget1000: 'Under ₹1,000',
          slotsLabel: 'Doctor Slots',
          slotAny: 'Any Available Slot',
          slotMorning: 'Morning (Before 12 PM)',
          slotAfternoon: 'Afternoon (12 – 4 PM)',
          slotEvening: 'Evening (After 4 PM)',
          insuranceLabel: 'Health Insurance',
          insuranceAny: 'Any Insurance / Scheme',
          insuranceUninsured: 'Uninsured / Free',
          applyFilters: 'Apply Filters',
          resetFilters: 'Reset',
        };

  const buildRecentHistory = (list: ChatMessage[]): ChatHistoryItem[] => {
    // Strictly send only the last 6 messages (3 user + 3 assistant turns) to save TPM
    return list
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));
  };

  const callChatEndpoint = async (params: {
    userDisplayText?: string;
    message?: string;
    directAction?: { type: string; payload?: Record<string, unknown> };
  }) => {
    if (isLoading) return;

    // 400ms client-side debounce guard against accidental double submissions
    const now = Date.now();
    if (!params.directAction && now - lastSentAtRef.current < 400) {
      return;
    }
    lastSentAtRef.current = now;

    const currentHistory = buildRecentHistory(messages);

    if (params.userDisplayText) {
      setMessages((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}-${Math.random()}`,
          role: 'user',
          text: params.userDisplayText!,
        },
      ]);
    }

    // 60-second client cache for identical standalone natural-language search queries
    const canUseClientCache =
      Boolean(params.message) && !params.directAction && currentHistory.length === 0;
    const cacheKey = canUseClientCache
      ? `${chatLang}:${params.message!.trim().toLowerCase()}`
      : '';

    if (cacheKey) {
      const cached = getClientCache(cacheKey);
      if (cached) {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}-${Math.random()}`,
            role: 'model',
            text: cached.reply,
            cards: cached.cards,
          },
        ]);
        return;
      }
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/sevacare-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: params.message,
          history: currentHistory,
          language: chatLang,
          directAction: params.directAction,
        }),
      });

      const data = (await response.json()) as ChatApiResponse;

      if (!response.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'model',
            text:
              data.reply ||
              (response.status === 429
                ? 'Free-tier AI limit reached briefly. Please wait a few seconds and retry.'
                : 'Unable to reach ApnaCare Assistant right now. Please try again.'),
            isError: true,
            isRateLimited: response.status === 429,
            retryPayload: {
              message: params.message,
              directAction: params.directAction,
            },
          },
        ]);
        return;
      }

      if (
        cacheKey &&
        !data.cards?.bookingConfirmation &&
        !data.cards?.emergencyCard &&
        !data.cards?.donorAlertCard
      ) {
        setClientCache(cacheKey, data);
      }

      if (data.cards?.bookingConfirmation && onChatBookingConfirmed) {
        onChatBookingConfirmed(data.cards.bookingConfirmation);
      }

      // If a slot was booked directly, mark that slot unavailable in prior hospital cards
      if (data.cards?.bookingConfirmation) {
        const booked = data.cards.bookingConfirmation;
        setMessages((prev) => [
          ...prev.map((msg) => {
            if (!msg.cards?.hospitalCards) return msg;
            return {
              ...msg,
              cards: {
                ...msg.cards,
                hospitalCards: msg.cards.hospitalCards.map((h) =>
                  h.hospitalId === booked.hospitalId
                    ? {
                        ...h,
                        slots: h.slots.map((s) =>
                          s.time === booked.slotTime ? { ...s, available: false } : s
                        ),
                      }
                    : h
                ),
              },
            };
          }),
          {
            id: `m-${Date.now()}-${Math.random()}`,
            role: 'model',
            text: data.reply,
            cards: data.cards,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}-${Math.random()}`,
            role: 'model',
            text: data.reply,
            cards: data.cards,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'model',
          text:
            chatLang === 'hi'
              ? 'नेटवर्क त्रुटि हुई। कृपया दोबारा प्रयास करें।'
              : 'Network error while contacting ApnaCare Assistant. Please tap Retry.',
          isError: true,
          retryPayload: {
            message: params.message,
            directAction: params.directAction,
          },
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendText = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading) return;
    setInputValue('');
    void callChatEndpoint({
      userDisplayText: trimmed,
      message: trimmed,
    });
  };

  // Quick-Action Chip Handlers (Zero-LLM Bypasses where possible!)
  const handleQuickEmergency = () => {
    void callChatEndpoint({
      userDisplayText: ui.chipEmergency,
      directAction: { type: 'emergency_trigger', payload: {} },
    });
  };

  const handleQuickHospitalBudget = () => {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: ui.chipHospital },
      {
        id: `m-${Date.now() + 1}`,
        role: 'model',
        text:
          chatLang === 'hi'
            ? 'आप किस प्रकार का अस्पताल खोज रहे हैं? नीचे एक त्वरित विकल्प चुनें या शहर, विभाग, बीमा (PM-JAY / ESIC) और बजट लिखें।'
            : 'Choose a quick budget/insurance option below, or type your city, specialty, insurance (PM-JAY / ESIC / private), and budget:',
        quickFollowUps: [
          {
            label: chatLang === 'hi' ? 'मुफ़्त / सरकारी / PM-JAY अस्पताल' : 'Free / Govt / PM-JAY Hospitals',
            action: {
              type: 'search_hospitals',
              payload: { free_or_govt_only: true, max_budget: 0 },
            },
          },
          {
            label: chatLang === 'hi' ? '₹500 से कम (किफ़ायती)' : 'Affordable (Under ₹500)',
            action: {
              type: 'search_hospitals',
              payload: { max_budget: 500 },
            },
          },
          {
            label: chatLang === 'hi' ? 'हृदय रोग (Cardiology)' : 'Cardiology (Govt & PM-JAY)',
            action: {
              type: 'search_hospitals',
              payload: { specialty: 'Cardiology', insurance_provider: 'PM-JAY' },
            },
          },
        ],
      },
    ]);
  };

  const handleQuickDoctorSlots = () => {
    void callChatEndpoint({
      userDisplayText: ui.chipDoctor,
      directAction: {
        type: 'search_hospitals',
        payload: { location: 'Bengaluru' },
      },
    });
  };

  const handleQuickBlood = () => {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: ui.chipBlood },
      {
        id: `m-${Date.now() + 1}`,
        role: 'model',
        text:
          chatLang === 'hi'
            ? 'क्या आपको रक्त चाहिए या आप रक्तदान करना चाहते हैं? नीचे चुनें या रक्त समूह, घटक (Whole Blood/Platelets) और शहर लिखें।'
            : 'Do you need blood or want to donate? Pick a quick check below, or type blood group, component (Whole Blood/Platelets/Plasma), units, and city:',
        quickFollowUps: [
          {
            label: 'Check O+ Whole Blood',
            action: {
              type: 'search_blood_stock',
              payload: { blood_group: 'O+', component: 'Whole Blood', location: 'Bengaluru', units: 1 },
            },
          },
          {
            label: 'Check AB- Urgent Stock',
            action: {
              type: 'search_blood_stock',
              payload: { blood_group: 'AB-', component: 'Whole Blood', location: 'Bengaluru', units: 1 },
            },
          },
          {
            label: chatLang === 'hi' ? 'रक्तदान शिविर खोजें (90-दिन जांच)' : 'Donate Blood (Find Camps)',
            action: {
              type: 'register_or_find_blood_camp',
              payload: { location: 'Bengaluru', last_donation_date: 'never' },
            },
          },
        ],
      },
    ]);
  };

  const handleDirectEmergencyDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    const loc = emergencyPickup.trim();
    if (loc.length < 3) return;
    const cond = emergencyCondition.trim() || 'Urgent Medical Emergency';
    setEmergencyPickup('');
    setEmergencyCondition('');
    void callChatEndpoint({
      userDisplayText: `${cond} — ${loc}`,
      directAction: {
        type: 'dispatch_ambulance',
        payload: { location: loc, emergency_type: cond },
      },
    });
  };

  const handleSelectSlotPill = (hospital: ChatHospitalCard, slot: ChatDoctorSlot) => {
    if (!slot.available) return;
    setPendingBooking({
      hospitalId: hospital.hospitalId,
      hospitalName: hospital.hospitalName,
      doctorId: hospital.doctorId,
      doctorName: hospital.doctorName,
      slot,
    });
    setBookingError('');
  };

  const handleConfirmDirectBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBooking) return;
    const trimmedName = bookingName.trim();
    const cleanedPhone = bookingPhone.replace(/\D/g, '');
    if (trimmedName.length < 2) {
      setBookingError(
        chatLang === 'hi' ? 'कृपया मरीज़ का नाम दर्ज करें।' : 'Please enter patient name.'
      );
      return;
    }
    if (cleanedPhone.length < 10) {
      setBookingError(
        chatLang === 'hi'
          ? 'कृपया 10 अंकों का मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid 10-digit phone number.'
      );
      return;
    }

    const target = pendingBooking;
    setPendingBooking(null);
    setBookingName('');
    setBookingPhone('');
    setBookingError('');

    void callChatEndpoint({
      userDisplayText: `${target.slot.time} — ${target.hospitalName}`,
      directAction: {
        type: 'book_appointment',
        payload: {
          hospital_id: target.hospitalId,
          doctor_id: target.doctorId,
          slot_id: target.slot.slotId,
          patient_name: trimmedName,
          phone: bookingPhone.trim(),
        },
      },
    });
  };

  const renderEmergencyCard = (card: ChatEmergencyCard) => (
    <div className="mt-2.5 bg-[#FFE4E6]/50 dark:bg-[#E11D48]/15 border-2 border-[#E11D48] rounded-xl overflow-hidden text-[#0F172A] dark:text-slate-100">
      <div className="bg-[#E11D48] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-xs sm:text-sm">
          <Siren className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {card.status === 'dispatched'
              ? `${card.unitCode} · ${card.etaMinutes} min ETA`
              : 'Emergency Help Active'}
          </span>
        </div>
        <span className="font-mono text-[11px] bg-white/15 px-2 py-0.5 rounded tabular-nums">
          {card.dispatchId}
        </span>
      </div>

      <div className="p-3.5 space-y-3 text-xs sm:text-sm">
        {/* One-tap 108 / 112 Call Links */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href="tel:108"
            className="min-h-[42px] px-3 py-2 rounded-lg bg-[#E11D48] text-white font-bold text-center flex items-center justify-center gap-1.5 hover:bg-[#BE123C] transition-colors"
          >
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{ui.call108}</span>
          </a>
          <a
            href="tel:112"
            className="min-h-[42px] px-3 py-2 rounded-lg bg-[#0F172A] dark:bg-slate-800 text-white font-bold text-center flex items-center justify-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
          >
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{ui.call112}</span>
          </a>
        </div>

        {card.status === 'dispatched' ? (
          <div className="space-y-1.5 bg-white dark:bg-[#0F172A] border border-[#E11D48]/30 dark:border-[#E11D48]/40 rounded-lg p-3">
            <p className="font-bold text-[#0F172A] dark:text-slate-100">
              {card.vehicleType} ({card.unitCode})
            </p>
            <p className="text-[#475569] dark:text-slate-400">
              Pickup: <strong className="font-semibold text-[#0F172A] dark:text-slate-100">{card.location}</strong>
            </p>
            <p className="text-[#475569] dark:text-slate-400">
              Condition: <strong className="font-semibold text-[#E11D48] dark:text-[#FB7185]">{card.emergencyType}</strong>
            </p>
            <p className="text-[#475569] dark:text-slate-400">
              Driver: <strong className="font-semibold text-[#0F172A] dark:text-slate-100">{card.driverName}</strong> ·{' '}
              <a
                href={`tel:${card.driverContact.replace(/\s+/g, '')}`}
                className="font-mono font-bold text-[#0D9488] dark:text-[#5EEAD4] underline"
              >
                {card.driverContact}
              </a>
            </p>
          </div>
        ) : (
          <form onSubmit={handleDirectEmergencyDispatch} className="space-y-2">
            <input
              type="text"
              value={emergencyPickup}
              onChange={(e) => setEmergencyPickup(e.target.value)}
              placeholder={ui.pickupPlaceholder}
              required
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#E11D48]/40 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#475569] dark:placeholder:text-slate-400 focus:outline-none focus:border-[#E11D48]"
            />
            <input
              type="text"
              value={emergencyCondition}
              onChange={(e) => setEmergencyCondition(e.target.value)}
              placeholder={ui.conditionPlaceholder}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#E11D48]/40 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#475569] dark:placeholder:text-slate-400 focus:outline-none focus:border-[#E11D48]"
            />
            <button
              type="submit"
              disabled={isLoading || emergencyPickup.trim().length < 3}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#E11D48] text-white font-bold text-sm hover:bg-[#BE123C] disabled:opacity-50 transition-colors"
            >
              {ui.dispatchNow}
            </button>
          </form>
        )}
      </div>
    </div>
  );

  const renderHospitalCard = (hospital: ChatHospitalCard) => (
    <div
      key={`${hospital.hospitalId}-${hospital.doctorId}`}
      className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 space-y-2.5 text-[#0F172A] dark:text-slate-100"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-bold text-sm text-[#0F172A] dark:text-slate-100 leading-snug">
            {hospital.hospitalName}
          </h4>
          <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
            {hospital.area}, {hospital.city} ·{' '}
            <span className="font-mono tabular-nums">{hospital.distanceKm.toFixed(1)} km</span>
          </p>
        </div>
        <span
          className={`font-mono text-xs font-bold px-2 py-1 rounded-md shrink-0 tabular-nums ${
            hospital.estimatedFeeInr === 0
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#059669] dark:text-[#34D399] border border-[#10B981]/35'
              : 'bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-slate-100'
          }`}
        >
          {hospital.feeLabel}
        </span>
      </div>

      {/* Insurance / PM-JAY line */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
        <Building2 className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
        <span>{hospital.insuranceBadge}</span>
      </div>

      {/* Doctor info */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
        <span className="font-semibold text-[#0F172A] dark:text-slate-200 flex items-center gap-1.5">
          <Stethoscope className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
          {hospital.doctorName} · {hospital.specialty}
        </span>
        <span className="text-[#475569] dark:text-slate-400 shrink-0">{hospital.date}</span>
      </div>

      {/* Clickable Doctor Slot Buttons */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {hospital.slots.map((slot) => (
          <button
            key={slot.slotId}
            type="button"
            disabled={!slot.available || isLoading}
            onClick={() => handleSelectSlotPill(hospital, slot)}
            className={`px-2.5 py-1.5 min-h-[34px] rounded-md font-mono text-xs font-semibold tabular-nums transition-colors ${
              slot.available
                ? 'bg-[#CCFBF1]/70 dark:bg-[#0D9488]/20 text-[#0F172A] dark:text-[#5EEAD4] border border-[#0D9488]/40 hover:bg-[#0D9488] hover:text-white hover:border-[#0D9488]'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 line-through cursor-not-allowed'
            }`}
          >
            {slot.time}
          </button>
        ))}
      </div>
    </div>
  );

  const renderBloodCard = (bank: ChatBloodStockCard) => {
    const hasStock = bank.availableUnits > 0;
    return (
      <div
        key={`${bank.bankId}-${bank.bloodGroup}-${bank.component}`}
        className="bg-white dark:bg-[#0F172A] border border-[#F43F5E]/30 dark:border-[#F43F5E]/40 rounded-xl p-3.5 space-y-2.5 text-[#0F172A] dark:text-slate-100"
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#F43F5E] text-white font-mono text-base font-bold flex items-center justify-center shrink-0">
            {bank.bloodGroup}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-bold text-sm text-[#0F172A] dark:text-slate-100 leading-snug">{bank.bankName}</h4>
            <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">{bank.address}</p>
            <p className="text-xs font-medium text-[#475569] dark:text-slate-400 mt-1">
              {bank.component} ·{' '}
              <span
                className={`font-mono font-bold tabular-nums ${
                  hasStock ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#E11D48] dark:text-[#FB7185]'
                }`}
              >
                {hasStock ? `${bank.availableUnits} ${ui.availableUnits}` : ui.noStock}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <a
            href={`tel:${bank.phone.replace(/\s+/g, '')}`}
            className="text-xs font-mono font-semibold text-[#0D9488] dark:text-[#5EEAD4] underline"
          >
            {bank.phone}
          </a>

          {bank.reserved ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] dark:text-[#34D399]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
              {ui.reservedBadge} ({bank.reservationCode})
            </span>
          ) : hasStock ? (
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                void callChatEndpoint({
                  userDisplayText: `Reserve ${bank.bloodGroup} (${bank.bankName})`,
                  directAction: {
                    type: 'reserve_blood_unit',
                    payload: {
                      bank_id: bank.bankId,
                      blood_group: bank.bloodGroup,
                      component: bank.component,
                      units: bank.requestedUnits,
                    },
                  },
                })
              }
              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-[#F43F5E] text-white text-xs font-semibold hover:bg-[#E11D48] transition-colors"
            >
              {ui.reserveUnit}
            </button>
          ) : (
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                void callChatEndpoint({
                  userDisplayText: `Alert ${bank.bloodGroup} donors near ${bank.city}`,
                  directAction: {
                    type: 'alert_voluntary_donors',
                    payload: {
                      blood_group: bank.bloodGroup,
                      location: bank.city,
                      hospital_name: bank.bankName,
                    },
                  },
                })
              }
              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-[#0F172A] dark:bg-slate-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors"
            >
              {ui.alertDonors}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Floating Bottom-Right Launcher */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={ui.launcher}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-5 py-3.5 min-h-[54px] rounded-full bg-[#0D9488] text-white font-semibold text-sm shadow-lg hover:bg-[#0F766E] transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
        >
          <MessageSquareHeart className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{ui.launcher}</span>
        </button>
      )}

      {/* Floating Mobile-Responsive Chat Panel */}
      {isOpen && (
        <aside
          role="dialog"
          aria-label={ui.title}
          className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 sm:w-[420px] h-[82vh] max-h-[680px] bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Chat Header */}
          <div className="bg-[#0F172A] dark:bg-[#020617] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b border-slate-800">
            <div className="min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">{ui.title}</h2>
              <p className="text-xs text-[#CCFBF1] truncate mt-0.5">{ui.subtitle}</p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Quick EN / HI Toggle inside Chat */}
              <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-xs font-semibold border border-slate-700">
                <button
                  type="button"
                  onClick={() => setChatLang('en')}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    chatLang === 'en' ? 'bg-white text-[#0F172A]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setChatLang('hi')}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    chatLang === 'hi' ? 'bg-white text-[#0F172A]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  हिन्दी
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={ui.close}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Utility Toolbar: Filter Toggle (Budget / Slots / Insurance) & Clear Chat */}
          <div className="bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800 px-3.5 py-2 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              aria-expanded={showFilters}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                showFilters || activeFilterCount > 0
                  ? 'bg-[#CCFBF1] dark:bg-[#0D9488]/25 border-[#0D9488] text-[#0F172A] dark:text-[#5EEAD4]'
                  : 'bg-[#F8FAFC] dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {ui.filtersButton}
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={handleClearChat}
              disabled={messages.length === 0 && !pendingBooking}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{ui.clearChat}</span>
            </button>
          </div>

          {/* Collapsible Filter Panel: Budget, Doctor Slots, Health Insurance */}
          {showFilters && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const payload: Record<string, unknown> = {};
                const summaryParts: string[] = [];

                if (filterBudget === 'free') {
                  payload.free_or_govt_only = true;
                  payload.max_budget = 0;
                  summaryParts.push(ui.budgetFree);
                } else if (filterBudget === 'under_500') {
                  payload.max_budget = 500;
                  summaryParts.push(ui.budget500);
                } else if (filterBudget === 'under_1000') {
                  payload.max_budget = 1000;
                  summaryParts.push(ui.budget1000);
                }

                if (filterSlotWindow !== 'any') {
                  payload.slot_time_window = filterSlotWindow;
                  summaryParts.push(
                    filterSlotWindow === 'morning'
                      ? ui.slotMorning
                      : filterSlotWindow === 'afternoon'
                        ? ui.slotAfternoon
                        : ui.slotEvening
                  );
                }

                if (filterInsurance !== 'any') {
                  payload.insurance_provider = filterInsurance;
                  summaryParts.push(
                    filterInsurance === 'Uninsured' ? ui.insuranceUninsured : filterInsurance
                  );
                }

                const labelText =
                  summaryParts.length > 0
                    ? `${ui.filtersButton}: ${summaryParts.join(' · ')}`
                    : `${ui.filtersButton}: ${ui.budgetAny}`;

                setShowFilters(false);
                void callChatEndpoint({
                  userDisplayText: labelText,
                  directAction: {
                    type: 'search_hospitals',
                    payload,
                  },
                });
              }}
              className="bg-[#CCFBF1]/45 dark:bg-[#0D9488]/15 border-b border-[#0D9488]/25 dark:border-[#0D9488]/40 px-3.5 py-3 space-y-2.5 shrink-0"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* Budget Filter */}
                <div>
                  <label
                    htmlFor="chat-filter-budget"
                    className="block text-[11px] font-bold text-[#0F172A] dark:text-slate-200 mb-1"
                  >
                    {ui.budgetLabel}
                  </label>
                  <select
                    id="chat-filter-budget"
                    value={filterBudget}
                    onChange={(e) =>
                      setFilterBudget(
                        e.target.value as 'any' | 'free' | 'under_500' | 'under_1000'
                      )
                    }
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-[#0F172A] dark:text-slate-100 focus:border-[#0D9488] focus:outline-none"
                  >
                    <option value="any">{ui.budgetAny}</option>
                    <option value="free">{ui.budgetFree}</option>
                    <option value="under_500">{ui.budget500}</option>
                    <option value="under_1000">{ui.budget1000}</option>
                  </select>
                </div>

                {/* Doctor Slots Filter */}
                <div>
                  <label
                    htmlFor="chat-filter-slots"
                    className="block text-[11px] font-bold text-[#0F172A] dark:text-slate-200 mb-1"
                  >
                    {ui.slotsLabel}
                  </label>
                  <select
                    id="chat-filter-slots"
                    value={filterSlotWindow}
                    onChange={(e) =>
                      setFilterSlotWindow(
                        e.target.value as 'any' | 'morning' | 'afternoon' | 'evening'
                      )
                    }
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-[#0F172A] dark:text-slate-100 focus:border-[#0D9488] focus:outline-none"
                  >
                    <option value="any">{ui.slotAny}</option>
                    <option value="morning">{ui.slotMorning}</option>
                    <option value="afternoon">{ui.slotAfternoon}</option>
                    <option value="evening">{ui.slotEvening}</option>
                  </select>
                </div>

                {/* Health Insurance Filter */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="chat-filter-insurance"
                    className="block text-[11px] font-bold text-[#0F172A] dark:text-slate-200 mb-1"
                  >
                    {ui.insuranceLabel}
                  </label>
                  <select
                    id="chat-filter-insurance"
                    value={filterInsurance}
                    onChange={(e) => setFilterInsurance(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-[#0F172A] dark:text-slate-100 focus:border-[#0D9488] focus:outline-none"
                  >
                    <option value="any">{ui.insuranceAny}</option>
                    <option value="Ayushman Bharat PM-JAY">Ayushman Bharat PM-JAY</option>
                    <option value="ESIC">ESIC</option>
                    <option value="CGHS">CGHS</option>
                    <option value="State Scheme">State Scheme</option>
                    <option value="Star Health">Star Health</option>
                    <option value="HDFC Ergo">HDFC Ergo</option>
                    <option value="Uninsured">{ui.insuranceUninsured}</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-0.5">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-[#475569] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    {ui.resetFilters}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-1.5 min-h-[36px] rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] disabled:opacity-50 transition-colors"
                >
                  {ui.applyFilters}
                </button>
              </div>
            </form>
          )}

          {/* Messages Scroll Viewport */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F8FAFC] dark:bg-[#0B1120]">
            {/* Welcome Card + Quick-Action Chips */}
            <div className="space-y-3">
              <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 text-sm text-[#0F172A] dark:text-slate-100 leading-relaxed">
                {ui.welcome}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleQuickEmergency}
                  className="sm:col-span-2 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#E11D48] text-white text-sm font-bold text-left hover:bg-[#BE123C] transition-colors flex items-center justify-between gap-2"
                >
                  <span>{ui.chipEmergency}</span>
                  <span className="font-mono text-xs bg-white/15 px-2 py-0.5 rounded">108 / 112</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleQuickHospitalBudget}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 text-[#0F172A] dark:text-slate-100 text-xs font-semibold text-left hover:border-[#0D9488] hover:bg-[#CCFBF1]/45 dark:hover:bg-[#0D9488]/20 transition-colors"
                >
                  {ui.chipHospital}
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleQuickDoctorSlots}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 text-[#0F172A] dark:text-slate-100 text-xs font-semibold text-left hover:border-[#0D9488] hover:bg-[#CCFBF1]/45 dark:hover:bg-[#0D9488]/20 transition-colors"
                >
                  {ui.chipDoctor}
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleQuickBlood}
                  className="sm:col-span-2 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#0F172A] border border-[#F43F5E]/35 dark:border-[#F43F5E]/40 text-[#9F1239] dark:text-[#FDA4AF] text-xs font-semibold text-left hover:border-[#F43F5E] hover:bg-[#FFE4E6]/60 dark:hover:bg-[#F43F5E]/15 transition-colors"
                >
                  {ui.chipBlood}
                </button>
              </div>
            </div>

            {/* Conversation Messages */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#0D9488] text-white'
                      : msg.isError
                        ? 'bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                        : 'bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-[#0F172A] dark:text-slate-100'
                  }`}
                >
                  {msg.text}

                  {/* Friendly Retry Button on 429 or Network Error */}
                  {msg.isError && msg.retryPayload && (
                    <div className="mt-2.5">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => void callChatEndpoint(msg.retryPayload!)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg bg-[#0F172A] dark:bg-slate-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-600"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{ui.retry}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick Follow-Up Buttons (Zero-LLM direct actions) */}
                {msg.quickFollowUps && msg.quickFollowUps.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 max-w-[95%]">
                    {msg.quickFollowUps.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        disabled={isLoading}
                        onClick={() =>
                          void callChatEndpoint({
                            userDisplayText: item.label,
                            directAction: item.action,
                          })
                        }
                        className="px-3 py-1.5 min-h-[36px] rounded-lg bg-[#CCFBF1]/70 dark:bg-[#0D9488]/20 border border-[#0D9488]/40 text-[#0F172A] dark:text-[#5EEAD4] text-xs font-semibold hover:bg-[#0D9488] hover:text-white transition-colors"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Rich Cards */}
                {msg.cards && (
                  <div className="w-full space-y-2.5 mt-2">
                    {msg.cards.emergencyCard && renderEmergencyCard(msg.cards.emergencyCard)}

                    {msg.cards.hospitalCards?.map((hospital) => renderHospitalCard(hospital))}

                    {msg.cards.bookingConfirmation && (
                      <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 rounded-xl p-3.5 space-y-1.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold flex items-center gap-1.5 text-emerald-900 dark:text-emerald-300">
                            <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Appointment Confirmed
                          </span>
                          <span className="font-mono font-bold text-sm bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#34D399] px-2.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 tabular-nums">
                            {msg.cards.bookingConfirmation.tokenId}
                          </span>
                        </div>
                        <p className="font-semibold">{msg.cards.bookingConfirmation.hospitalName}</p>
                        <p>
                          {msg.cards.bookingConfirmation.doctorName} ·{' '}
                          {msg.cards.bookingConfirmation.specialty}
                        </p>
                        <p className="font-mono font-semibold tabular-nums">
                          {msg.cards.bookingConfirmation.slotTime} ·{' '}
                          {msg.cards.bookingConfirmation.feeLabel}
                        </p>
                      </div>
                    )}

                    {msg.cards.bloodCards?.map((bank) => renderBloodCard(bank))}

                    {msg.cards.donorAlertCard && (
                      <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl p-3.5 space-y-1.5 text-xs sm:text-sm text-amber-950 dark:text-amber-200">
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className="flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
                            Voluntary Donors Alerted
                          </span>
                          <span className="font-mono text-xs">{msg.cards.donorAlertCard.alertId}</span>
                        </div>
                        <p>{msg.cards.donorAlertCard.message}</p>
                      </div>
                    )}

                    {msg.cards.bloodCampCard && (
                      <div className="bg-white dark:bg-[#0F172A] border border-rose-200 dark:border-[#F43F5E]/40 rounded-xl p-3.5 space-y-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-slate-100">
                        <div className="flex items-center gap-2 font-bold">
                          <HeartHandshake
                            className={`w-4 h-4 shrink-0 ${
                              msg.cards.bloodCampCard.eligible
                                ? 'text-[#10B981]'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {msg.cards.bloodCampCard.eligible
                              ? 'Eligible to Donate Blood'
                              : `Wait ${msg.cards.bloodCampCard.daysRemaining} Days (90-Day Rule)`}
                          </span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300">{msg.cards.bloodCampCard.guidance}</p>
                        {msg.cards.bloodCampCard.camps.map((camp) => (
                          <div
                            key={camp.campId}
                            className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 space-y-0.5"
                          >
                            <p className="font-bold text-[#0F172A] dark:text-slate-100 flex items-center gap-1.5">
                              <Droplets className="w-3.5 h-3.5 text-[#F43F5E] shrink-0" aria-hidden="true" />
                              {camp.name}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-400">{camp.address}</p>
                            <p className="text-xs font-mono text-slate-700 dark:text-slate-300 flex items-center gap-1">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              {camp.date} · {camp.timings}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {/* Inline Zero-LLM Slot Booking Confirmation Box */}
            {pendingBooking && (
              <form
                onSubmit={handleConfirmDirectBooking}
                className="bg-[#CCFBF1]/55 dark:bg-[#0D9488]/20 border-2 border-[#0D9488] rounded-xl p-3.5 space-y-2.5 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[#0F172A] dark:text-slate-100 text-xs sm:text-sm">
                    {pendingBooking.hospitalName} ·{' '}
                    <span className="font-mono">{pendingBooking.slot.time}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setPendingBooking(null)}
                    aria-label={ui.cancel}
                    className="text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-xs text-[#475569] dark:text-slate-300">{pendingBooking.doctorName}</p>
                <input
                  type="text"
                  value={bookingName}
                  onChange={(e) => setBookingName(e.target.value)}
                  placeholder={ui.patientName}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#0D9488]/40 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488]"
                />
                <input
                  type="tel"
                  value={bookingPhone}
                  onChange={(e) => setBookingPhone(e.target.value)}
                  placeholder={ui.phone}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#0D9488]/40 bg-white dark:bg-slate-900 text-sm font-mono text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488]"
                />
                {bookingError && (
                  <p className="text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]" role="alert">
                    {bookingError}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingBooking(null)}
                    className="px-3 py-1.5 min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-[#475569] dark:text-slate-300"
                  >
                    {ui.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-4 py-1.5 min-h-[38px] rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                  >
                    {ui.confirmSlot}
                  </button>
                </div>
              </form>
            )}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-center gap-2 text-xs font-medium text-[#475569] dark:text-slate-400 px-1">
                <Loader2 className="w-4 h-4 animate-spin text-[#0D9488]" aria-hidden="true" />
                <span>{ui.thinking}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer Input Bar */}
          <form
            onSubmit={handleSendText}
            className="p-3 bg-white dark:bg-[#0F172A] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
          >
            <label htmlFor="sevacare-chat-input" className="sr-only">
              {ui.placeholder}
            </label>
            <input
              id="sevacare-chat-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isLoading}
              placeholder={ui.placeholder}
              className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#475569] dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:border-[#0D9488] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || inputValue.trim().length === 0}
              aria-label={ui.send}
              className="min-w-[44px] min-h-[44px] px-3.5 rounded-xl bg-[#0D9488] text-white flex items-center justify-center hover:bg-[#0F766E] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 transition-colors shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
