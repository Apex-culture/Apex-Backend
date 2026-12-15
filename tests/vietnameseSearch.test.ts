import { describe, expect, it } from 'vitest';
import {
  matchesVietnameseQuery,
  normalizeVietnamese,
} from '../src/shared/utils/vietnameseSearch';

describe('vietnameseSearch', () => {
  it('normalizes Vietnamese diacritics including đ/Đ', () => {
    expect(normalizeVietnamese('Làng đá mỹ nghệ Non Nước - Đà Nẵng')).toBe(
      'lang da my nghe non nuoc - da nang'
    );
  });

  it('matches diacritic-free queries against Vietnamese text', () => {
    expect(
      matchesVietnameseQuery('gom thanh ha', 'Làng gốm Thanh Hà', 'Quảng Nam')
    ).toBe(true);
    expect(
      matchesVietnameseQuery('da nang', 'Làng đá Non Nước', 'Đà Nẵng')
    ).toBe(true);
    expect(
      matchesVietnameseQuery('bat trang', 'Làng gốm Thanh Hà', 'Quảng Nam')
    ).toBe(false);
  });
});
