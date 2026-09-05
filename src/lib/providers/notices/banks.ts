import type { BankApp } from './types';

export const GENERIC_ID = 'generic';

const bank = (
  institutionId: string,
  packages: readonly string[],
  defaultCurrency: string,
): BankApp => ({ institutionId, packages, defaultCurrency });

export const noticeBanks: readonly BankApp[] = [
  bank('monobank', ['com.ftband.mono'], 'UAH'),
  bank('privatbank', ['ua.privatbank.ap24'], 'UAH'),
  bank('abank', ['ua.com.abank', 'ua.abank24.mobile'], 'UAH'),
  bank('oschadbank', ['ua.oschadbank.flumo'], 'UAH'),
  bank('pumb', ['com.fuib.android.spot.online'], 'UAH'),
  bank('izibank', ['ua.izibank.app'], 'UAH'),
  bank('sensebank', ['ua.alfabank.mobile.android'], 'UAH'),
  bank(
    'raiffeisen',
    ['ua.raiffeisen.myraif', 'ua.aval.dbo.client.android'],
    'UAH',
  ),
  bank('ukrsibbank', ['com.ukrsibbank.uso.android'], 'UAH'),
  bank('csob', ['cz.csob.smart'], 'CZK'),
  bank('airbank', ['cz.airbank.android'], 'CZK'),
  bank('moneta', ['cz.moneta.smartbanka'], 'CZK'),
  bank('komercni', ['cz.kb.ndb', 'eu.inmite.prj.kb.mobilbank'], 'CZK'),
  bank('raiffeisencz', ['cz.rb.app.smartphonebanking'], 'CZK'),
  bank('unicredit', ['com.unicredit', 'cz.unicreditbank.mobile'], 'EUR'),
  bank('slsp', ['sk.slsp.georgego'], 'EUR'),
  bank('vub', ['sk.vub.mobile', 'sk.vub.banking'], 'EUR'),
  bank('tatrabanka', ['eu.tatrabanka.mtb'], 'EUR'),
  bank('erste', ['at.erstebank.george'], 'EUR'),
  bank('revolut', ['com.revolut.revolut'], 'EUR'),
  bank('wise', ['com.transferwise.android'], 'EUR'),
  bank('n26', ['de.number26.android'], 'EUR'),
  bank('paypal', ['com.paypal.android.p2pmobile'], 'EUR'),
  bank('coinbase', ['com.coinbase.android'], 'USD'),
  bank('binance', ['com.binance.dev'], 'USD'),
  bank('cryptocom', ['co.mona.android'], 'USD'),
  bank(GENERIC_ID, [], 'UAH'),
];
