import type { Metadata } from 'next';
import { ChangePasswordForm } from '@/features/auth/components/ChangePasswordForm';

export const metadata: Metadata = {
  title: 'Change Password | SEIMS',
};

export default function ChangePasswordPage() {
  return <ChangePasswordForm />;
}
