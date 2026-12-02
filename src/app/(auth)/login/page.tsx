import { Suspense } from 'react';
import { LoginForm } from './_components/login-form';
import { AuthFormSkeleton } from '@/components/loading/auth-form-skeleton';

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}
