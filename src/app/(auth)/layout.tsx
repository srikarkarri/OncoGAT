import Link from 'next/link';
import { Target } from 'lucide-react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
      <Link href="/" className="flex items-center space-x-2 mb-8 font-headline text-2xl font-semibold text-primary">
        <Target className="h-8 w-8" />
        <span>OncoPrecisionAI</span>
      </Link>
      {children}
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Empowering oncology with precision insights.
      </p>
    </div>
  );
}
