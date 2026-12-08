// Prices are in euros, Zoltan's choice for visitors from abroad.
import { getLang } from '../i18n/index.js';

/** The euro price as the page's language writes it: €60 */
export const eur = (price) =>
  new Intl.NumberFormat(getLang(), { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(price.eur);
