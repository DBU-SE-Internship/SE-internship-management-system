import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function LoginPortalSelectorPage() {
  return (
    <Card className="w-full max-w-md border-t-4 border-t-primary">
      <CardHeader className="text-center">
        <div className="mb-1 flex justify-center">
          <Badge variant="primary">SEIMS Authentication</Badge>
        </div>
        <CardTitle>Choose Your Sign-In Portal</CardTitle>
        <CardDescription>
          Select the portal corresponding to your institutional or industry
          partner account.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Link
          href="/insider/login"
          className={buttonVariants({
            variant: 'primary',
            size: 'lg',
            className: 'w-full',
          })}
        >
          University Portal (Insiders)
        </Link>
        <Link
          href="/partner/login"
          className={buttonVariants({
            variant: 'secondary',
            size: 'lg',
            className: 'w-full',
          })}
        >
          Industry Partner Portal (Outsiders)
        </Link>
      </CardContent>
    </Card>
  );
}
