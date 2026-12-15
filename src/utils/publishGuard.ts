export interface PublishGuardResult {
  allowed: boolean;
  reasons: string[];
}

export interface ArtisanGuardInput {
  attribution_name?: string | null;
  village_id?: string | null;
  consent_verified?: boolean | null;
}

export interface ContributionGuardInput {
  attribution_name?: string | null;
  village_id?: string | null;
  consent_verified?: boolean | null;
}

/**
 * Ràng buộc đạo đức số hóa bắt buộc của Apex (craft-heritage-guardrails):
 * Không cho phép xuất bản (PUBLISHED) hồ sơ nghệ nhân hoặc đóng góp cộng đồng
 * nếu thiếu attribution_name, village_id hoặc consent_verified !== true.
 */
export function canPublishArtisan(artisan: ArtisanGuardInput): PublishGuardResult {
  const reasons: string[] = [];

  if (!artisan.attribution_name || artisan.attribution_name.trim().length < 2) {
    reasons.push('Bắt buộc điền đầy đủ tên ghi công nghệ nhân (attribution_name).');
  }
  if (!artisan.village_id || artisan.village_id.trim().length === 0) {
    reasons.push('Bắt buộc liên kết với làng nghề gốc (village_id).');
  }
  if (artisan.consent_verified !== true) {
    reasons.push(
      'Bắt buộc có xác nhận đồng thuận xuất bản của nghệ nhân (consent_verified = true).'
    );
  }

  return {
    allowed: reasons.length === 0,
    reasons,
  };
}

export function isPubliclyVisibleArtisan(artisan: {
  status: string;
  consent_verified: boolean;
  attribution_name: string;
}): boolean {
  return (
    artisan.status === 'PUBLISHED' &&
    artisan.consent_verified === true &&
    artisan.attribution_name.trim().length > 0
  );
}

export function canPublishContribution(
  item: ContributionGuardInput
): PublishGuardResult {
  const reasons: string[] = [];

  if (!item.attribution_name || !item.attribution_name.trim()) {
    reasons.push('Thiếu tên chủ thể / nguồn ghi công (attribution_name).');
  }
  if (!item.village_id || !item.village_id.trim()) {
    reasons.push('Chưa gắn làng nghề tương ứng.');
  }
  if (item.consent_verified !== true) {
    reasons.push('Chưa xác nhận quyền sử dụng tư liệu (consent_verified).');
  }

  return {
    allowed: reasons.length === 0,
    reasons,
  };
}
