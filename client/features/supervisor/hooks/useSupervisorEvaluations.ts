'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchSupervisorEvaluations,
  getSupervisorErrorMessage,
} from '../api/supervisor.api';
import type { SupervisorEvaluationListItem } from '../types/supervisor.types';

export function useSupervisorEvaluations() {
  const [items, setItems] = useState<SupervisorEvaluationListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSupervisorEvaluations();
      setItems(data);
    } catch (err: unknown) {
      setError(
        getSupervisorErrorMessage(err, 'Failed to load supervisor evaluations.')
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchSupervisorEvaluations()
      .then((data) => {
        if (active) {
          setItems(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(
              err,
              'Failed to load supervisor evaluations.'
            )
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    items,
    isLoading,
    error,
    refresh: load,
  };
}
