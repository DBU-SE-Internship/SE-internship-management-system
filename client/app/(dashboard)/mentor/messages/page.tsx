import { Suspense } from 'react';
import { MentorMessagesView } from '@/features/mentor/components/MentorMessagesView';

export const instant = false;

export default function MentorMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">Loading messages...</div>
      }
    >
      <MentorMessagesView />
    </Suspense>
  );
}
