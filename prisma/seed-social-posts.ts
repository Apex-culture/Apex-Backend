import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  MediaType,
  PostStatus,
  PrismaClient,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { v2 as cloudinary } from 'cloudinary';

const prisma = new PrismaClient();

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';
const cloudFolder = process.env.CLOUDINARY_FOLDER?.trim() || 'apex-culture';
const useCloudinary = Boolean(cloudName && apiKey && apiSecret);

if (useCloudinary) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

const SLUG_ALIAS: Record<string, string> = {
  'lang-da-my-nghe-non-nuoc': 'lang-da-non-nuoc',
};

function makeSeedEmail(name: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 32);
  const hash = createHash('md5').update(name).digest('hex').slice(0, 4);
  return `${clean}.${hash}@seed.apex.local`;
}

async function resolveAndUploadWiki(
  wikiUrl: string,
  folder: string,
  publicId: string,
): Promise<string | null> {
  if (!wikiUrl.includes('commons.wikimedia.org/wiki/File:')) return null;
  try {
    const title = decodeURIComponent(wikiUrl.split('/wiki/')[1]);
    const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url&iiurlwidth=1280&format=json`;
    const res = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'ApexCultureHeritageApp/1.0 (https://github.com/Apex-culture)',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { pages?: Record<string, { imageinfo?: Array<{ thumburl?: string; url?: string }> }> };
    };
    const first = Object.values(data.query?.pages ?? {})[0];
    const directUrl = first?.imageinfo?.[0]?.thumburl ?? first?.imageinfo?.[0]?.url;
    if (!directUrl) return null;

    if (!useCloudinary) return directUrl;
    const imgRes = await fetch(directUrl, {
      headers: {
        'User-Agent': 'ApexCultureHeritageApp/1.0 (https://github.com/Apex-culture)',
      },
    });
    if (!imgRes.ok) return directUrl;
    const buffer = Buffer.from(await imgRes.arrayBuffer());
    return await new Promise<string>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, public_id: publicId, overwrite: true, resource_type: 'image' },
        (err, result) => {
          if (err || !result) reject(err ?? new Error('Upload failed'));
          else resolve(result.secure_url);
        },
      );
      stream.end(buffer);
    });
  } catch {
    return null;
  }
}

interface PostSeed {
  postId: string;
  villageSlug: string;
  authorName: string;
  isArtisan: boolean; // mapped to role=MEMBER + isVerifiedArtisan=true + APPROVED tick!
  title: string;
  content: string;
  proofSourceNote: string;
  status: 'published' | 'pending' | 'rejected' | 'draft';
  isVerifiedBadge: boolean;
  isEdited: boolean;
  rejectionReason: string | null;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  createdAt: string;
  mediaWikiUrl?: string;
}

const POSTS: PostSeed[] = [
  { postId: 'POST_01', villageSlug: 'lang-gom-bat-trang', authorName: 'Xưởng Gốm Cổ Bát Tràng', isArtisan: true, title: 'Mẻ gốm men hỏa biến cuối năm vừa ra lò!', content: 'Sau 3 ngày nung ở nhiệt độ trên 1.200°C, mẻ ấm chén men hỏa biến cho màu xanh ngọc pha ánh đồng cực kỳ tự nhiên. Mời các bạn cuối tuần ghé Bảo tàng và tự tay vuốt gốm cùng xưởng nhé!', proofSourceNote: 'Ảnh chụp thực tế tại xưởng gia đình thôn Bát Tràng; có giấy phép hộ kinh doanh', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 142, commentsCount: 18, bookmarksCount: 45, createdAt: '2026-12-28T09:15:00Z' },
  { postId: 'POST_02', villageSlug: 'lang-lua-van-phuc', authorName: 'Minh Anh (Traveler)', isArtisan: false, title: 'Đi tàu điện Cát Linh - Hà Đông ghé Làng lụa Vạn Phúc cực tiện', content: 'Sáng nay mình bắt tuyến metro 2A giá 15k tới ga Hà Đông rồi đi bộ vào Phố Lụa. Xem các cô chú dệt lụa vân bằng khung Jacquard thẻ đục lỗ rất thú vị, không khí yên bình lắm!', proofSourceNote: 'Check-in thực tế ngày 27/12/2026 tại Phố Lụa Vạn Phúc', status: 'published', isVerifiedBadge: false, isEdited: true, rejectionReason: null, likesCount: 89, commentsCount: 12, bookmarksCount: 31, createdAt: '2026-12-27T15:40:00Z', mediaWikiUrl: 'https://commons.wikimedia.org/wiki/File:Van_Phuc_weaver_at_Jacquard_loom.jpg' },
  { postId: 'POST_03', villageSlug: 'lang-tranh-dong-ho', authorName: 'Gia Đình Nghệ Nhân Tranh Đông Hồ', isArtisan: true, title: 'Tự hào nghề tranh Đông Hồ được UNESCO ghi danh Di sản cần bảo vệ khẩn cấp', content: 'Cả làng nay chỉ còn 3 gia đình giữ lửa nghề, nhưng mỗi bản khắc gỗ thị và tờ giấy dó quét điệp vẫn được làm hoàn toàn thủ công. Rất mong các bạn trẻ ghé trải nghiệm tự in tranh dịp cuối tuần.', proofSourceNote: 'Xác thực theo QĐ UNESCO 09/12/2025 & Trung tâm Bảo tồn tranh Đông Hồ', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 316, commentsCount: 42, bookmarksCount: 118, createdAt: '2026-12-26T10:00:00Z' },
  { postId: 'POST_04', villageSlug: 'lang-huong-quang-phu-cau', authorName: 'Tuấn Kiệt (Photo)', isArtisan: false, title: 'Kinh nghiệm săn nắng phơi hương đỏ rực ở Quảng Phú Cầu cận Tết', content: 'Nhớ xem dự báo thời tiết trước khi đi nha mọi người, trời mưa làng không phơi hương đâu! Vé vào sân phơi chụp ảnh khoảng 50k-100k/người, đi tầm 9h-11h sáng nắng xiên lên màu cực đẹp.', proofSourceNote: 'Chia sẻ trải nghiệm thực tế và giá vé tham quan sân phơi thôn Cầu Bầu', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 204, commentsCount: 27, bookmarksCount: 92, createdAt: '2026-12-25T16:20:00Z' },
  { postId: 'POST_05', villageSlug: 'lang-duc-dong-dai-bai', authorName: 'Xưởng Đúc Đồng Gia Truyền Đại Bái', isArtisan: true, title: 'Rót đồng nóng chảy vào khuôn đất trấu cho mùa hàng Tết', content: 'Từ khâu trộn bùn đất với vỏ trấu đến lúc nấu đồng đỏ rực đều đòi hỏi độ chính xác cao. Khách ghé Đại Bái dịp tháng Chạp sẽ thấy cả làng rộn ràng tiếng búa gò chạm hoa văn.', proofSourceNote: 'Xác thực cơ sở sản xuất tại Cụm CN làng nghề Đại Bái, Bắc Ninh', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 115, commentsCount: 14, bookmarksCount: 29, createdAt: '2026-12-24T11:10:00Z' },
  { postId: 'POST_06', villageSlug: 'lang-gom-thanh-ha', authorName: 'Xưởng Gốm Nam Diêu - Thanh Hà', isArtisan: true, title: 'Tự tay chuốt gốm bàn xoay chân và mang tò he con thổi về nhà', content: 'Chỉ với vé tham quan 35.000đ, du khách vừa được xem các nghệ nhân chuốt đất sét sông Thu Bồn, vừa tự thử nặn sản phẩm và nhận quà tò he 12 con giáp. Khung giờ đẹp nhất là 8h30-10h30 sáng.', proofSourceNote: 'Giá vé niêm yết của Ban quản lý Làng gốm Thanh Hà', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 178, commentsCount: 21, bookmarksCount: 64, createdAt: '2026-12-28T08:30:00Z', mediaWikiUrl: 'https://commons.wikimedia.org/wiki/File:Ngh%E1%BB%87_nh%C3%A2n_l%C3%A0ng_g%E1%BB%91m_Thanh_H%C3%A0.JPG' },
  { postId: 'POST_07', villageSlug: 'lang-da-my-nghe-non-nuoc', authorName: 'Bảo Trâm (Đà Nẵng)', isArtisan: false, title: 'Ghé Bảo tàng Ký ức điêu khắc đá Non Nước dưới chân Ngũ Hành Sơn', content: 'Đi ngang đường Huyền Trân Công Chúa nhiều lần nay mới ghé vào xem tận mắt các nghệ nhân đục đẽo đá cẩm thạch. Vào làng miễn phí, kết hợp leo Ngũ Hành Sơn buổi sáng là hợp lý luôn.', proofSourceNote: 'Ghi nhận thực tế tại P. Ngũ Hành Sơn, TP. Đà Nẵng', status: 'published', isVerifiedBadge: false, isEdited: false, rejectionReason: null, likesCount: 76, commentsCount: 9, bookmarksCount: 22, createdAt: '2026-12-23T14:05:00Z' },
  { postId: 'POST_08', villageSlug: 'lang-moc-kim-bong', authorName: 'Xưởng Mộc Truyền Thống Kim Bồng', isArtisan: true, title: 'Tại sao thợ mộc Kim Bồng vẫn giữ kỹ thuật đục chạm bằng tay?', content: 'Máy CNC có thể chạy rất nhanh, nhưng đường nét có hồn trên từng thớ gỗ kiến trúc Hội An chỉ đôi tay nghệ nhân mới tạo ra được. Hẹn gặp mọi người tại Ngày hội làng nghề 12 tháng Giêng!', proofSourceNote: 'Tư liệu xưởng mộc truyền thống thôn Trung Hà, Kim Bồng', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 245, commentsCount: 33, bookmarksCount: 81, createdAt: '2026-12-27T09:50:00Z' },
  { postId: 'POST_09', villageSlug: 'lang-huong-thuy-xuan', authorName: 'Gia Hân (Huế)', isArtisan: false, title: 'Tự tay se hương trầm thảo mộc ở quán Mệ Tuyết - Thủy Xuân', content: 'Ngoài chụp ảnh với các bó chân hương rực rỡ gần lăng Tự Đức, trải nghiệm ngồi se từng nén hương quế thơm lừng và nghe Mệ Tuyết kể chuyện nghề xưa cực kỳ ấm áp.', proofSourceNote: 'Chụp thực tế tại đường Huyền Trân Công Chúa, TP. Huế', status: 'published', isVerifiedBadge: false, isEdited: true, rejectionReason: null, likesCount: 163, commentsCount: 19, bookmarksCount: 57, createdAt: '2026-12-26T17:15:00Z' },
  { postId: 'POST_10', villageSlug: 'lang-gom-bau-truc', authorName: 'HTX Gốm Chăm Bàu Trúc', isArtisan: true, title: 'Vũ điệu nặn gốm không bàn xoay của phụ nữ Chăm Bàu Trúc', content: 'Ở Bàu Trúc, khối đất đứng yên còn người nghệ nhân đi giật lùi vòng quanh để tạo dáng bình, sau đó nung lộ thiên bằng rơm củi. Mời du khách ghé xã Ninh Phước trải nghiệm di sản UNESCO độc nhất này.', proofSourceNote: 'HTX Gốm Chăm Bàu Trúc - Di sản UNESCO 2022', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 289, commentsCount: 36, bookmarksCount: 104, createdAt: '2026-12-28T11:00:00Z' },
  { postId: 'POST_11', villageSlug: 'lang-hoa-sa-dec', authorName: 'Hoàng Nam (Miền Tây)', isArtisan: false, title: 'Làng hoa Sa Đéc rực rỡ vào mùa Festival Hoa - Kiểng cuối năm!', content: 'Lần đầu thấy hoa cúc mâm xôi trồng trên giàn tre cao ngập nước bên rạch Sa Nhiên. Lên đài ngắm hoa 18m vé 20k nhìn xuống cả biển hoa vàng rực đẹp nức lòng, nhớ ăn thêm hủ tiếu Sa Đéc nhé!', proofSourceNote: 'Tham quan dịp khai mạc Festival Hoa - Kiểng Sa Đéc cuối tháng 12/2026', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 231, commentsCount: 29, bookmarksCount: 88, createdAt: '2026-12-29T08:20:00Z' },
  { postId: 'POST_12', villageSlug: 'lang-chieu-dinh-yen', authorName: 'Hộ Dệt Chiếu Truyền Thống Định Yên', isArtisan: true, title: 'Phơi sợi lác đủ sắc màu chuẩn bị cho đêm tái hiện Chợ Ma Định Yên', content: 'Sợi lác sau khi nhúng phẩm màu 2-3 lần được phơi giòn dưới nắng Đồng Tháp trước khi đưa lên khung dệt. Ai muốn thử tự tay luồn thoi dệt chiếu thủ công thì ghé ấp An Lợi B nhé!', proofSourceNote: 'Xác thực Di sản VHPVT Quốc gia Làng chiếu Định Yên (2013)', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 134, commentsCount: 15, bookmarksCount: 41, createdAt: '2026-12-25T09:45:00Z' },
  { postId: 'POST_13', villageSlug: 'lang-son-mai-tuong-binh-hiep', authorName: 'Xưởng Sơn Mài Tương Bình Hiệp', isArtisan: true, title: 'Bên trong 25 công đoạn làm nên một bức tranh sơn mài mất 4 tháng', content: 'Từ làm cốt gỗ, bó hom đất phù sa, cẩn vỏ trứng - xà cừ cho tới mài nước hàng chục lần để màu sơn ta bật độ sâu. Dù cả làng nay chỉ còn chưa tới 20 hộ nhưng anh em vẫn quyết giữ nghề.', proofSourceNote: 'Cơ sở sơn mài đường Hồ Văn Cống, P. Chánh Hiệp', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 192, commentsCount: 24, bookmarksCount: 73, createdAt: '2026-12-24T15:30:00Z' },
  { postId: 'POST_14', villageSlug: 'lang-gom-bien-hoa', authorName: 'Lò Gốm Cổ Men Xanh Đồng Biên Hòa', isArtisan: true, title: 'Bí quyết tạo sắc men xanh đồng trổ bông trứ danh đất Biên Hòa', content: 'Sự kết hợp giữa đất sét đen địa phương, tro rơm và đồng oxit sau khi nung 1.200°C tạo nên những vết trổ bông không chiếc bình nào giống chiếc bình nào.', proofSourceNote: 'Lò gốm truyền thống Cụm CN gốm sứ Tân Hạnh, Đồng Nai', status: 'published', isVerifiedBadge: true, isEdited: false, rejectionReason: null, likesCount: 158, commentsCount: 17, bookmarksCount: 52, createdAt: '2026-12-22T10:15:00Z' },
  { postId: 'POST_15', villageSlug: 'lang-gach-gom-mang-thit', authorName: 'Khánh Linh (Vlog)', isArtisan: false, title: 'Hoàng hôn rực lửa ở Vương quốc gạch đỏ Mang Thít, Vĩnh Long', content: 'Ngồi ghe dọc kinh Thầy Cai lúc 16h30 nhìn hàng trăm tháp lò gạch cao 10-12m soi bóng xuống sông Cổ Chiên đẹp như phim điện ảnh. Rất đáng đi 1 chuyến nửa ngày kết hợp Cù lao An Bình!', proofSourceNote: 'Hành trình thực tế xã Nhơn Phú, Vĩnh Long', status: 'published', isVerifiedBadge: false, isEdited: false, rejectionReason: null, likesCount: 267, commentsCount: 31, bookmarksCount: 95, createdAt: '2026-12-28T18:10:00Z' },
  { postId: 'POST_16', villageSlug: 'lang-gom-thanh-ha', authorName: 'Quốc Bảo (Member)', isArtisan: false, title: 'Lịch trình nửa ngày Hội An: Gốm Thanh Hà + Mộc Kim Bồng cực mượt', content: 'Sáng đi gốm Thanh Hà nặn tò he, trưa ăn Cao lầu phố cổ rồi chiều đi đò ngang sông Thu Bồn qua làng mộc Kim Bồng xem nghệ nhân đục gỗ. Tổng chi phí dưới 300k/người!', proofSourceNote: 'Đính kèm ảnh vé tham quan & đò ngang Cẩm Kim (chờ duyệt)', status: 'pending', isVerifiedBadge: false, isEdited: false, rejectionReason: null, likesCount: 0, commentsCount: 0, bookmarksCount: 0, createdAt: '2026-12-29T14:20:00Z' },
  { postId: 'POST_17', villageSlug: 'lang-gom-bau-truc', authorName: 'Xưởng Gốm Chăm Ninh Phước', isArtisan: true, title: 'Mở lớp workshop trải nghiệm nặn gốm Chăm dịp nghỉ lễ Tết Dương lịch', content: 'Nhận đăng ký nhóm 5-15 bạn trải nghiệm tự tay nặn bình đất sét sông Quao cùng nghệ nhân Bàu Trúc trong 2 tiếng, tặng kèm 1 sản phẩm nhỏ mang về.', proofSourceNote: 'Đính kèm giấy xác nhận HTX Gốm Chăm Bàu Trúc (chờ Admin duyệt)', status: 'pending', isVerifiedBadge: false, isEdited: false, rejectionReason: null, likesCount: 0, commentsCount: 0, bookmarksCount: 0, createdAt: '2026-12-29T16:05:00Z' },
  { postId: 'POST_18', villageSlug: 'lang-tranh-dong-ho', authorName: 'Lan Phương (SV Mỹ Thuật)', isArtisan: false, title: 'Bộ ảnh tài liệu 5 màu tự nhiên của giấy điệp Đông Hồ', content: 'Mình vừa làm bài nghiên cứu về màu đỏ sỏi son, vàng hoa hòe, xanh lá chàm, trắng vỏ điệp và đen tro lá tre. Chia sẻ lại cho các bạn cần tư liệu thiết kế văn hóa Việt.', proofSourceNote: 'Tài liệu ghi chép tại nhà nghệ nhân Nguyễn Hữu Sam (chờ duyệt)', status: 'pending', isVerifiedBadge: false, isEdited: false, rejectionReason: null, likesCount: 0, commentsCount: 0, bookmarksCount: 0, createdAt: '2026-12-30T09:00:00Z' },
  { postId: 'POST_19', villageSlug: 'lang-da-my-nghe-non-nuoc', authorName: 'Shop Đá Phong Thủy 999', isArtisan: false, title: 'Thanh lý gấp 500 vòng tay đá nhập khẩu giá siêu rẻ toàn quốc', content: 'Chuyên sỉ lẻ đá phong thủy nhập khẩu chiết khấu 70%, inbox Zalo để nhận báo giá ngay hôm nay!', proofSourceNote: 'Không có minh chứng nguồn gốc chế tác tại làng nghề Non Nước', status: 'rejected', isVerifiedBadge: false, isEdited: false, rejectionReason: 'Nội dung quảng cáo thương mại thuần túy, không chứng minh được nguồn gốc thủ công từ làng nghề truyền thống (vi phạm REQ_18)', likesCount: 0, commentsCount: 0, bookmarksCount: 0, createdAt: '2026-12-27T11:30:00Z' },
  { postId: 'POST_20', villageSlug: 'lang-hoa-sa-dec', authorName: 'Thảo Vy (Member)', isArtisan: false, title: '[Bản nháp] Cẩm nang đi Làng hoa Sa Đéc tự túc từ TP.HCM 2 ngày 1 đêm', content: 'Đang tổng hợp thêm giờ xe khách, giá thuê áo bà ba và danh sách 5 quán hủ tiếu ngon nhất gần đường Hoa Sa Đéc để chia sẻ cùng cộng đồng...', proofSourceNote: 'Bản nháp cá nhân chưa gửi duyệt (REQ_09)', status: 'draft', isVerifiedBadge: false, isEdited: false, rejectionReason: null, likesCount: 0, commentsCount: 0, bookmarksCount: 0, createdAt: '2026-12-30T10:45:00Z' },
];

async function main() {
  console.log('Seeding 20 social feed posts (single MEMBER role + verified artisan tick)...');
  const passwordHash = await bcrypt.hash('Demo@123456', 10);

  let createdUsers = 0;
  let createdPosts = 0;

  for (const p of POSTS) {
    const dbSlug = SLUG_ALIAS[p.villageSlug] ?? p.villageSlug;
    const village = await prisma.craftVillage.findUnique({
      where: { slug: dbSlug },
      select: { id: true, name: true, thumbnailUrl: true },
    });
    if (!village) {
      console.warn(`  [SKIP] Village not found for ${p.postId}: ${dbSlug}`);
      continue;
    }

    const email = makeSeedEmail(p.authorName);
    // ALWAYS use single role MEMBER! Verified artisans get isVerifiedArtisan=true + APPROVED tick.
    const author = await prisma.user.upsert({
      where: { email },
      update: {
        fullName: p.authorName,
        role: UserRole.MEMBER,
        isVerifiedArtisan: p.isArtisan,
        artisanTickStatus: p.isArtisan ? VerificationStatus.APPROVED : null,
        artisanVerifiedAt: p.isArtisan ? new Date('2026-12-20T08:00:00Z') : null,
        isActive: true,
      },
      create: {
        email,
        passwordHash,
        fullName: p.authorName,
        role: UserRole.MEMBER,
        isVerifiedArtisan: p.isArtisan,
        artisanTickStatus: p.isArtisan ? VerificationStatus.APPROVED : null,
        artisanVerifiedAt: p.isArtisan ? new Date('2026-12-20T08:00:00Z') : null,
        isActive: true,
      },
    });
    createdUsers++;

    if (p.isArtisan) {
      await prisma.artisanProfile.upsert({
        where: { userId: author.id },
        update: {
          craftVillageId: village.id,
          craftName: village.name,
          verificationStatus: VerificationStatus.APPROVED,
          verifiedAt: new Date('2026-12-20T08:00:00Z'),
        },
        create: {
          userId: author.id,
          craftVillageId: village.id,
          craftName: village.name,
          verificationStatus: VerificationStatus.APPROVED,
          verifiedAt: new Date('2026-12-20T08:00:00Z'),
        },
      });
    }

    // Resolve post media image from Cloudinary (or village cover image)
    let mediaUrl = village.thumbnailUrl;
    if (p.mediaWikiUrl) {
      const uploaded = await resolveAndUploadWiki(
        p.mediaWikiUrl,
        `${cloudFolder}/posts`,
        p.postId.toLowerCase(),
      );
      if (uploaded) mediaUrl = uploaded;
    }

    const existingPost = await prisma.post.findFirst({
      where: { title: p.title, authorId: author.id },
      select: { id: true },
    });
    if (existingPost) {
      continue;
    }

    const postStatus =
      p.status === 'published' ? PostStatus.PUBLISHED : PostStatus.PRIVATE;
    const createdAt = new Date(p.createdAt);

    await prisma.post.create({
      data: {
        authorId: author.id,
        villageId: village.id,
        title: p.title,
        content: p.content,
        status: postStatus,
        isVerified: p.isVerifiedBadge,
        verifiedLabel: p.isVerifiedBadge
          ? p.isArtisan
            ? 'Nghệ nhân xác thực'
            : 'Nguồn tin xác thực'
          : null,
        isEdited: p.isEdited,
        editedAt: p.isEdited ? createdAt : null,
        likesCount: p.likesCount,
        commentsCount: p.commentsCount,
        sharesCount: p.bookmarksCount,
        rejectionOrHideReason: p.rejectionReason,
        publishedAt: postStatus === PostStatus.PUBLISHED ? createdAt : null,
        createdAt,
        updatedAt: createdAt,
        ...(mediaUrl
          ? {
              media: {
                create: [
                  {
                    mediaType: MediaType.IMAGE,
                    url: mediaUrl,
                    caption: p.title,
                    sortOrder: 0,
                  },
                ],
              },
            }
          : {}),
        evidences: {
          create: [
            {
              title: p.postId,
              description: p.proofSourceNote,
            },
          ],
        },
      },
    });
    createdPosts++;
  }

  console.log(
    `Done! Upserted ${createdUsers} MEMBER authors (artisan authors have verified tick), created ${createdPosts} new posts.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
