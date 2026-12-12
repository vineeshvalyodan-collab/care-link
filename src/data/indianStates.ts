export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

export const INDIAN_UNION_TERRITORIES = [
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

export type IndianStateOrUT =
  | (typeof INDIAN_STATES)[number]
  | (typeof INDIAN_UNION_TERRITORIES)[number];

export const ALL_INDIAN_STATES_AND_UTS: readonly IndianStateOrUT[] = [
  ...INDIAN_STATES,
  ...INDIAN_UNION_TERRITORIES,
];

const CITY_TO_STATE: Record<string, IndianStateOrUT> = {
  bengaluru: 'Karnataka',
  bangalore: 'Karnataka',
  mysuru: 'Karnataka',
  mysore: 'Karnataka',
  mangaluru: 'Karnataka',
  mangalore: 'Karnataka',
  hubli: 'Karnataka',
  hubballi: 'Karnataka',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  mumbai: 'Maharashtra',
  pune: 'Maharashtra',
  nagpur: 'Maharashtra',
  nashik: 'Maharashtra',
  thane: 'Maharashtra',
  chennai: 'Tamil Nadu',
  coimbatore: 'Tamil Nadu',
  madurai: 'Tamil Nadu',
  hyderabad: 'Telangana',
  warangal: 'Telangana',
  kolkata: 'West Bengal',
  howrah: 'West Bengal',
  siliguri: 'West Bengal',
  ahmedabad: 'Gujarat',
  surat: 'Gujarat',
  vadodara: 'Gujarat',
  rajkot: 'Gujarat',
  kochi: 'Kerala',
  cochin: 'Kerala',
  thiruvananthapuram: 'Kerala',
  kozhikode: 'Kerala',
  lucknow: 'Uttar Pradesh',
  kanpur: 'Uttar Pradesh',
  varanasi: 'Uttar Pradesh',
  noida: 'Uttar Pradesh',
  agra: 'Uttar Pradesh',
  jaipur: 'Rajasthan',
  udaipur: 'Rajasthan',
  jodhpur: 'Rajasthan',
  patna: 'Bihar',
  bhopal: 'Madhya Pradesh',
  indore: 'Madhya Pradesh',
  chandigarh: 'Chandigarh',
  ludhiana: 'Punjab',
  amritsar: 'Punjab',
  gurugram: 'Haryana',
  gurgaon: 'Haryana',
  faridabad: 'Haryana',
  bhubaneswar: 'Odisha',
  cuttack: 'Odisha',
  guwahati: 'Assam',
  visakhapatnam: 'Andhra Pradesh',
  vijayawada: 'Andhra Pradesh',
  tirupati: 'Andhra Pradesh',
  raipur: 'Chhattisgarh',
  ranchi: 'Jharkhand',
  dehradun: 'Uttarakhand',
  shimla: 'Himachal Pradesh',
  panaji: 'Goa',
  srinagar: 'Jammu and Kashmir',
  jammu: 'Jammu and Kashmir',
  leh: 'Ladakh',
  puducherry: 'Puducherry',
  pondicherry: 'Puducherry',
  imphal: 'Manipur',
  shillong: 'Meghalaya',
  aizawl: 'Mizoram',
  kohima: 'Nagaland',
  gangtok: 'Sikkim',
  agartala: 'Tripura',
  itanagar: 'Arunachal Pradesh',
};

export function inferIndianState(
  city?: string,
  area?: string,
  explicitState?: string
): string {
  if (explicitState && explicitState.trim().length > 0) {
    return explicitState.trim();
  }

  const normalizedCity = (city ?? '').trim().toLowerCase();
  if (normalizedCity && CITY_TO_STATE[normalizedCity]) {
    return CITY_TO_STATE[normalizedCity];
  }

  const exactMatch = ALL_INDIAN_STATES_AND_UTS.find(
    (s) =>
      s.toLowerCase() === normalizedCity ||
      s.toLowerCase() === (area ?? '').trim().toLowerCase()
  );
  if (exactMatch) return exactMatch;

  return 'Karnataka';
}
