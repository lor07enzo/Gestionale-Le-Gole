import { formatTelefono } from '../telefono';

describe('formatTelefono', () => {
  it('cellulare italiano a gruppi 3-3-resto', () => {
    expect(formatTelefono('+393334528903')).toBe('+39 333 452 8903');
    expect(formatTelefono('+393934528903')).toBe('+39 393 452 8903');
  });

  it('fisso italiano: solo lo spazio dopo il prefisso', () => {
    expect(formatTelefono('+390746123456')).toBe('+39 0746123456');
  });

  it('numero italiano corto non viene spezzato', () => {
    expect(formatTelefono('+39333452')).toBe('+39 333452');
  });

  it('straniero o formato vecchio restano invariati', () => {
    expect(formatTelefono('+447911123456')).toBe('+447911123456');
    expect(formatTelefono('333 452 8903')).toBe('333 452 8903');
  });

  it('vuoto o assente', () => {
    expect(formatTelefono('')).toBe('');
    expect(formatTelefono(null)).toBe('');
    expect(formatTelefono(undefined)).toBe('');
  });
});
