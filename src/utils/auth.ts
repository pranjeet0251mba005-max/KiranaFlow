import { AuthSession, OnboarderProfile, StoreProfile } from '../types';

export type LoginRoleTab = 'SHOPKEEPER' | 'ADMIN';

export interface AuthResult {
  ok: boolean;
  session?: AuthSession;
  error?: string;
}

/**
 * Determines whether the authenticated workspace may be rendered.
 * When false, the application strictly gates behind the login screen.
 */
export function isAppUnlocked(session: AuthSession | null): session is AuthSession {
  return Boolean(session && session.profileId && session.loginId);
}

/**
 * Pure, case-sensitive password authentication for Shopkeeper & Admin/Onboarder roles.
 */
export function authenticateLogin(params: {
  role: LoginRoleTab;
  loginId: string;
  password: string;
  stores: StoreProfile[];
  onboarders: OnboarderProfile[];
}): AuthResult {
  const cleanId = params.loginId.trim();
  const rawPassword = params.password;

  if (!cleanId || !rawPassword) {
    return {
      ok: false,
      error: 'Please enter both Login ID and Password.',
    };
  }

  if (params.role === 'SHOPKEEPER') {
    if (params.stores.length === 0) {
      return {
        ok: false,
        error:
          'No shop accounts are onboarded yet. Please sign in as Admin / Onboarder first to provision a store.',
      };
    }

    const foundStore = params.stores.find(
      (s) => s.loginId.toLowerCase() === cleanId.toLowerCase()
    );

    if (!foundStore) {
      return {
        ok: false,
        error: `No shop found with Login ID "${cleanId}". Please check your ID or contact your Regional Onboarder.`,
      };
    }

    if (foundStore.password !== rawPassword) {
      return {
        ok: false,
        error: 'Incorrect password. Password is case-sensitive.',
      };
    }

    return {
      ok: true,
      session: {
        role: 'SHOPKEEPER',
        profileId: foundStore.id,
        loginId: foundStore.loginId,
        displayName: foundStore.ownerName,
        businessName: foundStore.name,
      },
    };
  }

  const foundAdmin = params.onboarders.find(
    (o) => o.loginId.toLowerCase() === cleanId.toLowerCase()
  );

  if (!foundAdmin) {
    return {
      ok: false,
      error: `No Admin/Onboarder account found with ID "${cleanId}".`,
    };
  }

  if (foundAdmin.password !== rawPassword) {
    return {
      ok: false,
      error: 'Incorrect Admin password. Access denied.',
    };
  }

  return {
    ok: true,
    session: {
      role: 'ADMIN',
      profileId: foundAdmin.id,
      loginId: foundAdmin.loginId,
      displayName: foundAdmin.name,
      businessName: `${foundAdmin.role} — ${foundAdmin.zone}`,
    },
  };
}
