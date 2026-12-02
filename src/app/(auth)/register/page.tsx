import { Suspense } from 'react';
import { RegisterForm } from './_components/register-form';
import { AuthFormSkeleton } from '@/components/loading/auth-form-skeleton';

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton register />}>
      <RegisterForm />
    </Suspense>
  );
}
