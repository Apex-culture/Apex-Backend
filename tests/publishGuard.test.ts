import { describe, expect, it } from 'vitest';
import {
  canPublishArtisan,
  canPublishContribution,
  isPubliclyVisibleArtisan,
} from '../src/shared/guards/publishGuard';

describe('publishGuard (craft-heritage-guardrails)', () => {
  it('blocks publishing artisan when consent_verified is false', () => {
    const res = canPublishArtisan({
      attribution_name: 'Nghệ nhân Trần Văn Bảy',
      village_id: 'v-thanh-ha',
      consent_verified: false,
    });
    expect(res.allowed).toBe(false);
    expect(res.reasons.some((r) => r.includes('consent_verified'))).toBe(true);
  });

  it('blocks publishing artisan when attribution_name or village_id is missing', () => {
    const res = canPublishArtisan({
      attribution_name: ' ',
      village_id: '',
      consent_verified: true,
    });
    expect(res.allowed).toBe(false);
    expect(res.reasons).toHaveLength(2);
  });

  it('allows publishing artisan when all ethical fields are satisfied', () => {
    const res = canPublishArtisan({
      attribution_name: 'Nghệ nhân Trần Văn Bảy',
      village_id: 'v-thanh-ha',
      consent_verified: true,
    });
    expect(res.allowed).toBe(true);
    expect(res.reasons).toHaveLength(0);
  });

  it('enforces public visibility only for PUBLISHED + consent_verified=true', () => {
    expect(
      isPubliclyVisibleArtisan({
        status: 'PUBLISHED',
        consent_verified: true,
        attribution_name: 'Nghệ nhân Trần Văn Bảy',
      })
    ).toBe(true);

    expect(
      isPubliclyVisibleArtisan({
        status: 'DRAFT',
        consent_verified: true,
        attribution_name: 'Nghệ nhân Trần Văn Bảy',
      })
    ).toBe(false);

    expect(
      isPubliclyVisibleArtisan({
        status: 'PUBLISHED',
        consent_verified: false,
        attribution_name: 'Nghệ nhân Trần Văn Bảy',
      })
    ).toBe(false);
  });

  it('blocks approving contribution without consent_verified', () => {
    const res = canPublishContribution({
      attribution_name: 'Cộng tác viên Minh Anh',
      village_id: 'v-thanh-ha',
      consent_verified: false,
    });
    expect(res.allowed).toBe(false);
  });
});
