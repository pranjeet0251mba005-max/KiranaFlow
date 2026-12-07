import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticateLogin, isAppUnlocked } from './auth';
import { INITIAL_ONBOARDERS } from '../data/initialData';
import { StoreProfile } from '../types';

const SAMPLE_STORE: StoreProfile = {
  id: 'store-karni-01',
  loginId: 'karni.store',
  password: 'KarniPassword@1',
  name: 'Karni Store',
  ownerName: 'Bhairon Singh',
  phone: '9829011223',
  city: 'Bikaner',
  address: 'Station Road',
  gstin: '08AAAAA0000A1Z5',
  fssai: '10019011000123',
  upiId: 'karnistore@icici',
  mapsUrl: 'https://maps.google.com/?q=Bikaner',
  tier: 'Pro',
  status: 'ACTIVE',
  licenseDaysLeft: 30,
  expiryDateString: '15 Dec 2026',
  monthlyRevenue: 0,
  totalInvoices: 0,
  outstandingKhata: 0,
};

test('isAppUnlocked keeps app locked when session is null and unlocks on valid session', () => {
  assert.equal(isAppUnlocked(null), false);
  assert.equal(
    isAppUnlocked({
      role: 'ADMIN',
      profileId: 'master-pranjeet',
      loginId: 'Pranjeet',
      displayName: 'Pranjeet',
    }),
    true
  );
});

test('authenticateLogin enforces case-sensitive passwords for Admin Pranjeet', () => {
  const wrongCase = authenticateLogin({
    role: 'ADMIN',
    loginId: 'Pranjeet',
    password: 'pranjeet161',
    stores: [],
    onboarders: INITIAL_ONBOARDERS,
  });
  assert.equal(wrongCase.ok, false);

  const wrongId = authenticateLogin({
    role: 'ADMIN',
    loginId: 'unknownAdmin',
    password: 'Pranjeet161',
    stores: [],
    onboarders: INITIAL_ONBOARDERS,
  });
  assert.equal(wrongId.ok, false);

  const valid = authenticateLogin({
    role: 'ADMIN',
    loginId: 'Pranjeet',
    password: 'Pranjeet161',
    stores: [],
    onboarders: INITIAL_ONBOARDERS,
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.session?.role, 'ADMIN');
  assert.equal(valid.session?.profileId, 'master-pranjeet');
});

test('authenticateLogin gates shopkeeper login and rejects unprovisioned stores or wrong passwords', () => {
  const emptyStores = authenticateLogin({
    role: 'SHOPKEEPER',
    loginId: 'karni.store',
    password: 'KarniPassword@1',
    stores: [],
    onboarders: INITIAL_ONBOARDERS,
  });
  assert.equal(emptyStores.ok, false);

  const wrongPass = authenticateLogin({
    role: 'SHOPKEEPER',
    loginId: 'karni.store',
    password: 'karnipassword@1',
    stores: [SAMPLE_STORE],
    onboarders: INITIAL_ONBOARDERS,
  });
  assert.equal(wrongPass.ok, false);

  const validShop = authenticateLogin({
    role: 'SHOPKEEPER',
    loginId: 'karni.store',
    password: 'KarniPassword@1',
    stores: [SAMPLE_STORE],
    onboarders: INITIAL_ONBOARDERS,
  });
  assert.equal(validShop.ok, true);
  assert.equal(validShop.session?.role, 'SHOPKEEPER');
  assert.equal(validShop.session?.businessName, 'Karni Store');
});
