import { route } from '~/server/http/route';
import { pocketRepository } from '~/server/repositories/pockets';
import { recurringRepository } from '~/server/repositories/recurring';

/** What has a date and nobody records: the app asks for it when it opens. */
export const POST = route(async ({ userId }) => {
  // First the incomes: the contributions may need that money.
  const recorded = await recurringRepository.run(userId);
  const contributed = await pocketRepository.runSchedule(userId);
  return { made: recorded.made + contributed.made };
});
