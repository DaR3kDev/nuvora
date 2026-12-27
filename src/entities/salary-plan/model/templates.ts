import type { SalaryPart } from './salary-plan';

type TemplatePart = Pick<SalaryPart, 'name' | 'percent' | 'kind'> & {
  /** Names of the categories Nuvora creates by itself. */
  categories: string[];
};

const rule = (needs: number, wants: number, savings: number): TemplatePart[] => [
  {
    name: 'Necesidades',
    percent: needs,
    kind: 'spend',
    categories: ['Mercado', 'Transporte', 'Vivienda', 'Servicios', 'Salud'],
  },
  {
    name: 'Deseos',
    percent: wants,
    kind: 'spend',
    categories: ['Restaurantes', 'Otros gastos'],
  },
  { name: 'Ahorro y deudas', percent: savings, kind: 'save', categories: [] },
];

/** Starting points for a new plan. Everything in them can be renamed, changed or removed. */
export const salaryTemplates: { name: string; parts: TemplatePart[] }[] = [
  { name: '50/30/20', parts: rule(50, 30, 20) },
  { name: '60/20/20', parts: rule(60, 20, 20) },
  { name: '70/20/10', parts: rule(70, 20, 10) },
  { name: 'Desde cero', parts: [] },
];
