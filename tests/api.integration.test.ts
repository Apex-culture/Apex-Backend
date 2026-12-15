import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { signAccessToken } from '../src/shared/middleware/auth.middleware';

const app = createApp();

describe('Apex Backend 5 Role Gateways & Security Guardrails', () => {
  it('GET /health returns 200 with Apex mission metadata', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('apex-backend');
  });

  it('Public Gateway: GET /api/v1/support/faqs is accessible without login', async () => {
    const res = await request(app).get('/api/v1/support/faqs');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
  });

  it('Explorer Gateway: GET /api/v1/explorer/saved requires JWT (401)', async () => {
    const res = await request(app).get('/api/v1/explorer/saved');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('Contributor Gateway: GET /api/v1/contributor/contributions requires JWT (401)', async () => {
    const res = await request(app).get('/api/v1/contributor/contributions');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('Admin Gateway: returns 401 without token and 403 for explorer role', async () => {
    const noAuth = await request(app).get('/api/v1/admin/dashboard');
    expect(noAuth.status).toBe(401);

    const explorerToken = signAccessToken({
      sub: 'user-explorer-1',
      email: 'explorer@apex-heritage.vn',
      role: 'explorer',
    });

    const forbidden = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${explorerToken}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');
  });

  it('Ethical Guardrail: blocks admin creating PUBLISHED artisan when consent_verified is false (422)', async () => {
    const adminToken = signAccessToken({
      sub: 'user-admin-1',
      email: 'admin@apex-heritage.vn',
      role: 'admin',
    });

    const res = await request(app)
      .post('/api/v1/admin/artisans')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        village_id: 'v-thanh-ha',
        village_name: 'Làng gốm Thanh Hà',
        attribution_name: 'Nghệ nhân thử nghiệm',
        honorific_title: 'Nghệ nhân ưu tú',
        years_of_craft: 30,
        avatar_url: 'https://example.com/avatar.jpg',
        quote: 'Giữ lửa nghề truyền thống.',
        bio: 'Hồ sơ kiểm thử quy tắc chặn xuất bản khi thiếu đồng thuận.',
        story_title: 'Câu chuyện giữ nghề',
        story_excerpt: 'Trích đoạn câu chuyện nghề truyền thống.',
        video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        video_duration: '03:00',
        video_subtitle_preview: 'Phụ đề tiếng Việt',
        workshop_address: 'Thanh Hà, Hội An, Quảng Nam',
        etiquette_notes: ['Xin phép trước khi chụp ảnh'],
        consent_verified: false,
        status: 'PUBLISHED',
      });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ETHICAL_GUARDRAIL_BLOCKED');
  });

  it('Auth Gateway: returns 400 validation error for invalid register payload', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for unknown endpoints', async () => {
    const res = await request(app).get('/api/v1/non-existent');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
