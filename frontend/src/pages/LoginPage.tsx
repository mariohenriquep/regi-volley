import { useMutation } from '@tanstack/react-query';
import { type SubmitEvent, useState } from 'react';
import { Link } from 'react-router';
import { ErrorAlert } from '@/components/ErrorAlert';
import { useAuth } from '@/auth/context';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { t } from '@/i18n';
import { DevQuickLogin } from './DevQuickLogin';

/** Sign in. On success the PublicOnly guard sends the user where they were heading. */
export function LoginPage() {
  const { login, logout, logoutFailed } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signIn = useMutation({
    mutationFn: (credentials: { email: string; password: string }) =>
      login(credentials.email, credentials.password),
  });

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    signIn.mutate({ email, password });
  };

  return (
    <div className="grid gap-4">
      {logoutFailed && (
        <Alert variant="destructive">
          <AlertDescription>
            <p>{t.login.signOutFailed}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => {
                void logout();
              }}
            >
              {t.common.tryAgain}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-xl font-semibold">{t.login.title}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" method="post" onSubmit={onSubmit} noValidate>
            <div className="grid gap-2">
              <Label htmlFor="email">{t.login.email}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                }}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">{t.login.password}</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                }}
              />
            </div>
            {signIn.error && <ErrorAlert error={signIn.error} />}
            <Button type="submit" size="lg" className="h-11" disabled={signIn.isPending}>
              {signIn.isPending ? t.login.submitting : t.login.submit}
            </Button>
          </form>
          {/* Development only: Vite replaces import.meta.env.DEV with false in the production build, which drops this. */}
          {import.meta.env.DEV && (
            <div className="mt-4">
              <DevQuickLogin
                disabled={signIn.isPending}
                onPick={(pickedEmail, pickedPassword) => {
                  setEmail(pickedEmail);
                  setPassword(pickedPassword);
                  signIn.mutate({ email: pickedEmail, password: pickedPassword });
                }}
              />
            </div>
          )}
        </CardContent>
        <CardFooter className="grid gap-2 text-sm">
          <Link to="/forgot-password" className="w-fit text-primary underline underline-offset-4">
            {t.login.forgotPassword}
          </Link>
          <Link to="/register" className="w-fit text-primary underline underline-offset-4">
            {t.login.registerAssociation}
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
