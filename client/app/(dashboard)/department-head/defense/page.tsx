import type { Metadata } from 'next';
import { DefenseManagementPage } from '@/features/department-head/components/DefenseManagementPage';

export const metadata: Metadata = {
  title: 'Defense Management | SEIMS',
};

export default function DepartmentHeadDefensePage() {
  return <DefenseManagementPage />;
}
