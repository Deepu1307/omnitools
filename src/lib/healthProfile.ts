export interface HealthProfile {
  unitSystem: 'metric' | 'imperial';
  gender: 'male' | 'female';
  age: number;
  heightCm: number;
  weightKg: number;
}

const STORAGE_KEY = 'localkit_health_profile_v1';

export const DEFAULT_HEALTH_PROFILE: HealthProfile = {
  unitSystem: 'metric',
  gender: 'male',
  age: 28,
  heightCm: 175,
  weightKg: 70,
};

export function loadHealthProfile(): HealthProfile {
  if (typeof window === 'undefined') return DEFAULT_HEALTH_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HEALTH_PROFILE;
    const parsed = JSON.parse(raw) as Partial<HealthProfile>;
    return {
      unitSystem: parsed.unitSystem === 'imperial' ? 'imperial' : 'metric',
      gender: parsed.gender === 'female' ? 'female' : 'male',
      age: typeof parsed.age === 'number' && parsed.age >= 5 && parsed.age <= 120 ? parsed.age : 28,
      heightCm:
        typeof parsed.heightCm === 'number' && parsed.heightCm >= 50 && parsed.heightCm <= 260
          ? parsed.heightCm
          : 175,
      weightKg:
        typeof parsed.weightKg === 'number' && parsed.weightKg >= 15 && parsed.weightKg <= 350
          ? parsed.weightKg
          : 70,
    };
  } catch {
    return DEFAULT_HEALTH_PROFILE;
  }
}

export function saveHealthProfile(patch: Partial<HealthProfile>): HealthProfile {
  const current = loadHealthProfile();
  const next: HealthProfile = { ...current, ...patch };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}
