'use client';

import { useState } from 'react';
import { PlacementManagementPage } from '@/features/department-head/components/PlacementManagementPage';
import { PlacementRunsPage } from '@/features/department-head/components/PlacementRunsPage';
import { Button } from '@/components/ui/button';

type PlacementTab = 'runs' | 'history';

export default function DepartmentHeadPlacementsPage() {
  const [tab, setTab] = useState<PlacementTab>('runs');

  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b border-border">
        <Button
          type="button"
          variant={tab === 'runs' ? 'primary' : 'ghost'}
          className="rounded-b-none"
          onClick={() => setTab('runs')}
        >
          Placement Runs
        </Button>
        <Button
          type="button"
          variant={tab === 'history' ? 'primary' : 'ghost'}
          className="rounded-b-none"
          onClick={() => setTab('history')}
        >
          Placement Run History
        </Button>
      </div>

      {tab === 'runs' ? <PlacementRunsPage /> : <PlacementManagementPage />}
    </div>
  );
}
