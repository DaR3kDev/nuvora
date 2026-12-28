import { useState } from 'react';
import { type UseFormReturn, useFieldArray } from 'react-hook-form';
import type { SalaryPlan } from '~/entities/salary-plan';

import { newPart, type PartValues, type PlanValues } from './values';

/** The parts of the plan in its form, one of them open at most, and what can be done with them. */
export function useParts({
  control,
  getValues,
  setValue,
}: UseFormReturn<PlanValues, unknown, SalaryPlan>) {
  /** Id of the part being edited. The rest show only their summary. */
  const [openId, setOpenId] = useState<string | null>(null);
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'parts',
    keyName: 'key',
  });

  function add() {
    const part = newPart();
    append(part, { shouldFocus: false });
    setOpenId(part.id);
  }

  /** Without any, it starts with an empty one. */
  function replaceAll(parts: PartValues[]) {
    setOpenId(null);
    replace(parts);
    if (parts.length === 0) add();
  }

  /** Turns a category on or off in a part, taking it from the one that had it. */
  function toggleCategory(index: number, id: string) {
    getValues('parts').forEach(({ categoryIds }, position) => {
      const has = categoryIds.includes(id);
      if (has) {
        setValue(
          `parts.${position}.categoryIds`,
          categoryIds.filter((other) => other !== id),
        );
      } else if (position === index) {
        setValue(`parts.${position}.categoryIds`, [...categoryIds, id]);
      }
    });
  }

  return { fields, openId, setOpenId, add, remove, replaceAll, toggleCategory };
}
