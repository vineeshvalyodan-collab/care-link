import {
  AmbulanceStatus,
  AmbulanceVehicleType,
  DepartmentId,
  EmergencyType,
  Language,
} from '../types/healthcare';

export interface TranslationDictionary {
  appName: string;
  nav: {
    appointments: string;
    blood: string;
    ambulance: string;
    authority: string;
    languageLabel: string;
    themeBright: string;
    themeDark: string;
    themeToggleLabel: string;
  };
  departments: Record<DepartmentId, string>;
  appointments: {
    heading: string;
    subheading: string;
    searchPlaceholder: string;
    stateLabel: string;
    allStates: string;
    departmentLabel: string;
    allDepartments: string;
    resetFilters: string;
    hospitalsFound: string;
    kmAway: string;
    slotsLeftToday: string;
    noSlotsLeft: string;
    nextAvailable: string;
    bookSlot: string;
    fullyBooked: string;
    emptyTitle: string;
    emptyDescription: string;
    recentBookingsTitle: string;
    tokenLabel: string;
    modal: {
      title: string;
      close: string;
      department: string;
      patientName: string;
      patientNamePlaceholder: string;
      age: string;
      agePlaceholder: string;
      phone: string;
      phonePlaceholder: string;
      preferredSlot: string;
      confirmBooking: string;
      cancel: string;
      confirmedTitle: string;
      confirmedSubtitle: string;
      digitalToken: string;
      hospital: string;
      patient: string;
      timeSlot: string;
      done: string;
      errors: {
        nameRequired: string;
        ageInvalid: string;
        phoneInvalid: string;
        slotRequired: string;
      };
    };
  };
  blood: {
    heading: string;
    subheading: string;
    activeRequestsTitle: string;
    postRequestTitle: string;
    criticalUrgency: string;
    scheduledUrgency: string;
    unitsNeededLabel: string;
    unitsPledgedLabel: string;
    unitsProgress: string;
    pledgeButton: string;
    fulfilledLabel: string;
    postedJustNow: string;
    requestPostedBanner: string;
    form: {
      caseLabel: string;
      casePlaceholder: string;
      bloodGroup: string;
      unitsNeeded: string;
      hospitalName: string;
      hospitalPlaceholder: string;
      urgencyLevel: string;
      submitButton: string;
      errors: {
        caseRequired: string;
        hospitalRequired: string;
        unitsInvalid: string;
      };
    };
    eligibility: {
      title: string;
      subtitle: string;
      q1: string;
      q2: string;
      q3: string;
      yes: string;
      no: string;
      confirmPledge: string;
      cancel: string;
      notEligibleTitle: string;
      notEligibleGuidance: string;
      reviewAnswers: string;
      close: string;
      pledgeSuccessTitle: string;
      pledgeSuccessMessage: string;
      hospitalContactNote: string;
      done: string;
      answerAllPrompt: string;
    };
  };
  ambulance: {
    heading: string;
    subheading: string;
    formTitle: string;
    fleetTitle: string;
    patientName: string;
    patientNamePlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    pickupLocation: string;
    pickupPlaceholder: string;
    destinationHospital: string;
    nearestHospitalOption: string;
    emergencyType: string;
    dispatchButton: string;
    noUnitsAvailable: string;
    etaMinutes: string;
    baseAreaLabel: string;
    emergencyTypes: Record<EmergencyType, string>;
    vehicleTypes: Record<AmbulanceVehicleType, { short: string; label: string }>;
    statuses: Record<AmbulanceStatus, string>;
    errors: {
      nameRequired: string;
      phoneInvalid: string;
      pickupRequired: string;
    };
    dispatchCard: {
      activeHeading: string;
      arrivedHeading: string;
      dispatchId: string;
      assignedUnit: string;
      estimatedArrival: string;
      pickup: string;
      destination: string;
      patient: string;
      emergency: string;
      markArrived: string;
      cancelDispatch: string;
      cancelConfirmPrompt: string;
      keepActive: string;
      confirmCancel: string;
      arrivedNotice: string;
      newRequestButton: string;
    };
  };
  common: {
    years: string;
    units: string;
    pressEscHint: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    appName: 'ApnaCare',
    nav: {
      appointments: 'Book Hospital Appointment',
      blood: 'Urgent Blood & Donation',
      ambulance: 'Emergency Ambulance',
      authority: 'Authority Portal',
      languageLabel: 'Language',
      themeBright: 'Bright',
      themeDark: 'Dark',
      themeToggleLabel: 'Switch color theme',
    },
    departments: {
      general_medicine: 'General Medicine',
      cardiology: 'Cardiology',
      orthopedics: 'Orthopedics',
      pediatrics: 'Pediatrics',
      neurology: 'Neurology',
      maternity: 'Maternity Care',
    },
    appointments: {
      heading: 'Book a Hospital Appointment',
      subheading: 'Find nearby hospitals, check live slot counts by department, and receive an instant appointment token.',
      searchPlaceholder: 'Search by hospital name, city, or state...',
      stateLabel: 'State',
      allStates: 'States',
      departmentLabel: 'Department',
      allDepartments: 'All Departments',
      resetFilters: 'Reset Filters',
      hospitalsFound: 'hospitals available',
      kmAway: 'km away',
      slotsLeftToday: 'slots left today',
      noSlotsLeft: 'No slots left today',
      nextAvailable: 'Next slot',
      bookSlot: 'Book Slot',
      fullyBooked: 'Fully Booked',
      emptyTitle: 'No matching hospitals found',
      emptyDescription: 'Try clearing your search or changing the selected state or department.',
      recentBookingsTitle: 'Your Confirmed Tokens Today',
      tokenLabel: 'Token',
      modal: {
        title: 'Book Appointment Slot',
        close: 'Close',
        department: 'Medical Department',
        patientName: 'Patient Name',
        patientNamePlaceholder: 'Enter full name',
        age: 'Age',
        agePlaceholder: 'Years',
        phone: 'Phone Number',
        phonePlaceholder: '10-digit mobile number',
        preferredSlot: 'Preferred Time Slot',
        confirmBooking: 'Confirm Appointment',
        cancel: 'Cancel',
        confirmedTitle: 'Appointment Confirmed',
        confirmedSubtitle: 'Show this digital token ID at the hospital reception desk.',
        digitalToken: 'Appointment Token ID',
        hospital: 'Hospital',
        patient: 'Patient',
        timeSlot: 'Time Slot',
        done: 'Done',
        errors: {
          nameRequired: 'Please enter the patient name.',
          ageInvalid: 'Enter a valid age between 1 and 120.',
          phoneInvalid: 'Enter a valid 10-digit phone number.',
          slotRequired: 'Please select an available time slot.',
        },
      },
    },
    blood: {
      heading: 'Urgent Blood Requests & Donation',
      subheading: 'Respond to critical hospital blood needs after a quick eligibility check, or post an urgent request.',
      activeRequestsTitle: 'Active Urgent Blood Requests',
      postRequestTitle: 'Post Urgent Blood Request',
      criticalUrgency: 'Critical - Within 2 Hours',
      scheduledUrgency: 'Scheduled',
      unitsNeededLabel: 'Needed',
      unitsPledgedLabel: 'Pledged',
      unitsProgress: 'units pledged',
      pledgeButton: 'Pledge to Donate',
      fulfilledLabel: 'Target Met',
      postedJustNow: 'Just now',
      requestPostedBanner: 'Urgent blood request posted and added to the live board.',
      form: {
        caseLabel: 'Patient / Case Label',
        casePlaceholder: 'e.g., Surgery Standby — Ward 2A',
        bloodGroup: 'Blood Group Needed',
        unitsNeeded: 'Units Needed',
        hospitalName: 'Hospital Name',
        hospitalPlaceholder: 'Enter hospital name',
        urgencyLevel: 'Urgency Level',
        submitButton: 'Post Blood Request',
        errors: {
          caseRequired: 'Please describe the patient or case label.',
          hospitalRequired: 'Please enter the hospital name.',
          unitsInvalid: 'Enter between 1 and 10 units.',
        },
      },
      eligibility: {
        title: 'Quick Donor Eligibility Check',
        subtitle: 'Please confirm these 3 quick health questions before pledging to donate.',
        q1: 'Was your last blood donation more than 90 days ago (or is this your first time)?',
        q2: 'Are you feeling healthy, rested, and free of fever or infection today?',
        q3: 'Are you between 18 and 65 years of age?',
        yes: 'Yes',
        no: 'No',
        confirmPledge: 'Confirm Donation Pledge',
        cancel: 'Cancel',
        notEligibleTitle: 'Unable to Donate Right Now',
        notEligibleGuidance:
          'Thank you for wanting to help. For both your safety and the patient’s safety, donors must be aged 18–65, feeling completely well today, and have waited at least 90 days since their previous donation. You can still help by sharing this request with friends or family.',
        reviewAnswers: 'Review Answers',
        close: 'Close',
        pledgeSuccessTitle: 'Thank You for Pledging',
        pledgeSuccessMessage: 'Your unit pledge has been recorded for this hospital request.',
        hospitalContactNote: 'Please carry a valid photo ID when visiting the hospital blood bank.',
        done: 'Done',
        answerAllPrompt: 'Please answer all three questions to continue.',
      },
    },
    ambulance: {
      heading: 'Emergency Ambulance Dispatch',
      subheading: 'Request immediate ambulance dispatch and view nearby response units.',
      formTitle: 'Request Emergency Ambulance',
      fleetTitle: 'Nearby Ambulance Units',
      patientName: 'Patient Name',
      patientNamePlaceholder: 'Name of person needing help',
      phone: 'Caller Phone Number',
      phonePlaceholder: '10-digit mobile number',
      pickupLocation: 'Pickup Location / Landmark',
      pickupPlaceholder: 'Street address, apartment, or nearest landmark',
      destinationHospital: 'Destination Hospital',
      nearestHospitalOption: 'Nearest Available Emergency Hospital',
      emergencyType: 'Emergency Type',
      dispatchButton: 'Dispatch Ambulance Now',
      noUnitsAvailable: 'All sample ambulance units are currently dispatched. Mark an active unit as arrived or cancel to test another dispatch.',
      etaMinutes: 'min ETA',
      baseAreaLabel: 'Stationed',
      emergencyTypes: {
        cardiac: 'Cardiac / Chest Pain',
        trauma: 'Accident / Trauma',
        maternity: 'Maternity Emergency',
        general: 'General Medical',
      },
      vehicleTypes: {
        BLS: { short: 'BLS', label: 'Basic Life Support' },
        ALS: { short: 'ALS', label: 'Advanced Life Support' },
        ICU: { short: 'ICU', label: 'Mobile Intensive Care' },
      },
      statuses: {
        available: 'Available',
        en_route: 'En Route',
        dispatched: 'Dispatched',
      },
      errors: {
        nameRequired: 'Please enter the patient name.',
        phoneInvalid: 'Enter a valid 10-digit phone number.',
        pickupRequired: 'Please enter the pickup location or landmark.',
      },
      dispatchCard: {
        activeHeading: 'Ambulance Dispatched — Help is on the Way',
        arrivedHeading: 'Ambulance Arrived at Pickup Location',
        dispatchId: 'Dispatch ID',
        assignedUnit: 'Assigned Unit',
        estimatedArrival: 'Estimated Arrival',
        pickup: 'Pickup Location',
        destination: 'Destination Hospital',
        patient: 'Patient',
        emergency: 'Emergency Type',
        markArrived: 'Mark Arrived',
        cancelDispatch: 'Cancel Dispatch',
        cancelConfirmPrompt: 'Are you sure you want to cancel this emergency dispatch?',
        keepActive: 'Keep Dispatch Active',
        confirmCancel: 'Yes, Cancel Dispatch',
        arrivedNotice: 'This dispatch has been marked as arrived and the unit status has been updated.',
        newRequestButton: 'Start New Request',
      },
    },
    common: {
      years: 'yrs',
      units: 'units',
      pressEscHint: 'Press Esc to close',
    },
  },

  kn: {
    appName: 'ಅಪ್ನಾಕೇರ್',
    nav: {
      appointments: 'ಆಸ್ಪತ್ರೆ ಭೇಟಿ ಬುಕಿಂಗ್',
      blood: 'ತುರ್ತು ರಕ್ತ ಮತ್ತು ದಾನ',
      ambulance: 'ತುರ್ತು ಆಂಬ್ಯುಲೆನ್ಸ್',
      authority: 'ಅಧಿಕಾರಿ ಪೋರ್ಟಲ್',
      languageLabel: 'ಭಾಷೆ',
      themeBright: 'ಬ್ರೈಟ್',
      themeDark: 'ಡಾರ್ಕ್',
      themeToggleLabel: 'ಥೀಮ್ ಬದಲಾಯಿಸಿ',
    },
    departments: {
      general_medicine: 'ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ',
      cardiology: 'ಹೃದ್ರೋಗ ವಿಭಾಗ',
      orthopedics: 'ಮೂಳೆ ಮತ್ತು ಕೀಲು ವಿಭಾಗ',
      pediatrics: 'ಮಕ್ಕಳ ವಿಭಾಗ',
      neurology: 'ನರರೋಗ ವಿಭಾಗ',
      maternity: 'ಪ್ರಸೂತಿ ಮತ್ತು ಮಹಿಳಾ ಆರೈಕೆ',
    },
    appointments: {
      heading: 'ಆಸ್ಪತ್ರೆ ಭೇಟಿ ಸಮಯ ಬುಕ್ ಮಾಡಿ',
      subheading: 'ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗಳನ್ನು ಹುಡುಕಿ, ವಿಭಾಗವಾರು ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳನ್ನು ನೋಡಿ ಮತ್ತು ತಕ್ಷಣ ಟೋಕನ್ ಪಡೆಯಿರಿ.',
      searchPlaceholder: 'ಆಸ್ಪತ್ರೆ ಹೆಸರು, ನಗರ ಅಥವಾ ರಾಜ್ಯ ಹುಡುಕಿ...',
      stateLabel: 'ರಾಜ್ಯ',
      allStates: 'ರಾಜ್ಯಗಳು',
      departmentLabel: 'ವಿಭಾಗ',
      allDepartments: 'ಎಲ್ಲಾ ವಿಭಾಗಗಳು',
      resetFilters: 'ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ',
      hospitalsFound: 'ಆಸ್ಪತ್ರೆಗಳು ಲಭ್ಯವಿವೆ',
      kmAway: 'ಕಿ.ಮೀ ದೂರ',
      slotsLeftToday: 'ಸ್ಲಾಟ್‌ಗಳು ಇಂದು ಲಭ್ಯ',
      noSlotsLeft: 'ಇಂದು ಸ್ಲಾಟ್‌ಗಳು ಖಾಲಿಯಾಗಿವೆ',
      nextAvailable: 'ಮುಂದಿನ ಸಮಯ',
      bookSlot: 'ಸ್ಲಾಟ್ ಬುಕ್ ಮಾಡಿ',
      fullyBooked: 'ಎಲ್ಲಾ ಸ್ಲಾಟ್‌ಗಳು ಭರ್ತಿ',
      emptyTitle: 'ಯಾವುದೇ ಆಸ್ಪತ್ರೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
      emptyDescription: 'ದಯವಿಟ್ಟು ಹುಡುಕಾಟ ಪದ ಅಥವಾ ಆಯ್ಕೆ ಮಾಡಿದ ರಾಜ್ಯ ಮತ್ತು ವಿಭಾಗವನ್ನು ಬದಲಾಯಿಸಿ.',
      recentBookingsTitle: 'ಇಂದು ಬುಕ್ ಆದ ನಿಮ್ಮ ಟೋಕನ್‌ಗಳು',
      tokenLabel: 'ಟೋಕನ್',
      modal: {
        title: 'ಭೇಟಿ ಸಮಯ ಬುಕ್ ಮಾಡಿ',
        close: 'ಮುಚ್ಚಿ',
        department: 'ವೈದ್ಯಕೀಯ ವಿಭಾಗ',
        patientName: 'ರೋಗಿಯ ಹೆಸರು',
        patientNamePlaceholder: 'ಪೂರ್ಣ ಹೆಸರು ನಮೂದಿಸಿ',
        age: 'ವಯಸ್ಸು',
        agePlaceholder: 'ವರ್ಷಗಳು',
        phone: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
        phonePlaceholder: '10 ಅಂಕಿಯ ಫೋನ್ ಸಂಖ್ಯೆ',
        preferredSlot: 'ಬೇಕಾದ ಸಮಯ ಆಯ್ಕೆಮಾಡಿ',
        confirmBooking: 'ಬುಕಿಂಗ್ ದೃಢೀಕರಿಸಿ',
        cancel: 'ರದ್ದುಮಾಡಿ',
        confirmedTitle: 'ಬುಕಿಂಗ್ ದೃಢಪಟ್ಟಿದೆ',
        confirmedSubtitle: 'ಆಸ್ಪತ್ರೆಯ ಸ್ವಾಗತ ಕೇಂದ್ರದಲ್ಲಿ ಈ ಡಿಜಿಟಲ್ ಟೋಕನ್ ಸಂಖ್ಯೆಯನ್ನು ತೋರಿಸಿ.',
        digitalToken: 'ಡಿಜಿಟಲ್ ಟೋಕನ್ ಸಂಖ್ಯೆ',
        hospital: 'ಆಸ್ಪತ್ರೆ',
        patient: 'ರೋಗಿ',
        timeSlot: 'ಭೇಟಿ ಸಮಯ',
        done: 'ಮುಗಿಯಿತು',
        errors: {
          nameRequired: 'ದಯವಿಟ್ಟು ರೋಗಿಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.',
          ageInvalid: '1 ರಿಂದ 120 ರೊಳಗಿನ ಸರಿಯಾದ ವಯಸ್ಸು ನಮೂದಿಸಿ.',
          phoneInvalid: 'ಸರಿಯಾದ 10 ಅಂಕಿಯ ಫೋನ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.',
          slotRequired: 'ದಯವಿಟ್ಟು ಲಭ್ಯವಿರುವ ಸಮಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
        },
      },
    },
    blood: {
      heading: 'ತುರ್ತು ರಕ್ತದ ಬೇಡಿಕೆ ಮತ್ತು ದಾನ',
      subheading: 'ತ್ವರಿತ ಅರ್ಹತಾ ಪರಿಶೀಲನೆಯ ನಂತರ ರಕ್ತದಾನಕ್ಕೆ ಪ್ರತಿಜ್ಞೆ ಮಾಡಿ ಅಥವಾ ಹೊಸ ತುರ್ತು ಬೇಡಿಕೆ ಪ್ರಕಟಿಸಿ.',
      activeRequestsTitle: 'ಸಕ್ರಿಯ ತುರ್ತು ರಕ್ತದ ಬೇಡಿಕೆಗಳು',
      postRequestTitle: 'ತುರ್ತು ರಕ್ತದ ಬೇಡಿಕೆ ಪ್ರಕಟಿಸಿ',
      criticalUrgency: 'ಅತಿ ತುರ್ತು - 2 ಗಂಟೆಯೊಳಗೆ',
      scheduledUrgency: 'ನಿಗದಿತ ಅಗತ್ಯ',
      unitsNeededLabel: 'ಅಗತ್ಯ',
      unitsPledgedLabel: 'ಪ್ರತಿಜ್ಞೆ',
      unitsProgress: 'ಯೂನಿಟ್‌ಗಳು ಲಭ್ಯವಾಗಿದೆ',
      pledgeButton: 'ರಕ್ತದಾನಕ್ಕೆ ಪ್ರತಿಜ್ಞೆ ಮಾಡಿ',
      fulfilledLabel: 'ಅಗತ್ಯ ಪೂರ್ಣಗೊಂಡಿದೆ',
      postedJustNow: 'ಈಗಷ್ಟೇ ಪ್ರಕಟಿಸಲಾಗಿದೆ',
      requestPostedBanner: 'ನಿಮ್ಮ ತುರ್ತು ರಕ್ತದ ಬೇಡಿಕೆಯನ್ನು ಪಟ್ಟಿಗೆ ಸೇರಿಸಲಾಗಿದೆ.',
      form: {
        caseLabel: 'ರೋಗಿ / ಪ್ರಕರಣದ ವಿವರ',
        casePlaceholder: 'ಉದಾ: ಶಸ್ತ್ರಚಿಕಿತ್ಸೆ ಅಗತ್ಯ — ವಾರ್ಡ್ 2A',
        bloodGroup: 'ಬೇಕಾದ ರಕ್ತದ ಗುಂಪು',
        unitsNeeded: 'ಬೇಕಾದ ಯೂನಿಟ್‌ಗಳು',
        hospitalName: 'ಆಸ್ಪತ್ರೆಯ ಹೆಸರು',
        hospitalPlaceholder: 'ಆಸ್ಪತ್ರೆಯ ಹೆಸರು ನಮೂದಿಸಿ',
        urgencyLevel: 'ತುರ್ತು ಮಟ್ಟ',
        submitButton: 'ಬೇಡಿಕೆ ಪ್ರಕಟಿಸಿ',
        errors: {
          caseRequired: 'ದಯವಿಟ್ಟು ಪ್ರಕರಣದ ವಿವರ ನಮೂದಿಸಿ.',
          hospitalRequired: 'ದಯವಿಟ್ಟು ಆಸ್ಪತ್ರೆಯ ಹೆಸರು ನಮೂದಿಸಿ.',
          unitsInvalid: '1 ರಿಂದ 10 ರೊಳಗಿನ ಯೂನಿಟ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.',
        },
      },
      eligibility: {
        title: 'ರಕ್ತದಾನ ಅರ್ಹತಾ ಪರಿಶೀಲನೆ',
        subtitle: 'ರಕ್ತದಾನಕ್ಕೆ ಪ್ರತಿಜ್ಞೆ ಮಾಡುವ ಮೊದಲು ಈ 3 ಸರಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ.',
        q1: 'ನಿಮ್ಮ ಹಿಂದಿನ ರಕ್ತದಾನವು 90 ದಿನಗಳಿಗಿಂತ ಹಿಂದೆ ಆಗಿದೆಯೇ (ಅಥವಾ ಇದು ಮೊದಲ ಬಾರಿಯೇ)?',
        q2: 'ನೀವು ಇಂದು ಆರೋಗ್ಯವಾಗಿದ್ದೀರಾ ಮತ್ತು ಯಾವುದೇ ಜ್ವರ ಅಥವಾ ಸೋಂಕು ಇಲ್ಲವೇ?',
        q3: 'ನಿಮ್ಮ ವಯಸ್ಸು 18 ರಿಂದ 65 ವರ್ಷಗಳ ಒಳಗಿದೆಯೇ?',
        yes: 'ಹೌದು',
        no: 'ಇಲ್ಲ',
        confirmPledge: 'ರಕ್ತದಾನ ದೃಢೀಕರಿಸಿ',
        cancel: 'ರದ್ದುಮಾಡಿ',
        notEligibleTitle: 'ಈಗ ರಕ್ತದಾನ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ',
        notEligibleGuidance:
          'ಸಹಾಯ ಮಾಡಲು ಮುಂದೆ ಬಂದಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ಮತ್ತು ರೋಗಿಯ ಸುರಕ್ಷತೆಗಾಗಿ ದಾನಿಗಳು 18–65 ವಯಸ್ಸಿನವರಾಗಿರಬೇಕು, ಇಂದು ಸಂಪೂರ್ಣ ಆರೋಗ್ಯವಾಗಿರಬೇಕು ಮತ್ತು ಕಳೆದ ದಾನದಿಂದ 90 ದಿನಗಳು ಕಳೆದಿರಬೇಕು. ದಯವಿಟ್ಟು ಈ ಬೇಡಿಕೆಯನ್ನು ಸ್ನೇಹಿತರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ.',
        reviewAnswers: 'ಉತ್ತರ ಪರಿಶೀಲಿಸಿ',
        close: 'ಮುಚ್ಚಿ',
        pledgeSuccessTitle: 'ನಿಮ್ಮ ಸಹಾಯಕ್ಕೆ ಧನ್ಯವಾದಗಳು',
        pledgeSuccessMessage: 'ಈ ಆಸ್ಪತ್ರೆಯ ಬೇಡಿಕೆಗೆ ನಿಮ್ಮ ರಕ್ತದಾನ ಪ್ರತಿಜ್ಞೆ ದಾಖಲಾಗಿದೆ.',
        hospitalContactNote: 'ರಕ್ತ ನಿಧಿಗೆ ಭೇಟಿ ನೀಡುವಾಗ ಮಾನ್ಯ ಗುರುತಿನ ಚೀಟಿ ತೆಗೆದುಕೊಂಡು ಹೋಗಿ.',
        done: 'ಮುಗಿಯಿತು',
        answerAllPrompt: 'ಮುಂದುವರಿಯಲು ದಯವಿಟ್ಟು ಮೂರು ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ.',
      },
    },
    ambulance: {
      heading: 'ತುರ್ತು ಆಂಬ್ಯುಲೆನ್ಸ್ ಸೇವೆ',
      subheading: 'ತಕ್ಷಣ ಆಂಬ್ಯುಲೆನ್ಸ್ ಕಳುಹಿಸಲು ವಿನಂತಿಸಿ ಮತ್ತು ಹತ್ತಿರದ ವಾಹನಗಳ ಸ್ಥಿತಿ ನೋಡಿ.',
      formTitle: 'ತುರ್ತು ಆಂಬ್ಯುಲೆನ್ಸ್ ವಿನಂತಿ',
      fleetTitle: 'ಹತ್ತಿರದ ಆಂಬ್ಯುಲೆನ್ಸ್ ವಾಹನಗಳು',
      patientName: 'ರೋಗಿಯ ಹೆಸರು',
      patientNamePlaceholder: 'ಸಹಾಯ ಅಗತ್ಯವಿರುವವರ ಹೆಸರು',
      phone: 'ಸಂಪರ್ಕ ಫೋನ್ ಸಂಖ್ಯೆ',
      phonePlaceholder: '10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
      pickupLocation: 'ಪಿಕ್‌ಅಪ್ ಸ್ಥಳ / ಗುರುತು',
      pickupPlaceholder: 'ವಿಳಾಸ ಅಥವಾ ಹತ್ತಿರದ ಪ್ರಮುಖ ಸ್ಥಳ',
      destinationHospital: 'ತಲುಪಬೇಕಾದ ಆಸ್ಪತ್ರೆ',
      nearestHospitalOption: 'ಹತ್ತಿರದ ತುರ್ತು ಆಸ್ಪತ್ರೆ',
      emergencyType: 'ತುರ್ತು ಪರಿಸ್ಥಿತಿಯ ವಿಧ',
      dispatchButton: 'ತಕ್ಷಣ ಆಂಬ್ಯುಲೆನ್ಸ್ ಕಳುಹಿಸಿ',
      noUnitsAvailable: 'ಎಲ್ಲಾ ಆಂಬ್ಯುಲೆನ್ಸ್ ವಾಹನಗಳು ಈಗಾಗಲೇ ಕರ್ತವ್ಯದಲ್ಲಿವೆ. ಮತ್ತೊಂದು ವಿನಂತಿಗಾಗಿ ಸಕ್ರಿಯ ವಿನಂತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ ಅಥವಾ ರದ್ದುಗೊಳಿಸಿ.',
      etaMinutes: 'ನಿಮಿಷದಲ್ಲಿ ತಲುಪುತ್ತದೆ',
      baseAreaLabel: 'ನೆಲೆ',
      emergencyTypes: {
        cardiac: 'ಹೃದಯ / ಎದೆ ನೋವು',
        trauma: 'ಅಪಘಾತ / ಗಾಯ',
        maternity: 'ಪ್ರಸೂತಿ ತುರ್ತು',
        general: 'ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ',
      },
      vehicleTypes: {
        BLS: { short: 'BLS', label: 'ಮೂಲ ಜೀವ ರಕ್ಷಣಾ ವಾಹನ' },
        ALS: { short: 'ALS', label: 'ಉನ್ನತ ಜೀವ ರಕ್ಷಣಾ ವಾಹನ' },
        ICU: { short: 'ICU', label: 'ಸಂಚಾರಿ ಐಸಿಯು ವಾಹನ' },
      },
      statuses: {
        available: 'ಲಭ್ಯವಿದೆ',
        en_route: 'ದಾರಿಯಲ್ಲಿದೆ',
        dispatched: 'ಕಳುಹಿಸಲಾಗಿದೆ',
      },
      errors: {
        nameRequired: 'ದಯವಿಟ್ಟು ರೋಗಿಯ ಹೆಸರು ನಮೂದಿಸಿ.',
        phoneInvalid: 'ಸರಿಯಾದ 10 ಅಂಕಿಯ ಫೋನ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.',
        pickupRequired: 'ದಯವಿಟ್ಟು ಪಿಕ್‌ಅಪ್ ಸ್ಥಳ ಅಥವಾ ಗುರುತು ನಮೂದಿಸಿ.',
      },
      dispatchCard: {
        activeHeading: 'ಆಂಬ್ಯುಲೆನ್ಸ್ ಕಳುಹಿಸಲಾಗಿದೆ — ಸಹಾಯ ದಾರಿಯಲ್ಲಿದೆ',
        arrivedHeading: 'ಆಂಬ್ಯುಲೆನ್ಸ್ ಸ್ಥಳಕ್ಕೆ ತಲುಪಿದೆ',
        dispatchId: 'ಡಿಸ್ಪ್ಯಾಚ್ ಸಂಖ್ಯೆ',
        assignedUnit: 'ನಿಯೋಜಿತ ವಾಹನ',
        estimatedArrival: 'ಅಂದಾಜು ಆಗಮನ',
        pickup: 'ಪಿಕ್‌ಅಪ್ ಸ್ಥಳ',
        destination: 'ತಲುಪುವ ಆಸ್ಪತ್ರೆ',
        patient: 'ರೋಗಿ',
        emergency: 'ತುರ್ತು ವಿಧ',
        markArrived: 'ತಲುಪಿದೆ ಎಂದು ಗುರುತಿಸಿ',
        cancelDispatch: 'ರದ್ದುಗೊಳಿಸಿ',
        cancelConfirmPrompt: 'ಈ ತುರ್ತು ಆಂಬ್ಯುಲೆನ್ಸ್ ವಿನಂತಿಯನ್ನು ನಿಜವಾಗಿಯೂ ರದ್ದುಗೊಳಿಸಬೇಕೇ?',
        keepActive: 'ಮುಂದುವರಿಸಿ',
        confirmCancel: 'ಹೌದು, ರದ್ದುಗೊಳಿಸಿ',
        arrivedNotice: 'ಆಂಬ್ಯುಲೆನ್ಸ್ ತಲುಪಿದೆ ಎಂದು ದಾಖಲಿಸಲಾಗಿದೆ ಮತ್ತು ವಾಹನದ ಸ್ಥಿತಿ ನವೀಕರಿಸಲಾಗಿದೆ.',
        newRequestButton: 'ಹೊಸ ವಿನಂತಿ ಪ್ರಾರಂಭಿಸಿ',
      },
    },
    common: {
      years: 'ವರ್ಷ',
      units: 'ಯೂನಿಟ್',
      pressEscHint: 'ಮುಚ್ಚಲು Esc ಒತ್ತಿರಿ',
    },
  },

  hi: {
    appName: 'अपनाकेयर',
    nav: {
      appointments: 'अस्पताल अपॉइंटमेंट बुक करें',
      blood: 'आपातकालीन रक्त और दान',
      ambulance: 'आपातकालीन एम्बुलेंस',
      authority: 'अधिकारी पोर्टल',
      languageLabel: 'भाषा',
      themeBright: 'ब्राइट',
      themeDark: 'डार्क',
      themeToggleLabel: 'थीम बदलें',
    },
    departments: {
      general_medicine: 'सामान्य चिकित्सा',
      cardiology: 'हृदय रोग विभाग',
      orthopedics: 'हड्डी और जोड़ रोग',
      pediatrics: 'बाल रोग विभाग',
      neurology: 'तंत्रिका रोग विभाग',
      maternity: 'मातृत्व देखभाल',
    },
    appointments: {
      heading: 'अस्पताल अपॉइंटमेंट बुक करें',
      subheading: 'नज़दीकी अस्पताल खोजें, विभाग के अनुसार उपलब्ध स्लॉट देखें और तुरंत डिजिटल टोकन प्राप्त करें।',
      searchPlaceholder: 'अस्पताल के नाम, शहर या राज्य से खोजें...',
      stateLabel: 'राज्य',
      allStates: 'राज्य',
      departmentLabel: 'विभाग',
      allDepartments: 'सभी विभाग',
      resetFilters: 'फ़िल्टर रीसेट करें',
      hospitalsFound: 'अस्पताल उपलब्ध',
      kmAway: 'किमी दूर',
      slotsLeftToday: 'स्लॉट आज उपलब्ध',
      noSlotsLeft: 'आज कोई स्लॉट उपलब्ध नहीं',
      nextAvailable: 'अगला समय',
      bookSlot: 'स्लॉट बुक करें',
      fullyBooked: 'सभी स्लॉट भरे हैं',
      emptyTitle: 'कोई अस्पताल नहीं मिला',
      emptyDescription: 'कृपया अपनी खोज बदलें या चुने गए राज्य और विभाग को रीसेट करें।',
      recentBookingsTitle: 'आज के आपके पक्के टोकन',
      tokenLabel: 'टोकन',
      modal: {
        title: 'अपॉइंटमेंट स्लॉट बुक करें',
        close: 'बंद करें',
        department: 'चिकित्सा विभाग',
        patientName: 'मरीज़ का नाम',
        patientNamePlaceholder: 'पूरा नाम दर्ज करें',
        age: 'उम्र',
        agePlaceholder: 'वर्ष',
        phone: 'फ़ोन नंबर',
        phonePlaceholder: '10 अंकों का मोबाइल नंबर',
        preferredSlot: 'पसंदीदा समय चुनें',
        confirmBooking: 'अपॉइंटमेंट पक्का करें',
        cancel: 'रद्द करें',
        confirmedTitle: 'अपॉइंटमेंट पक्का हो गया',
        confirmedSubtitle: 'अस्पताल के रिसेप्शन डेस्क पर यह डिजिटल टोकन नंबर दिखाएं।',
        digitalToken: 'अपॉइंटमेंट टोकन आईडी',
        hospital: 'अस्पताल',
        patient: 'मरीज़',
        timeSlot: 'समय स्लॉट',
        done: 'हो गया',
        errors: {
          nameRequired: 'कृपया मरीज़ का नाम दर्ज करें।',
          ageInvalid: 'कृपया 1 से 120 के बीच सही उम्र दर्ज करें।',
          phoneInvalid: 'कृपया सही 10 अंकों का फ़ोन नंबर दर्ज करें।',
          slotRequired: 'कृपया उपलब्ध समय स्लॉट चुनें।',
        },
      },
    },
    blood: {
      heading: 'आपातकालीन रक्त अनुरोध और दान',
      subheading: 'संक्षिप्त पात्रता जांच के बाद ज़रूरतमंद मरीज़ों के लिए रक्तदान का संकल्प लें या नया अनुरोध जोड़ें।',
      activeRequestsTitle: 'सक्रिय आपातकालीन रक्त अनुरोध',
      postRequestTitle: 'आपातकालीन रक्त अनुरोध पोस्ट करें',
      criticalUrgency: 'अति आवश्यक - 2 घंटे के भीतर',
      scheduledUrgency: 'निर्धारित आवश्यकता',
      unitsNeededLabel: 'आवश्यक',
      unitsPledgedLabel: 'संकल्पित',
      unitsProgress: 'यूनिट संकल्पित',
      pledgeButton: 'रक्तदान का संकल्प लें',
      fulfilledLabel: 'लक्ष्य पूरा हुआ',
      postedJustNow: 'अभी पोस्ट किया गया',
      requestPostedBanner: 'आपातकालीन रक्त अनुरोध सफलतापूर्वक लाइव सूची में जोड़ दिया गया है।',
      form: {
        caseLabel: 'मरीज़ / केस विवरण',
        casePlaceholder: 'जैसे: सर्जरी सहायता — वार्ड 2A',
        bloodGroup: 'आवश्यक रक्त समूह',
        unitsNeeded: 'आवश्यक यूनिट',
        hospitalName: 'अस्पताल का नाम',
        hospitalPlaceholder: 'अस्पताल का नाम दर्ज करें',
        urgencyLevel: 'आवश्यकता स्तर',
        submitButton: 'रक्त अनुरोध पोस्ट करें',
        errors: {
          caseRequired: 'कृपया मरीज़ या केस का विवरण दर्ज करें।',
          hospitalRequired: 'कृपया अस्पताल का नाम दर्ज करें।',
          unitsInvalid: 'कृपया 1 से 10 के बीच यूनिट दर्ज करें।',
        },
      },
      eligibility: {
        title: 'त्वरित रक्तदाता पात्रता जांच',
        subtitle: 'रक्तदान का संकल्प लेने से पहले कृपया इन 3 आसान सवालों के जवाब दें।',
        q1: 'क्या आपका पिछला रक्तदान 90 दिन से अधिक पहले हुआ था (या यह पहली बार है)?',
        q2: 'क्या आप आज पूरी तरह स्वस्थ हैं और आपको कोई बुखार या संक्रमण नहीं है?',
        q3: 'क्या आपकी उम्र 18 से 65 वर्ष के बीच है?',
        yes: 'हाँ',
        no: 'नहीं',
        confirmPledge: 'रक्तदान संकल्प पक्का करें',
        cancel: 'रद्द करें',
        notEligibleTitle: 'अभी रक्तदान नहीं कर सकते',
        notEligibleGuidance:
          'मदद करने की इच्छा के लिए धन्यवाद। आपकी और मरीज़ की सुरक्षा के लिए रक्तदाता की उम्र 18–65 वर्ष होनी चाहिए, आज पूरी तरह स्वस्थ होना चाहिए और पिछले रक्तदान को कम से कम 90 दिन हो चुके होने चाहिए। आप इस अनुरोध को अपने परिचितों के साथ साझा करके भी मदद कर सकते हैं।',
        reviewAnswers: 'उत्तर बदलें',
        close: 'बंद करें',
        pledgeSuccessTitle: 'आपके सहयोग के लिए धन्यवाद',
        pledgeSuccessMessage: 'इस अस्पताल के अनुरोध के लिए आपका रक्तदान संकल्प दर्ज कर लिया गया है।',
        hospitalContactNote: 'कृपया अस्पताल के ब्लड बैंक जाते समय मान्य पहचान पत्र साथ रखें।',
        done: 'हो गया',
        answerAllPrompt: 'आगे बढ़ने के लिए कृपया तीनों प्रश्नों के उत्तर दें।',
      },
    },
    ambulance: {
      heading: 'आपातकालीन एम्बुलेंस सेवा',
      subheading: 'तुरंत एम्बुलेंस भेजने का अनुरोध करें और नज़दीकी वाहनों की स्थिति देखें।',
      formTitle: 'आपातकालीन एम्बुलेंस बुलाएं',
      fleetTitle: 'नज़दीकी एम्बुलेंस वाहन',
      patientName: 'मरीज़ का नाम',
      patientNamePlaceholder: 'जिन्हें सहायता चाहिए उनका नाम',
      phone: 'संपर्क फ़ोन नंबर',
      phonePlaceholder: '10 अंकों का मोबाइल नंबर',
      pickupLocation: 'पिकअप स्थान / लैंडमार्क',
      pickupPlaceholder: 'पता, अपार्टमेंट या नज़दीकी प्रमुख स्थान',
      destinationHospital: 'गंतव्य अस्पताल',
      nearestHospitalOption: 'नज़दीकी उपलब्ध आपातकालीन अस्पताल',
      emergencyType: 'आपातकाल का प्रकार',
      dispatchButton: 'तुरंत एम्बुलेंस भेजें',
      noUnitsAvailable: 'सभी नमूना एम्बुलेंस वाहन अभी व्यस्त हैं। नया अनुरोध करने के लिए सक्रिय एम्बुलेंस को पहुँचा हुआ चिह्नित करें या रद्द करें।',
      etaMinutes: 'मिनट में आगमन',
      baseAreaLabel: 'स्थान',
      emergencyTypes: {
        cardiac: 'हृदय / सीने में दर्द',
        trauma: 'दुर्घटना / चोट',
        maternity: 'प्रसूति आपातकाल',
        general: 'सामान्य चिकित्सा',
      },
      vehicleTypes: {
        BLS: { short: 'BLS', label: 'बेसिक लाइफ सपोर्ट' },
        ALS: { short: 'ALS', label: 'एडवांस्ड लाइफ सपोर्ट' },
        ICU: { short: 'ICU', label: 'मोबाइल आईसीयू' },
      },
      statuses: {
        available: 'उपलब्ध',
        en_route: 'रास्ते में',
        dispatched: 'भेजी गई',
      },
      errors: {
        nameRequired: 'कृपया मरीज़ का नाम दर्ज करें।',
        phoneInvalid: 'कृपया सही 10 अंकों का फ़ोन नंबर दर्ज करें।',
        pickupRequired: 'कृपया पिकअप स्थान या लैंडमार्क दर्ज करें।',
      },
      dispatchCard: {
        activeHeading: 'एम्बुलेंस भेज दी गई है — मदद रास्ते में है',
        arrivedHeading: 'एम्बुलेंस पिकअप स्थान पर पहुँच गई है',
        dispatchId: 'डिस्पैच आईडी',
        assignedUnit: 'नियुक्त वाहन',
        estimatedArrival: 'अनुमानित आगमन',
        pickup: 'पिकअप स्थान',
        destination: 'गंतव्य अस्पताल',
        patient: 'मरीज़',
        emergency: 'आपातकाल प्रकार',
        markArrived: 'पहुँची हुई चिह्नित करें',
        cancelDispatch: 'डिस्पैच रद्द करें',
        cancelConfirmPrompt: 'क्या आप वाकई इस आपातकालीन एम्बुलेंस डिस्पैच को रद्द करना चाहते हैं?',
        keepActive: 'सक्रिय रखें',
        confirmCancel: 'हाँ, रद्द करें',
        arrivedNotice: 'इस डिस्पैच को पहुँचा हुआ चिह्नित कर दिया गया है और वाहन की स्थिति अपडेट हो गई है।',
        newRequestButton: 'नया अनुरोध शुरू करें',
      },
    },
    common: {
      years: 'वर्ष',
      units: 'यूनिट',
      pressEscHint: 'बंद करने के लिए Esc दबाएं',
    },
  },
};
