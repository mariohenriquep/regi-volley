import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserLocale, initialLocale, saveLocale, savedLocale, STORAGE_KEY } from './locale';

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.removeItem(STORAGE_KEY);
});

describe('browserLocale', () => {
  it.each([
    [['pt-PT'], 'pt'],
    [['pt-BR', 'en'], 'pt'],
    [['en-GB', 'PT'], 'pt'],
    [['en-US'], 'en'],
    [['es-ES', 'fr'], 'en'],
    [[], 'en'],
  ])('picks %o -> %s', (languages, locale) => {
    // Arrange / Act
    const result = browserLocale(languages);

    // Assert
    expect(result).toBe(locale);
  });
});

describe('saved choice', () => {
  it('wins over the browser language', () => {
    // Arrange
    saveLocale('pt');

    // Act
    const result = initialLocale();

    // Assert
    expect(result).toBe('pt');
  });

  it('ignores a value that is not a language of the app', () => {
    // Arrange
    window.localStorage.setItem(STORAGE_KEY, 'de');

    // Act
    const result = savedLocale();

    // Assert
    expect(result).toBeUndefined();
  });

  it('tolerates blocked storage', () => {
    // Arrange
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    // Act / Assert
    expect(() => {
      saveLocale('pt');
    }).not.toThrow();
    expect(savedLocale()).toBeUndefined();
  });
});
