import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useRef, useState, type FormEvent } from 'react';
import { btnPrimary, textLink } from '../styles/ui';

function SignupPage() {
  const { t } = useTranslation();
  const { signup, currentUser, isLoading } = useAuth();
  const navigate = useNavigate();
  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoading) {
    return (
      <p className="p-page text-muted" aria-live="polite">
        {t('common.loading')}
      </p>
    );
  }

  if (currentUser) {
    return (
      <div className="p-page">
        <p>{t('signup.alreadyLoggedIn')}</p>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMismatch(false);
    setEmailTaken(false);
    setNetworkError(false);
    setIsSubmitting(true);

    const password = passwordRef.current?.value ?? '';
    const confirmPassword = confirmPasswordRef.current?.value ?? '';

    if (password !== confirmPassword) {
      setPasswordMismatch(true);
      setIsSubmitting(false);
      return;
    }

    const firstName = firstNameRef.current?.value.trim() ?? '';
    const lastName = lastNameRef.current?.value.trim() ?? '';
    const email = emailRef.current?.value.trim() ?? '';

    try {
      const result = await signup(email, password, firstName, lastName);

      if (result === 'duplicate') {
        setEmailTaken(true);
        return;
      }

      navigate('/add');
    } catch {
      setNetworkError(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass =
    'block mb-4 py-3 px-4 w-full border border-success rounded-button bg-surface-raised text-foreground cursor-pointer';

  const labelClass =
    'block mt-4 mb-1 text-sm font-medium text-foreground';

  return (
    <div className="p-page max-w-92.5">
      <h1 className="m-0 text-3xl font-bold text-foreground">
        {t('signup.title')}
      </h1>
      <p className="mt-1 text-muted">{t('signup.instructions')}</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="signup-first-name" className={labelClass}>
          {t('signup.firstName')}
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        </label>
        <input
          required
          className={inputClass}
          type="text"
          placeholder={t('signup.firstNamePlaceholder')}
          id="signup-first-name"
          ref={firstNameRef}
          autoComplete="given-name"
          disabled={isSubmitting}
        />
        <label htmlFor="signup-last-name" className={labelClass}>
          {t('signup.lastName')}
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        </label>
        <input
          required
          className={inputClass}
          type="text"
          placeholder={t('signup.lastNamePlaceholder')}
          id="signup-last-name"
          ref={lastNameRef}
          autoComplete="family-name"
          disabled={isSubmitting}
        />
        <label htmlFor="signup-email" className={labelClass}>
          {t('signup.email')}
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        </label>
        <input
          required
          className={inputClass}
          type="email"
          placeholder={t('signup.emailPlaceholder')}
          id="signup-email"
          ref={emailRef}
          autoComplete="email"
          disabled={isSubmitting}
        />
        <label htmlFor="signup-password" className={labelClass}>
          {t('signup.password')}
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        </label>
        <input
          required
          className={inputClass}
          type="password"
          placeholder={t('signup.passwordPlaceholder')}
          id="signup-password"
          ref={passwordRef}
          autoComplete="new-password"
          disabled={isSubmitting}
        />
        <label htmlFor="signup-confirm-password" className={labelClass}>
          {t('signup.confirmPassword')}
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        </label>
        <input
          required
          className={inputClass}
          type="password"
          placeholder={t('signup.confirmPasswordPlaceholder')}
          id="signup-confirm-password"
          ref={confirmPasswordRef}
          autoComplete="new-password"
          disabled={isSubmitting}
        />
        {passwordMismatch ? (
          <p
            id="signup-password-mismatch"
            className="mt-3 text-sm text-danger"
            role="alert"
          >
            {t('signup.passwordMismatch')}
          </p>
        ) : null}
        {emailTaken ? (
          <p id="signup-email-taken" className="mt-3 text-sm text-danger" role="alert">
            {t('signup.emailTaken')}
          </p>
        ) : null}
        {networkError ? (
          <p className="mt-3 text-sm text-danger" role="alert">
            {t('signup.networkError')}
          </p>
        ) : null}
        <button
          type="submit"
          className={`${btnPrimary} block w-full mt-4`}
          disabled={isSubmitting}
        >
          {isSubmitting ? t('signup.submitting') : t('signup.submit')}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {t('signup.hasAccount')}{' '}
        <Link to="/login" className={textLink}>
          {t('signup.logIn')}
        </Link>
      </p>
    </div>
  );
}

export default SignupPage;
