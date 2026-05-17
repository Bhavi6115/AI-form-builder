import { useState, useCallback } from 'react';

export type Route =
  | { page: 'dashboard' }
  | { page: 'builder'; formId?: string }
  | { page: 'fill'; formId: string }
  | { page: 'analytics'; formId: string };

export function useRouter() {
  const [route, setRoute] = useState<Route>({ page: 'dashboard' });

  const navigate = useCallback((newRoute: Route) => {
    setRoute(newRoute);
    window.scrollTo(0, 0);
  }, []);

  return { route, navigate };
}
