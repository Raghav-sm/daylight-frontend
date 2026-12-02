'use client';

import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { getGoogleAuthErrorMessage } from '@/features/auth/api';
import { useGoogleAuthStatus, useStartPasswordSetup, useUpdatePassword } from '@/features/auth/data';
import { ApiError } from '@/lib/api-client';

export function PasswordCardSkeleton() {
  return (
    <Card aria-busy="true">
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <Skeleton className="h-4 w-52" />
      </CardHeader>
      <CardContent className="flex justify-end">
        <Skeleton className="h-9 w-32" />
      </CardContent>
    </Card>
  );
}

export function PasswordCard() {
  const searchParams = useSearchParams();
  const statusQuery = useGoogleAuthStatus();
  const startSetup = useStartPasswordSetup();
  const [formOpen, setFormOpen] = useState<boolean | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const status = statusQuery.data;
  if (statusQuery.isPending) return <PasswordCardSkeleton />;

  const hasPassword = status?.hasPassword ?? false;
  const setupReady = status?.passwordSetupReady ?? false;
  const action = hasPassword ? 'Change password' : 'Set password';
  const confirmed = searchParams.get('password') === 'confirmed';
  const showForm = (formOpen ?? (confirmed && setupReady)) && (hasPassword || setupReady);
  const passwordError = searchParams.get('password_error');
  const setupError = startSetup.error instanceof ApiError
    ? startSetup.error.message
    : startSetup.isError ? 'Could not connect to Google. Try again.' : null;
  const confirmationError = passwordError === 'session_mismatch'
    ? 'Sign in again to confirm your Google account.'
    : getGoogleAuthErrorMessage(passwordError)
      ?? (confirmed && !setupReady ? 'Your Google confirmation expired. Confirm again to set your password.' : null);

  async function confirmWithGoogle() {
    try {
      const result = await startSetup.mutateAsync();
      window.location.assign(result.authorizationUrl);
    } catch {
      // The error is shown in the card.
    }
  }

  function start() {
    setNotice(null);
    if (hasPassword || setupReady) {
      setFormOpen(true);
    } else {
      void confirmWithGoogle();
    }
  }

  return (
    <Card id="password" className="scroll-mt-4">
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>
          {hasPassword ? 'Manage the password you use to sign in to Daylight.' : 'Add email and password as a sign-in option.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!status ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="alert" className="text-sm text-destructive">Could not load your password settings.</p>
            <Button type="button" variant="secondary" onClick={() => void statusQuery.refetch()}>Try again</Button>
          </div>
        ) : (
          <>
            {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
            {!hasPassword && (setupError || confirmationError) && (
              <p role="alert" className="text-sm text-destructive">{setupError ?? confirmationError}</p>
            )}
            {showForm ? (
              <PasswordForm
                hasPassword={hasPassword}
                onCancel={() => {
                  setFormOpen(false);
                  if (!hasPassword) void statusQuery.refetch();
                }}
                onSaved={() => {
                  setFormOpen(false);
                  setNotice(hasPassword ? 'Password changed.' : 'Password set. You can now sign in with email and password.');
                }}
                onConfirmAgain={confirmWithGoogle}
                confirming={startSetup.isPending}
              />
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-3">
                {!hasPassword && (
                  <p className="mr-auto text-sm text-muted-foreground">
                    {status.linked && status.configured
                      ? 'Confirm your linked Google account to get started.'
                      : 'Google sign-in must be available to set your first password.'}
                  </p>
                )}
                <Button
                  type="button"
                  disabled={startSetup.isPending || (!hasPassword && !setupReady && (!status.linked || !status.configured))}
                  onClick={start}
                >
                  {startSetup.isPending ? 'Opening Google…' : action}
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PasswordForm({
  hasPassword, onCancel, onSaved, onConfirmAgain, confirming,
}: {
  hasPassword: boolean;
  onCancel: () => void;
  onSaved: () => void;
  onConfirmAgain: () => void;
  confirming: boolean;
}) {
  const updatePassword = useUpdatePassword();
  const [error, setError] = useState<string | null>(null);
  const needsConfirmation = !hasPassword && updatePassword.error instanceof ApiError && updatePassword.error.status === 403;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updatePassword.reset();
    setError(null);
    const fields = new FormData(event.currentTarget);
    const newPassword = String(fields.get('newPassword') ?? '');
    if (newPassword !== fields.get('confirmPassword')) {
      setError('The new passwords do not match.');
      return;
    }
    try {
      await updatePassword.mutateAsync({
        newPassword,
        ...(hasPassword && { currentPassword: String(fields.get('currentPassword') ?? '') }),
      });
      onSaved();
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Could not save your password. Try again.');
    }
  }

  return (
    <form className="grid gap-4" onSubmit={save}>
      {hasPassword && (
        <div className="grid gap-2">
          <label htmlFor="current-password" className="text-sm font-medium">Current password</label>
          <Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required />
        </div>
      )}
      <div className="grid gap-2">
        <label htmlFor="new-password" className="text-sm font-medium">New password</label>
        <Input id="new-password" name="newPassword" type="password" autoComplete="new-password" aria-describedby="password-length" minLength={12} maxLength={128} required />
        <p id="password-length" className="text-xs text-muted-foreground">Use 12 to 128 characters.</p>
      </div>
      <div className="grid gap-2">
        <label htmlFor="confirm-password" className="text-sm font-medium">Confirm new password</label>
        <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
      </div>
      {hasPassword && (
        <p className="text-sm text-muted-foreground">Changing your password signs you out of other browsers.</p>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" disabled={updatePassword.isPending || confirming} onClick={onCancel}>Cancel</Button>
        {needsConfirmation ? (
          <Button type="button" disabled={confirming} onClick={onConfirmAgain}>
            {confirming ? 'Opening Google…' : 'Confirm with Google again'}
          </Button>
        ) : (
          <Button type="submit" disabled={updatePassword.isPending}>
            {updatePassword.isPending ? 'Saving…' : hasPassword ? 'Change password' : 'Save password'}
          </Button>
        )}
      </div>
    </form>
  );
}
