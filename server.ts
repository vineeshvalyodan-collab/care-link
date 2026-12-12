import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Content } from '@google/genai';
import {
  claimInitialAuthorityAccount,
  getAuthorityAuthStatus,
  requireAuthority,
  revokeBearerToken,
  verifyAuthorityLogin,
  type AuthorityRequest,
} from './server/authorityAuth.ts';
import { getGeminiClient, getGeminiModel } from './server/geminiClient.ts';
import {
  alert_voluntary_donors,
  authorityAddAmbulance,
  authorityAddHospital,
  authorityDeactivateHospital,
  authorityRemoveAmbulance,
  authoritySuspendDonor,
  book_appointment,
  dispatch_ambulance,
  get_doctor_slots,
  getAuthorityOverview,
  getCachedValue,
  getPublicActiveCatalog,
  listSectionFeedback,
  register_or_find_blood_camp,
  reserve_blood_unit,
  search_blood_stock,
  search_hospitals,
  SEVACARE_TOOL_DECLARATIONS,
  setCachedValue,
  submitSectionFeedback,
} from './server/sevacareService.ts';
import { saveAppointmentToSupabase } from './server/supabaseClient.ts';
import type { FeedbackSection } from './src/types/authority.ts';
import type {
  ChatApiResponse,
  ChatHistoryItem,
  ChatRichPayload,
} from './src/types/chat.ts';
import type { AppointmentConfirmation, DepartmentId } from './src/types/healthcare.ts';

const VALID_DEPARTMENTS = new Set<DepartmentId>([
  'general_medicine',
  'cardiology',
  'orthopedics',
  'pediatrics',
  'neurology',
  'maternity',
]);

function mapSpecialtyToDeptId(specialty: string): DepartmentId {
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION = `You are ApnaCare Assistant for India, helping everyday and low-income patients find ambulances, affordable/insurance hospitals, doctor slots, and blood banks.

Rules:
1. Never diagnose illness or prescribe medicine. Keep replies short, calm, and mobile-friendly.
2. Never invent hospitals, fees, doctor slots, or blood stock—only use tool results.
3. Support English and Hindi matching the user. Prioritize free government hospitals, charitable trusts, and PM-JAY (Ayushman Bharat) when the user is low-income, poor, or on a tight budget.
4. For emergencies, prioritize 108/112 and location/condition with zero delay.

Workflows:
- Hospitals: Ask concisely only for missing details (location, specialty, insurance/PM-JAY/none, budget or free/govt, optional doctor/date). Call \`search_hospitals\` then \`get_doctor_slots\`. Show top 3 with distance, insurance badge, fee in ₹, and slots. Ask which slot to confirm before calling \`book_appointment\`.
- Blood: For recipients, ask blood group, component, units, city/hospital, urgency -> call \`search_blood_stock\` (or \`alert_voluntary_donors\` if 0 stock). For donors, ask blood group, city, last donation date (90-day gap) -> call \`register_or_find_blood_camp\`.
- If user says "poor", "no money", "free", or "low budget", set \`max_budget=0\` and \`free_or_govt_only=true\`.

End non-emergency replies with one short next step.`;

const EMERGENCY_KEYWORD_REGEX =
  /\b(chest\s*pain|heart\s*attack|bleeding|heavy\s*bleeding|unconscious|fainted|accident|breathing\s*trouble|can'?t\s*breathe|shortness\s*of\s*breath|stroke|ambulance|seizure)\b|(सीने में दर्द|दिल का दौरा|एम्बुलेंस|दुर्घटना|खून बह|बेहोश|सांस लेने में तकलीफ|ಎದೆ ನೋವು|ಆಂಬ್ಯುಲೆನ್ಸ್|ಅಪಘಾತ|ರಕ್ತಸ್ರಾವ|ಪ್ರಜ್ಞಾಹೀನ)/i;

function detectEmergencyType(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('chest') || lower.includes('heart') || message.includes('सीने') || message.includes('ಎದೆ')) {
    return 'Cardiac / Chest Pain';
  }
  if (lower.includes('accident') || lower.includes('bleed') || message.includes('दुर्घटना') || message.includes('खून') || message.includes('ಅಪಘಾತ')) {
    return 'Accident / Trauma / Bleeding';
  }
  if (lower.includes('breath') || message.includes('सांस')) {
    return 'Breathing Emergency';
  }
  if (lower.includes('unconscious') || lower.includes('faint') || lower.includes('stroke') || message.includes('बेहोश') || message.includes('ಪ್ರಜ್ಞಾಹೀನ')) {
    return 'Unconscious / Stroke Emergency';
  }
  return 'Urgent Medical Emergency';
}

function extractInlineLocation(message: string): string {
  const match = message.match(/\b(?:at|near|in|from)\s+([a-zA-Z0-9\s,.-]{3,60})/i);
  if (match && match[1]) {
    return match[1].trim().replace(/[?.!]+$/, '');
  }
  return '';
}

function executeToolCall(
  name: string,
  rawArgs: Record<string, unknown>,
  collectedCards: ChatRichPayload
): Record<string, unknown> {
  switch (name) {
    case 'dispatch_ambulance': {
      const card = dispatch_ambulance({
        location: typeof rawArgs.location === 'string' ? rawArgs.location : undefined,
        emergency_type:
          typeof rawArgs.emergency_type === 'string' ? rawArgs.emergency_type : undefined,
        contact_number:
          typeof rawArgs.contact_number === 'string' ? rawArgs.contact_number : undefined,
      });
      collectedCards.emergencyCard = card;
      return { result: card };
    }

    case 'search_hospitals': {
      const res = search_hospitals({
        location: typeof rawArgs.location === 'string' ? rawArgs.location : undefined,
        specialty: typeof rawArgs.specialty === 'string' ? rawArgs.specialty : undefined,
        insurance_provider:
          typeof rawArgs.insurance_provider === 'string'
            ? rawArgs.insurance_provider
            : undefined,
        max_budget:
          typeof rawArgs.max_budget === 'number' ? rawArgs.max_budget : undefined,
        free_or_govt_only:
          typeof rawArgs.free_or_govt_only === 'boolean'
            ? rawArgs.free_or_govt_only
            : undefined,
      });
      collectedCards.hospitalCards = res.hospitals;
      return { result: res };
    }

    case 'get_doctor_slots': {
      const res = get_doctor_slots({
        hospital_id: typeof rawArgs.hospital_id === 'string' ? rawArgs.hospital_id : undefined,
        specialty: typeof rawArgs.specialty === 'string' ? rawArgs.specialty : undefined,
        doctor_name: typeof rawArgs.doctor_name === 'string' ? rawArgs.doctor_name : undefined,
        date: typeof rawArgs.date === 'string' ? rawArgs.date : undefined,
      });
      if (res.hospitalCard) {
        const existing = collectedCards.hospitalCards ?? [];
        const idx = existing.findIndex(
          (h) => h.hospitalId === res.hospitalCard!.hospitalId
        );
        if (idx >= 0) {
          existing[idx] = res.hospitalCard;
          collectedCards.hospitalCards = [...existing];
        } else {
          collectedCards.hospitalCards = [...existing, res.hospitalCard].slice(0, 3);
        }
      }
      return { result: res };
    }

    case 'book_appointment': {
      const res = book_appointment({
        hospital_id: String(rawArgs.hospital_id || ''),
        doctor_id: typeof rawArgs.doctor_id === 'string' ? rawArgs.doctor_id : undefined,
        slot_id: String(rawArgs.slot_id || ''),
        patient_name: String(rawArgs.patient_name || 'Patient'),
        phone: String(rawArgs.phone || ''),
      });
      if (res.success && res.confirmation) {
        collectedCards.bookingConfirmation = res.confirmation;
      }
      return { result: res };
    }

    case 'search_blood_stock': {
      const res = search_blood_stock({
        blood_group: typeof rawArgs.blood_group === 'string' ? rawArgs.blood_group : undefined,
        component: typeof rawArgs.component === 'string' ? rawArgs.component : undefined,
        location: typeof rawArgs.location === 'string' ? rawArgs.location : undefined,
        units: typeof rawArgs.units === 'number' ? rawArgs.units : undefined,
      });
      collectedCards.bloodCards = res.banks;
      return { result: res };
    }

    case 'alert_voluntary_donors': {
      const card = alert_voluntary_donors({
        blood_group: typeof rawArgs.blood_group === 'string' ? rawArgs.blood_group : undefined,
        location: typeof rawArgs.location === 'string' ? rawArgs.location : undefined,
        hospital_name:
          typeof rawArgs.hospital_name === 'string' ? rawArgs.hospital_name : undefined,
      });
      collectedCards.donorAlertCard = card;
      return { result: card };
    }

    case 'register_or_find_blood_camp': {
      const card = register_or_find_blood_camp({
        blood_group: typeof rawArgs.blood_group === 'string' ? rawArgs.blood_group : undefined,
        location: typeof rawArgs.location === 'string' ? rawArgs.location : undefined,
        last_donation_date:
          typeof rawArgs.last_donation_date === 'string'
            ? rawArgs.last_donation_date
            : undefined,
      });
      collectedCards.bloodCampCard = card;
      return { result: card };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; code?: number; message?: string };
  const msg = String(e.message || '');
  return (
    e.status === 429 ||
    e.code === 429 ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('quota')
  );
}

function isAuthError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; code?: number; message?: string };
  const msg = String(e.message || '');
  return (
    e.status === 401 ||
    e.status === 403 ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED')
  );
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: getGeminiModel() });
  });

  // -------------------------------------------------------------------------
  // Public Active Catalog (Syncs Authority Add/Deactivate changes to Main UI)
  // -------------------------------------------------------------------------
  app.get('/api/public/catalog', (_req, res) => {
    res.json(getPublicActiveCatalog());
  });

  // -------------------------------------------------------------------------
  // Appointment Booking -> Supabase Backend Persistence (Zero Gemini API Calls)
  // -------------------------------------------------------------------------
  app.post('/api/appointments', async (req, res) => {
    const body = req.body as {
      hospitalId?: unknown;
      hospitalName?: unknown;
      hospitalArea?: unknown;
      departmentId?: unknown;
      patientName?: unknown;
      age?: unknown;
      phone?: unknown;
      timeSlot?: unknown;
    };

    const hospitalId = typeof body.hospitalId === 'string' ? body.hospitalId.trim() : '';
    const hospitalName = typeof body.hospitalName === 'string' ? body.hospitalName.trim() : '';
    const hospitalArea = typeof body.hospitalArea === 'string' ? body.hospitalArea.trim() : '';
    const departmentId = typeof body.departmentId === 'string' ? body.departmentId.trim() : '';
    const patientName = typeof body.patientName === 'string' ? body.patientName.trim() : '';
    const age = Number(body.age);
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const cleanedPhone = phone.replace(/\D/g, '');
    const timeSlot = typeof body.timeSlot === 'string' ? body.timeSlot.trim() : '';

    if (!hospitalId || hospitalId.length > 80 || hospitalName.length < 2 || hospitalName.length > 160) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_HOSPITAL',
        message: 'Valid hospital details are required.',
      });
      return;
    }

    if (!VALID_DEPARTMENTS.has(departmentId as DepartmentId)) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_DEPARTMENT',
        message: 'Please select a valid medical department.',
      });
      return;
    }

    if (patientName.length < 2 || patientName.length > 120) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_PATIENT_NAME',
        message: 'Patient name must be between 2 and 120 characters.',
      });
      return;
    }

    if (!Number.isInteger(age) || age < 1 || age > 120) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_AGE',
        message: 'Age must be a whole number between 1 and 120.',
      });
      return;
    }

    if (cleanedPhone.length < 10 || cleanedPhone.length > 15) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_PHONE',
        message: 'Please enter a valid 10-digit phone number.',
      });
      return;
    }

    if (!timeSlot || timeSlot.length > 40) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_TIME_SLOT',
        message: 'Please select a valid preferred time slot.',
      });
      return;
    }

    const tokenId = `SC-${crypto.randomInt(2000, 9999)}`;
    const bookedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const saveResult = await saveAppointmentToSupabase({
      token_id: tokenId,
      hospital_id: hospitalId,
      hospital_name: hospitalName,
      hospital_area: hospitalArea.slice(0, 120),
      department_id: departmentId,
      patient_name: patientName,
      age,
      phone,
      time_slot: timeSlot,
      booked_at: bookedAt,
      source: 'web_form',
    });

    if (!saveResult.ok) {
      const statusCode =
        saveResult.code === 'NOT_CONFIGURED' ||
        saveResult.code === 'TABLE_MISSING' ||
        saveResult.code === 'AUTH_ERROR' ||
        saveResult.code === 'RLS_BLOCKED'
          ? 400
          : 500;
      res.status(statusCode).json({
        ok: false,
        error: saveResult.code || 'SUPABASE_ERROR',
        message: saveResult.message || 'Unable to save appointment to Supabase.',
      });
      return;
    }

    const confirmation: AppointmentConfirmation = {
      tokenId,
      hospitalId,
      hospitalName,
      hospitalArea,
      departmentId: departmentId as DepartmentId,
      patientName,
      age,
      phone,
      timeSlot,
      bookedAt,
    };

    res.status(201).json({
      ok: true,
      savedToSupabase: true,
      confirmation,
    });
  });

  // -------------------------------------------------------------------------
  // Section-Wise User Feedback Submission (Zero Gemini API Calls)
  // -------------------------------------------------------------------------
  app.post('/api/feedback/:section', (req, res) => {
    const rawSection = req.params.section;
    if (rawSection !== 'ambulance' && rawSection !== 'hospital' && rawSection !== 'blood') {
      res.status(400).json({ error: 'INVALID_SECTION', message: 'Invalid feedback section.' });
      return;
    }

    const body = req.body as {
      rating?: unknown;
      category?: unknown;
      comment?: unknown;
      reporterName?: unknown;
      referenceLabel?: unknown;
    };

    const rating = Number(body.rating);
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const reporterName = typeof body.reporterName === 'string' ? body.reporterName.trim() : '';
    const referenceLabel =
      typeof body.referenceLabel === 'string' ? body.referenceLabel.trim() : '';

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'INVALID_RATING', message: 'Rating must be between 1 and 5.' });
      return;
    }
    if (category.length < 2) {
      res.status(400).json({ error: 'INVALID_CATEGORY', message: 'Please select a feedback category.' });
      return;
    }
    if (comment.length < 5 || comment.length > 600) {
      res.status(400).json({
        error: 'INVALID_COMMENT',
        message: 'Please provide feedback details (5 to 600 characters).',
      });
      return;
    }

    const entry = submitSectionFeedback({
      section: rawSection as FeedbackSection,
      rating,
      category,
      comment,
      reporterName: reporterName || undefined,
      referenceLabel: referenceLabel || undefined,
    });

    res.status(201).json({ ok: true, entry });
  });

  // -------------------------------------------------------------------------
  // Authority Authentication & First-Run Setup (Zero Gemini API Calls)
  // -------------------------------------------------------------------------
  app.get('/api/authority/status', (_req, res) => {
    res.json(getAuthorityAuthStatus());
  });

  app.post('/api/authority/setup', (req, res) => {
    const body = req.body as { officerName?: unknown; passcode?: unknown };
    const officerName = typeof body.officerName === 'string' ? body.officerName : '';
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    const result = claimInitialAuthorityAccount(officerName, passcode);
    if (!result.ok) {
      res.status(result.status).json({ error: 'SETUP_REJECTED', message: result.error });
      return;
    }
    res.status(201).json({ ok: true, session: result.session });
  });

  app.post('/api/authority/login', (req, res) => {
    const body = req.body as { officerName?: unknown; passcode?: unknown };
    const officerName = typeof body.officerName === 'string' ? body.officerName : '';
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    const result = verifyAuthorityLogin(officerName, passcode);
    if (!result.ok) {
      res.status(result.status).json({ error: 'AUTH_FAILED', message: result.error });
      return;
    }
    res.json({ ok: true, session: result.session });
  });

  app.post('/api/authority/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      revokeBearerToken(authHeader.slice('Bearer '.length).trim());
    }
    res.json({ ok: true });
  });

  // -------------------------------------------------------------------------
  // Protected Authority Console Endpoints (Role-Checked + Audit Logged)
  // -------------------------------------------------------------------------
  app.get('/api/authority/overview', requireAuthority, (_req: AuthorityRequest, res) => {
    res.json(getAuthorityOverview());
  });

  app.post('/api/authority/hospitals', requireAuthority, (req: AuthorityRequest, res) => {
    const body = req.body as {
      hospitalName?: unknown;
      city?: unknown;
      area?: unknown;
      pinCode?: unknown;
      specialty?: unknown;
      doctorName?: unknown;
      insuranceAccepted?: unknown;
      estimatedFeeInr?: unknown;
      slots?: unknown;
    };

    const hospitalName = typeof body.hospitalName === 'string' ? body.hospitalName.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const area = typeof body.area === 'string' ? body.area.trim() : '';
    const pinCode = typeof body.pinCode === 'string' ? body.pinCode.trim() : '';
    const specialty = typeof body.specialty === 'string' ? body.specialty.trim() : '';
    const doctorName = typeof body.doctorName === 'string' ? body.doctorName.trim() : '';
    const fee = Number(body.estimatedFeeInr);

    if (hospitalName.length < 3 || city.length < 2 || area.length < 2 || specialty.length < 2) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Hospital name, city, area, and specialty are required.',
      });
      return;
    }
    if (Number.isNaN(fee) || fee < 0 || fee > 50000) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Fee must be 0 (for Free/Govt) or a valid INR amount.',
      });
      return;
    }

    const insuranceAccepted = Array.isArray(body.insuranceAccepted)
      ? body.insuranceAccepted.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [];
    const slots = Array.isArray(body.slots)
      ? body.slots.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [];

    const created = authorityAddHospital(
      {
        hospitalName,
        city,
        area,
        pinCode,
        specialty,
        doctorName,
        insuranceAccepted,
        estimatedFeeInr: fee,
        slots,
      },
      req.authority!.officerName
    );
    res.status(201).json({ ok: true, ...created });
  });

  app.post(
    '/api/authority/hospitals/:hospitalId/deactivate',
    requireAuthority,
    (req: AuthorityRequest, res) => {
      const body = req.body as { reason?: unknown };
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
      if (reason.length < 4) {
        res.status(400).json({
          error: 'REASON_REQUIRED',
          message: 'A clear reason (at least 4 characters) is required to deactivate a hospital.',
        });
        return;
      }

      const result = authorityDeactivateHospital(
        req.params.hospitalId,
        reason,
        req.authority!.officerName
      );
      if (!result.ok) {
        res.status(404).json({ error: 'NOT_FOUND', message: result.error });
        return;
      }
      res.json(result);
    }
  );

  app.post('/api/authority/ambulances', requireAuthority, (req: AuthorityRequest, res) => {
    const body = req.body as {
      unitCode?: unknown;
      vehicleType?: unknown;
      driverName?: unknown;
      driverPhone?: unknown;
      baseArea?: unknown;
      supportedEmergencies?: unknown;
      status?: unknown;
      etaMinutes?: unknown;
    };

    const unitCode = typeof body.unitCode === 'string' ? body.unitCode.trim() : '';
    const vehicleType =
      body.vehicleType === 'BLS' || body.vehicleType === 'ALS' || body.vehicleType === 'ICU'
        ? body.vehicleType
        : 'ALS';
    const driverName = typeof body.driverName === 'string' ? body.driverName.trim() : '';
    const driverPhone = typeof body.driverPhone === 'string' ? body.driverPhone.trim() : '';
    const baseArea = typeof body.baseArea === 'string' ? body.baseArea.trim() : '';
    const status =
      body.status === 'available' || body.status === 'en_route' || body.status === 'dispatched'
        ? body.status
        : 'available';

    if (unitCode.length < 3 || driverName.length < 2 || driverPhone.replace(/\D/g, '').length < 10 || baseArea.length < 2) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Unit ID, driver name, valid 10-digit phone, and base location are required.',
      });
      return;
    }

    const supportedEmergencies = Array.isArray(body.supportedEmergencies)
      ? body.supportedEmergencies.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [];

    const created = authorityAddAmbulance(
      {
        unitCode,
        vehicleType,
        driverName,
        driverPhone,
        baseArea,
        supportedEmergencies,
        status,
        etaMinutes: typeof body.etaMinutes === 'number' ? body.etaMinutes : Number(body.etaMinutes) || 7,
      },
      req.authority!.officerName
    );
    res.status(201).json({ ok: true, ...created });
  });

  app.post(
    '/api/authority/ambulances/:ambulanceId/remove',
    requireAuthority,
    (req: AuthorityRequest, res) => {
      const body = req.body as { reason?: unknown };
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
      if (reason.length < 4) {
        res.status(400).json({
          error: 'REASON_REQUIRED',
          message: 'A clear reason (at least 4 characters) is required to take an ambulance offline.',
        });
        return;
      }

      const result = authorityRemoveAmbulance(
        req.params.ambulanceId,
        reason,
        req.authority!.officerName
      );
      if (!result.ok) {
        res.status(404).json({ error: 'NOT_FOUND', message: result.error });
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/authority/donors/:donorId/flag',
    requireAuthority,
    (req: AuthorityRequest, res) => {
      const body = req.body as { reason?: unknown; status?: unknown };
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
      const status = body.status === 'removed' ? 'removed' : 'suspended';

      if (reason.length < 4) {
        res.status(400).json({
          error: 'REASON_REQUIRED',
          message: 'A clear reason (at least 4 characters) is required to suspend or remove a donor.',
        });
        return;
      }

      const result = authoritySuspendDonor(
        req.params.donorId,
        reason,
        status,
        req.authority!.officerName
      );
      if (!result.ok) {
        res.status(404).json({ error: 'NOT_FOUND', message: result.error });
        return;
      }
      res.json(result);
    }
  );

  app.get('/api/authority/feedback', requireAuthority, (req: AuthorityRequest, res) => {
    const raw = typeof req.query.section === 'string' ? req.query.section : 'all';
    const section: FeedbackSection | 'all' =
      raw === 'ambulance' || raw === 'hospital' || raw === 'blood' ? raw : 'all';
    res.json({ entries: listSectionFeedback(section) });
  });

  app.post('/api/sevacare-chat', async (req, res) => {
    try {
      const body = req.body as {
        message?: string;
        history?: ChatHistoryItem[];
        language?: 'en' | 'hi' | 'kn';
        directAction?: { type: string; payload?: Record<string, unknown> };
      };

      const language = body.language === 'hi' ? 'hi' : body.language === 'kn' ? 'kn' : 'en';

      // ---------------------------------------------------------------------
      // BYPASS #1: Direct UI Actions (Zero Gemini API Calls, Zero Quota Burn)
      // ---------------------------------------------------------------------
      if (body.directAction?.type) {
        const { type, payload = {} } = body.directAction;

        if (type === 'emergency_trigger') {
          const card = dispatch_ambulance({
            location: typeof payload.location === 'string' ? payload.location : '',
            emergency_type:
              typeof payload.emergency_type === 'string'
                ? payload.emergency_type
                : 'Urgent Medical Emergency',
            contact_number:
              typeof payload.contact_number === 'string' ? payload.contact_number : '',
          });
          const reply =
            language === 'hi'
              ? 'आपातकालीन सहायता सक्रिय है। कृपया तुरंत 108 या 112 पर कॉल करें, या नीचे पिकअप स्थान और स्थिति दर्ज करें ताकि एम्बुलेंस तुरंत भेजी जा सके।'
              : 'Emergency mode active. Call 108 or 112 immediately if life-threatening, or enter your pickup landmark and condition below for instant ambulance dispatch.';
          const responsePayload: ChatApiResponse = {
            reply,
            cards: { emergencyCard: card },
            bypassedLlm: true,
          };
          res.json(responsePayload);
          return;
        }

        if (type === 'dispatch_ambulance') {
          const card = dispatch_ambulance({
            location: String(payload.location || ''),
            emergency_type: String(payload.emergency_type || 'Urgent Medical Emergency'),
            contact_number:
              typeof payload.contact_number === 'string' ? payload.contact_number : '',
          });
          const reply =
            language === 'hi'
              ? `एम्बुलेंस ${card.unitCode} रवाना हो गई है (अनुमानित समय ${card.etaMinutes} मिनट)। कृपया 108/112 संपर्क पास रखें।`
              : `Ambulance ${card.unitCode} dispatched to ${card.location} (ETA ${card.etaMinutes} min). Driver ${card.driverName} is on the way.`;
          res.json({
            reply,
            cards: { emergencyCard: card },
            bypassedLlm: true,
          } satisfies ChatApiResponse);
          return;
        }

        if (type === 'book_appointment') {
          const booking = book_appointment({
            hospital_id: String(payload.hospital_id || ''),
            doctor_id: typeof payload.doctor_id === 'string' ? payload.doctor_id : undefined,
            slot_id: String(payload.slot_id || ''),
            patient_name: String(payload.patient_name || ''),
            phone: String(payload.phone || ''),
          });
          if (!booking.success || !booking.confirmation) {
            res.status(400).json({
              reply: booking.error || 'Unable to book that slot.',
              error: 'BOOKING_FAILED',
              bypassedLlm: true,
            } satisfies ChatApiResponse);
            return;
          }
          const conf = booking.confirmation;
          await saveAppointmentToSupabase({
            token_id: conf.tokenId,
            hospital_id: conf.hospitalId,
            hospital_name: conf.hospitalName,
            hospital_area: 'Bengaluru',
            department_id: mapSpecialtyToDeptId(conf.specialty),
            patient_name: conf.patientName,
            age: 30,
            phone: conf.phone,
            time_slot: conf.slotTime,
            booked_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            source: 'chatbot',
          });
          const reply =
            language === 'hi'
              ? `अपॉइंटमेंट पक्का हो गया है! टोकन: ${conf.tokenId} (${conf.hospitalName}, ${conf.slotTime})।`
              : `Appointment confirmed! Token ${conf.tokenId} at ${conf.hospitalName} with ${conf.doctorName} (${conf.slotTime}).`;
          res.json({
            reply,
            cards: { bookingConfirmation: conf },
            bypassedLlm: true,
          } satisfies ChatApiResponse);
          return;
        }

        if (type === 'search_hospitals') {
          const validSlotWindows = ['any', 'morning', 'afternoon', 'evening'] as const;
          const rawWindow = typeof payload.slot_time_window === 'string' ? payload.slot_time_window : 'any';
          const slotWindow = (validSlotWindows as readonly string[]).includes(rawWindow)
            ? (rawWindow as 'any' | 'morning' | 'afternoon' | 'evening')
            : 'any';

          const result = search_hospitals({
            location: typeof payload.location === 'string' ? payload.location : undefined,
            specialty: typeof payload.specialty === 'string' ? payload.specialty : undefined,
            insurance_provider:
              typeof payload.insurance_provider === 'string'
                ? payload.insurance_provider
                : undefined,
            max_budget:
              typeof payload.max_budget === 'number' ? payload.max_budget : undefined,
            free_or_govt_only: Boolean(payload.free_or_govt_only),
            slot_time_window: slotWindow,
          });
          const reply =
            result.hospitals.length === 0
              ? language === 'hi'
                ? 'आपके चुने गए बजट, स्लॉट और बीमा फ़िल्टर से कोई अस्पताल नहीं मिला। कृपया फ़िल्टर बदलें या रीसेट करें।'
                : 'No hospitals matched that exact budget, slot, and insurance combination. Try broadening or resetting your filters.'
              : language === 'hi'
                ? `${result.hospitals.length} अस्पताल मिले। तुरंत बुक करने के लिए किसी भी समय स्लॉट पर टैप करें।`
                : `Found ${result.hospitals.length} matching hospital(s) with available slots. Tap any time slot pill to book directly.`;
          res.json({
            reply,
            cards: result.hospitals.length > 0 ? { hospitalCards: result.hospitals } : undefined,
            bypassedLlm: true,
          } satisfies ChatApiResponse);
          return;
        }

        if (type === 'search_blood_stock') {
          const result = search_blood_stock({
            blood_group: String(payload.blood_group || 'O+'),
            component: typeof payload.component === 'string' ? payload.component : 'Whole Blood',
            location: typeof payload.location === 'string' ? payload.location : 'Bengaluru',
            units: typeof payload.units === 'number' ? payload.units : 1,
          });
          const cards: ChatRichPayload = { bloodCards: result.banks };
          if (result.totalAvailable === 0) {
            cards.donorAlertCard = alert_voluntary_donors({
              blood_group: result.bloodGroup,
              location: typeof payload.location === 'string' ? payload.location : 'Bengaluru',
            });
          }
          const reply =
            result.totalAvailable > 0
              ? `Found ${result.totalAvailable} unit(s) of ${result.bloodGroup} ${result.component}. Tap Reserve to hold units directly.`
              : `No ${result.bloodGroup} ${result.component} currently in stock—we alerted nearby voluntary donors right away.`;
          res.json({
            reply,
            cards,
            bypassedLlm: true,
          } satisfies ChatApiResponse);
          return;
        }

        if (type === 'reserve_blood_unit') {
          const reserved = reserve_blood_unit({
            bank_id: String(payload.bank_id || ''),
            blood_group: String(payload.blood_group || 'O+'),
            component: String(payload.component || 'Whole Blood'),
            units: typeof payload.units === 'number' ? payload.units : 1,
          });
          if (!reserved.success || !reserved.bank) {
            res.status(400).json({
              reply: reserved.error || 'Could not reserve blood units.',
              error: 'RESERVATION_FAILED',
              bypassedLlm: true,
            } satisfies ChatApiResponse);
            return;
          }
          res.json({
            reply:
              language === 'hi'
                ? `रक्त यूनिट रिज़र्व हो गई है! कोड: ${reserved.reservationCode} (${reserved.bank.bankName})।`
                : `Blood unit reserved! Code ${reserved.reservationCode} at ${reserved.bank.bankName}. Please bring patient slip & ID.`,
            cards: { bloodCards: [reserved.bank] },
            bypassedLlm: true,
          } satisfies ChatApiResponse);
          return;
        }

        if (type === 'alert_voluntary_donors') {
          const alert = alert_voluntary_donors({
            blood_group: String(payload.blood_group || 'O-'),
            location: String(payload.location || 'Bengaluru'),
            hospital_name:
              typeof payload.hospital_name === 'string' ? payload.hospital_name : undefined,
          });
          res.json({
            reply: alert.message,
            cards: { donorAlertCard: alert },
            bypassedLlm: true,
          } satisfies ChatApiResponse);
          return;
        }

        if (type === 'register_or_find_blood_camp') {
          const campResult = register_or_find_blood_camp({
            blood_group: typeof payload.blood_group === 'string' ? payload.blood_group : 'O+',
            location: typeof payload.location === 'string' ? payload.location : 'Bengaluru',
            last_donation_date:
              typeof payload.last_donation_date === 'string'
                ? payload.last_donation_date
                : undefined,
          });
          res.json({
            reply: campResult.guidance,
            cards: { bloodCampCard: campResult },
            bypassedLlm: true,
          } satisfies ChatApiResponse);
          return;
        }
      }

      const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
      if (!rawMessage) {
        res.status(400).json({
          reply: 'Please enter a message.',
          error: 'EMPTY_MESSAGE',
        } satisfies ChatApiResponse);
        return;
      }

      // ---------------------------------------------------------------------
      // BYPASS #2: Urgent Emergency Keywords (Zero Delay, Zero Quota Burn)
      // ---------------------------------------------------------------------
      if (EMERGENCY_KEYWORD_REGEX.test(rawMessage)) {
        const detectedCondition = detectEmergencyType(rawMessage);
        const extractedLocation = extractInlineLocation(rawMessage);
        const card = dispatch_ambulance({
          location: extractedLocation,
          emergency_type: detectedCondition,
        });

        const reply =
          card.status === 'dispatched'
            ? language === 'hi'
              ? `आपातकाल पहचाना गया (${detectedCondition})। एम्बुलेंस ${card.unitCode} को ${card.location} भेजा गया है (ETA ${card.etaMinutes} मिनट)। तुरंत 108 या 112 पर भी कॉल करें।`
              : `Emergency detected (${detectedCondition}). Ambulance ${card.unitCode} dispatched to ${card.location} (ETA ${card.etaMinutes} min). Call 108 or 112 immediately if critical.`
            : language === 'hi'
              ? `आपातकाल पहचाना गया (${detectedCondition})। कृपया तुरंत 108 या 112 पर कॉल करें और नीचे अपना पिकअप स्थान दर्ज करें ताकि एम्बुलेंस तुरंत भेजी जा सके।`
              : `Urgent emergency detected (${detectedCondition}). Call 108 or 112 right away, and enter your exact pickup landmark below to dispatch an ambulance immediately.`;

        res.json({
          reply,
          cards: { emergencyCard: card },
          bypassedLlm: true,
        } satisfies ChatApiResponse);
        return;
      }

      // ---------------------------------------------------------------------
      // Quota-Safe In-Memory Cache for Identical Standalone Searches (60s TTL)
      // ---------------------------------------------------------------------
      const trimmedHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const isStandaloneLookup = trimmedHistory.length === 0;
      const chatCacheKey = `chat:${language}:${rawMessage.toLowerCase()}`;

      if (isStandaloneLookup) {
        const cachedChat = getCachedValue<ChatApiResponse>(chatCacheKey);
        if (cachedChat) {
          res.json({ ...cachedChat, cached: true });
          return;
        }
      }

      // ---------------------------------------------------------------------
      // Gemini Free Tier Call (`gemini-3.5-flash-lite` + 7 Tools + 6-msg Window)
      // ---------------------------------------------------------------------
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          reply:
            'ApnaCare AI needs a GEMINI_API_KEY configured in the server environment (Settings > Secrets). You can still use the Emergency Ambulance and quick booking tools anytime.',
          error: 'MISSING_API_KEY',
        } satisfies ChatApiResponse);
        return;
      }

      const model = getGeminiModel();
      const contents: Content[] = trimmedHistory
        .filter((m) => m && typeof m.text === 'string' && m.text.trim().length > 0)
        .map((m) => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.text.trim().slice(0, 600) }],
        }));

      const languageHint =
        language === 'hi'
          ? '\n[Reply in simple Hindi]'
          : language === 'kn'
            ? '\n[Reply in simple Kannada or simple English]'
            : '';

      contents.push({
        role: 'user',
        parts: [{ text: `${rawMessage.slice(0, 600)}${languageHint}` }],
      });

      const collectedCards: ChatRichPayload = {};
      const config = {
        systemInstruction: SYSTEM_INSTRUCTION,
        maxOutputTokens: 520,
        tools: [{ functionDeclarations: SEVACARE_TOOL_DECLARATIONS }],
      };

      let response = await ai.models.generateContent({
        model,
        contents,
        config,
      });

      // Up to 2 tool-calling rounds so search_hospitals -> get_doctor_slots works cleanly
      for (let round = 0; round < 2; round++) {
        const functionCalls = response.functionCalls;
        if (!functionCalls || functionCalls.length === 0) {
          break;
        }

        const modelTurn = response.candidates?.[0]?.content;
        if (modelTurn) {
          contents.push(modelTurn);
        }

        const responseParts = functionCalls.map((call) => {
          const toolName = call.name || '';
          const args = (call.args ?? {}) as Record<string, unknown>;
          const toolResult = executeToolCall(toolName, args, collectedCards);
          return {
            functionResponse: {
              id: call.id,
              name: toolName,
              response: toolResult,
            },
          };
        });

        contents.push({
          role: 'user',
          parts: responseParts,
        });

        response = await ai.models.generateContent({
          model,
          contents,
          config,
        });
      }

      const replyText =
        response.text?.trim() ||
        (Object.keys(collectedCards).length > 0
          ? 'Here are the details I found for you. Please select an option below.'
          : 'How can I help you with hospitals, blood banks, or emergency ambulances today?');

      const finalResponse: ChatApiResponse = {
        reply: replyText,
        cards: Object.keys(collectedCards).length > 0 ? collectedCards : undefined,
        bypassedLlm: false,
      };

      // Cache non-user-specific read lookups (skip caching bookings/dispatches)
      if (
        isStandaloneLookup &&
        !collectedCards.bookingConfirmation &&
        !collectedCards.emergencyCard &&
        !collectedCards.donorAlertCard
      ) {
        setCachedValue(chatCacheKey, finalResponse);
      }

      res.json(finalResponse);
    } catch (err) {
      if (isRateLimitError(err)) {
        res.status(429).json({
          reply:
            'ApnaCare AI is temporarily busy on the free tier limit. Please wait a few seconds and tap Retry, or use the quick Hospital / Blood / Ambulance buttons.',
          error: 'RATE_LIMITED',
          retryAfterSeconds: 15,
        } satisfies ChatApiResponse);
        return;
      }

      if (isAuthError(err)) {
        res.status(403).json({
          reply:
            'Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
          error: 'API_KEY_INVALID',
        } satisfies ChatApiResponse);
        return;
      }

      console.error('[ApnaCare Chat Error]', err);
      res.status(500).json({
        reply:
          'Sorry, ApnaCare AI hit a temporary connection error. Please try again in a moment.',
        error: 'INTERNAL_ERROR',
      } satisfies ChatApiResponse);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ApnaCare server running on http://0.0.0.0:${port} (model: ${getGeminiModel()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ApnaCare server:', err);
  process.exit(1);
});
