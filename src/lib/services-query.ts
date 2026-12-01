import { queryOptions } from '@tanstack/react-query';
import { listServices } from './services.functions';
export const servicesOptions = (year: number) => queryOptions({
  queryKey: ['services', year], queryFn: () => listServices({ data: { year } }), staleTime: 30_000,
});