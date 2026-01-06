export type PlanKey = 'PRUEBA' | 'BASICO' | 'PRO' | 'ENTERPRISE';

export interface PlanConfig {
  label: string;
  maxUsers: number;
  color: string; // Tailwind color class base, e.g. 'emerald', 'sky'
}

export const PLAN_LIMITS: Record<PlanKey, PlanConfig> = {
  PRUEBA: {
    label: 'Plan Prueba',
    maxUsers: 10,
    color: 'amber',
  },
  BASICO: {
    label: 'Plan Básico',
    maxUsers: 30,
    color: 'sky',
  },
  PRO: {
    label: 'Plan PRO',
    maxUsers: 100,
    color: 'emerald',
  },
  ENTERPRISE: {
    label: 'Plan Enterprise',
    maxUsers: 5000,
    color: 'violet',
  },
};
