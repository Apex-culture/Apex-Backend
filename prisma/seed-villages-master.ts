import { randomUUID } from 'node:crypto';
import { PrismaClient, Region } from '@prisma/client';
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

// Keep existing DB slug where already created to avoid duplicate rows
const SLUG_ALIAS: Record<string, string> = {
  'lang-da-my-nghe-non-nuoc': 'lang-da-non-nuoc',
};

interface VillageSeed {
  slug: string;
  region: Region;
  name: string;
  craftTypeName: string;
  craftTypeSlug: string;
  province: string;
  address: string;
  lat: number;
  lng: number;
  shortDescription: string;
  description: string;
  history: string;
  openingHours: string;
}

const VILLAGES: VillageSeed[] = [
  {
    slug: 'lang-gom-bat-trang',
    region: Region.NORTH,
    name: 'Làng gốm Bát Tràng',
    craftTypeName: 'Gốm sứ',
    craftTypeSlug: 'gom-su',
    province: 'TP. Hà Nội',
    address: 'Thôn Bát Tràng, Giang Cao, Xã Bát Tràng, Gia Lâm, TP. Hà Nội',
    lat: 20.98667,
    lng: 105.93306,
    shortDescription:
      'Làng gốm cổ truyền ven sông Hồng nổi danh với gốm men rạn, men hỏa biến và Bảo tàng gốm Bát Tràng.',
    description:
      'Hình thành TK XIV-XV bên tả ngạn sông Hồng, từng cung cấp gốm cho triều đình và xuất khẩu sang Nhật, châu Âu; nay là trung tâm du lịch - công nghiệp văn hóa lớn của Hà Nội. Nguyên liệu: Đất sét phù sa giàu khoáng, men rạn cổ, men hỏa biến. Quy trình: Nhào đất -> Tạo hình -> Hong khô, đắp nổi -> Vẽ hoa văn -> Tráng men -> Nung lò.',
    history:
      'TK XIV-XV (~600-700 năm). World Craft Cities; 3 Di sản VHPVT Quốc gia (Lễ hội & Tri thức nấu cỗ Bát Tràng 2025).',
    openingHours: 'Chợ gốm 08:00-17:00; Bảo tàng 08:00-17:30 (T7-CN 18:00)',
  },
  {
    slug: 'lang-lua-van-phuc',
    region: Region.NORTH,
    name: 'Làng lụa Vạn Phúc',
    craftTypeName: 'Lụa & Dệt',
    craftTypeSlug: 'det-lua',
    province: 'TP. Hà Nội',
    address: 'Phường Hà Đông (P. Vạn Phúc cũ), Quận Hà Đông, TP. Hà Nội',
    lat: 20.965,
    lng: 105.77056,
    shortDescription:
      'Cái nôi dệt lụa tơ tằm hơn 1.000 năm bên sông Nhuệ với hoa văn ngũ phúc, long vân.',
    description:
      'Xưa gọi Trang Vạn Bảo, từng ra mắt Hội chợ Marseille (1931), Paris (1932); nay phát triển Phố Lụa, bích họa và ứng dụng số VR360. Nguyên liệu: Tơ tằm tự nhiên, thuốc nhuộm truyền thống và hiện đại.',
    history:
      'TK X-XI (>1.000 năm). Di sản VHPVT Quốc gia (2023); World Craft Cities; Điểm du lịch Hà Nội.',
    openingHours: 'Mở cửa tự do hằng ngày (miễn phí)',
  },
  {
    slug: 'lang-tranh-dong-ho',
    region: Region.NORTH,
    name: 'Làng tranh dân gian Đông Hồ',
    craftTypeName: 'Tranh dân gian',
    craftTypeSlug: 'tranh-dan-gian',
    province: 'Bắc Ninh',
    address: 'Khu phố Đông Hồ, Phường Thuận Thành (xã Song Hồ cũ), Bắc Ninh',
    lat: 21.05194,
    lng: 106.09111,
    shortDescription:
      'Dòng tranh khắc gỗ dân gian in trên giấy dó phủ điệp bằng màu tự nhiên, di sản UNESCO khẩn cấp.',
    description:
      'Nằm bên sông Đuống, đi vào thi ca Việt Nam và được UNESCO ghi danh Di sản cần bảo vệ khẩn cấp ngày 09/12/2025. Giấy dó phủ hồ điệp, 5 màu tự nhiên (lá chàm, sỏi son, hoa hòe, vỏ điệp, tro lá tre), ván gỗ thị.',
    history:
      '>400-500 năm. Di sản VHPVT cần bảo vệ khẩn cấp UNESCO (09/12/2025); Di sản VHPVT Quốc gia (2012).',
    openingHours: 'Theo lịch hẹn tại Trung tâm Bảo tồn tranh Đông Hồ / nhà nghệ nhân',
  },
  {
    slug: 'lang-huong-quang-phu-cau',
    region: Region.NORTH,
    name: 'Làng hương Quảng Phú Cầu',
    craftTypeName: 'Hương & Tăm hương',
    craftTypeSlug: 'huong-tam-huong',
    province: 'TP. Hà Nội',
    address: 'Cầu Bầu, Đạo Tú, Xà Cầu, Xã Ứng Thiên (Ứng Hòa cũ), TP. Hà Nội',
    lat: 20.76639,
    lng: 105.76611,
    shortDescription:
      'Làng làm tăm hương hơn 100 năm nổi tiếng với những thảm chân hương đỏ rực phơi nắng.',
    description:
      'Khởi nguồn từ đan lát, chuyển sang chẻ tăm hương từ đầu TK XX; cao điểm 3 tháng cận Tết, xuất khẩu Trung Quốc, Ấn Độ, Malaysia. Nguyên liệu: Tre, vầu già, bột thảo mộc (trầm, quế, hồi, bạch chỉ, nhựa trám), keo bời lời.',
    history:
      'Đầu TK XX (>100 năm). Điểm du lịch Làng nghề TP. Hà Nội; 6 thôn làng nghề truyền thống.',
    openingHours: 'Đường làng mở 24/24; sân phơi mở ban ngày khi có nắng',
  },
  {
    slug: 'lang-duc-dong-dai-bai',
    region: Region.NORTH,
    name: 'Làng đúc đồng Đại Bái',
    craftTypeName: 'Đúc đồng',
    craftTypeSlug: 'duc-dong',
    province: 'Bắc Ninh',
    address: 'Thôn Đại Bái, Xã Gia Bình (xã Đại Bái cũ), Bắc Ninh',
    lat: 21.05361,
    lng: 106.17194,
    shortDescription:
      'Làng nghề gò và đúc đồng nghìn năm tuổi đất Kinh Bắc chuyên đồ thờ và tượng đồng.',
    description:
      'Gắn với tổ nghề Nguyễn Công Truyền (989-1069), phát triển từ đồ gia dụng lên đồ thờ cúng, đỉnh đồng, tranh và tượng đồng cao cấp.',
    history: 'Đầu TK XI (~1.000 năm). Làng nghề truyền thống lâu đời bậc nhất vùng Kinh Bắc.',
    openingHours: 'Làng/Đình 07:00-17:00; Khu sản xuất tập trung 07:00-19:00',
  },
  {
    slug: 'lang-gom-thanh-ha',
    region: Region.CENTRAL,
    name: 'Làng gốm Thanh Hà',
    craftTypeName: 'Gốm sứ',
    craftTypeSlug: 'gom-su',
    province: 'TP. Đà Nẵng',
    address: 'Khối phố Nam Diêu, Phường Hội An Tây (P. Thanh Hà cũ), TP. Đà Nẵng',
    lat: 15.8775,
    lng: 108.29944,
    shortDescription:
      'Làng gốm đất nung hơn 500 năm bên sông Thu Bồn gắn với tò he con thổi và Công viên Đất nung.',
    description:
      'Hình thành TK XVI gắn với thương cảng Hội An, kết hợp xưởng gốm gia đình khối Nam Diêu và Công viên Đất nung rộng >6.500 m2 (mở 2015).',
    history:
      'TK XVI (>500 năm). Di sản VHPVT Quốc gia (2019); Top 5 điểm du lịch cộng đồng Vietnam Tourism Awards 2025.',
    openingHours: '08:00-17:30 (Maps 18:30)',
  },
  {
    slug: 'lang-da-my-nghe-non-nuoc',
    region: Region.CENTRAL,
    name: 'Làng đá mỹ nghệ Non Nước',
    craftTypeName: 'Đá mỹ nghệ',
    craftTypeSlug: 'da-my-nghe',
    province: 'TP. Đà Nẵng',
    address: 'Đường Huyền Trân Công Chúa, Trường Sa, P. Ngũ Hành Sơn, TP. Đà Nẵng',
    lat: 15.98973,
    lng: 108.25098,
    shortDescription:
      'Làng điêu khắc đá hơn 300 năm dưới chân Ngũ Hành Sơn kết nối văn hóa Việt - Chăm.',
    description:
      'Do cụ Huỳnh Bá Quát khai sáng TK XVII-XVIII, từng phục vụ lăng tẩm triều Nguyễn và nay xuất khẩu Pháp, Mỹ, Úc. Sản phẩm: tượng Phật, linh vật phong thủy, đồ thờ, trang sức đá.',
    history: 'TK XVII-XVIII (>300-400 năm). Di sản VHPVT Quốc gia (2014, QĐ 2684/QĐ-BVHTTDL).',
    openingHours: '07:30-17:30 hằng ngày (nhiều showroom mở tối)',
  },
  {
    slug: 'lang-moc-kim-bong',
    region: Region.CENTRAL,
    name: 'Làng mộc Kim Bồng',
    craftTypeName: 'Điêu khắc gỗ',
    craftTypeSlug: 'moc-my-nghe',
    province: 'TP. Đà Nẵng',
    address: 'Thôn Trung Hà, Phước Thắng, Trung Châu, P. Hội An (Cẩm Kim cũ), TP. Đà Nẵng',
    lat: 15.863722,
    lng: 108.324167,
    shortDescription:
      'Làng mộc cổ hơn 500 năm bên sông Thu Bồn nổi danh mộc kiến trúc, đóng thuyền và chạm khắc.',
    description:
      'Gồm 4 nhánh (mộc xây dựng, mộc chạm, đóng thuyền, mộc dân dụng), từng góp phần dựng nhà cổ Hội An và cung điện Huế.',
    history:
      'TK XVI (>500 năm). Di sản VHPVT Quốc gia (2016, QĐ 4036); Nhãn hiệu tập thể (2008).',
    openingHours: '08:00-17:00 khuyến nghị (miễn phí tham quan)',
  },
  {
    slug: 'lang-huong-thuy-xuan',
    region: Region.CENTRAL,
    name: 'Làng hương Thủy Xuân',
    craftTypeName: 'Hương & Tăm hương',
    craftTypeSlug: 'huong-tam-huong',
    province: 'TP. Huế',
    address: 'Dọc đường Huyền Trân Công Chúa, Phường Thủy Xuân, TP. Huế',
    lat: 16.4345,
    lng: 107.57348,
    shortDescription:
      'Làng làm hương hơn 700 năm ở cố đô Huế nổi bật với bó chân hương đa sắc xòe hoa.',
    description:
      'Xuất hiện thời Nguyễn phục vụ cung đình và phủ quan vùng Phú Xuân, nay là điểm trải nghiệm văn hóa - nhiếp ảnh biểu tượng của Huế.',
    history: 'TK XIV (~700 năm). Làng nghề truyền thống lâu đời cố đô Huế.',
    openingHours: '07:00-19:00 hằng ngày (miễn phí)',
  },
  {
    slug: 'lang-gom-bau-truc',
    region: Region.CENTRAL,
    name: 'Làng gốm Bàu Trúc',
    craftTypeName: 'Gốm sứ',
    craftTypeSlug: 'gom-su',
    province: 'Khánh Hòa',
    address: 'Thôn Bàu Trúc / Khu phố 7, Xã Ninh Phước (Ninh Thuận cũ), Khánh Hòa',
    lat: 11.52979,
    lng: 108.92501,
    shortDescription:
      'Làng gốm Chăm không bàn xoay, không nung lò, cổ xưa bậc nhất Đông Nam Á.',
    description:
      'Gồm 13 tộc họ Chăm theo mẫu hệ, phụ nữ giữ nghề thiêng gắn đền Po Klaong Can; nghệ nhân đi giật lùi quanh khối đất nặn tay và nung lộ thiên bằng củi/rơm.',
    history:
      'Lâu đời bậc nhất Đông Nam Á. Di sản VHPVT cần bảo vệ khẩn cấp UNESCO (29/11/2022).',
    openingHours: '06:00-18:00 hằng ngày (miễn phí)',
  },
  {
    slug: 'lang-hoa-sa-dec',
    region: Region.SOUTH,
    name: 'Làng hoa kiểng Sa Đéc',
    craftTypeName: 'Hoa kiểng',
    craftTypeSlug: 'hoa-kieng',
    province: 'Đồng Tháp',
    address: 'Đường Hoa Sa Đéc, rạch Sa Nhiên, Phường Sa Đéc, Đồng Tháp',
    lat: 10.290833,
    lng: 105.756111,
    shortDescription:
      'Thủ phủ hoa kiểng lớn nhất ĐBSCL với kỹ thuật trồng hoa trên giàn cao độc đáo.',
    description:
      'Hình thành cuối TK XIX tại Tân Quy Đông, cung ứng >2.000 loài hoa kiểng cho cả nước và xuất khẩu Đông Nam Á, gắn với Festival Hoa Sa Đéc.',
    history:
      'Cuối TK XIX (>100 năm). Di sản VHPVT Quốc gia (QĐ 4896/QĐ-BVHTTDL ngày 29/12/2025).',
    openingHours: 'Đường hoa mở cả ngày; KDL sinh thái 07:00-18:00',
  },
  {
    slug: 'lang-chieu-dinh-yen',
    region: Region.SOUTH,
    name: 'Làng chiếu Định Yên',
    craftTypeName: 'Chiếu & Cói',
    craftTypeSlug: 'chieu-coi',
    province: 'Đồng Tháp',
    address: 'Ấp An Lợi B, Rạch Ong - Ba Cải, Xã Lai Vung (Định Yên cũ), Đồng Tháp',
    lat: 10.309167,
    lng: 105.542222,
    shortDescription:
      'Làng dệt chiếu lác hơn trăm năm nổi danh với ký ức "chợ ma" họp giữa đêm bên rạch cầu Đình.',
    description:
      'Lưu dân Thái Bình, Nam Định mang nghề vào Nam; chợ đêm xưa phụ thuộc con nước nay được tái hiện phục vụ du lịch văn hóa.',
    history:
      'Đầu TK XX (>100 năm). Di sản VHPVT Quốc gia (2013, QĐ 3084); Đình Định Yên Di tích Quốc gia (2012).',
    openingHours: 'Mở cả ngày miễn phí',
  },
  {
    slug: 'lang-son-mai-tuong-binh-hiep',
    region: Region.SOUTH,
    name: 'Làng sơn mài Tương Bình Hiệp',
    craftTypeName: 'Sơn mài',
    craftTypeSlug: 'son-mai',
    province: 'TP. Hồ Chí Minh',
    address: 'Đường Hồ Văn Cống, KP 5, P. Chánh Hiệp (Bình Dương cũ), TP. Hồ Chí Minh',
    lat: 11.018611,
    lng: 106.640278,
    shortDescription:
      'Cái nôi sơn mài Nam Bộ với kỹ thuật cẩn xà cừ, vỏ trứng, dát vàng công phu.',
    description:
      'Hơn 200-300 năm lịch sử, ~25 công đoạn kéo dài 3-6 tháng: làm cốt gỗ, bó hom, cẩn xà cừ/vỏ trứng/dát vàng, vẽ màu, mài nước và phủ bóng.',
    history: '>200-300 năm. Di sản VHPVT Quốc gia (2016, QĐ 1328); hồ sơ OCOP 5 sao quốc gia.',
    openingHours: 'Tham quan đường làng miễn phí; giờ mở cửa tùy xưởng',
  },
  {
    slug: 'lang-gom-bien-hoa',
    region: Region.SOUTH,
    name: 'Làng gốm Biên Hòa',
    craftTypeName: 'Gốm sứ',
    craftTypeSlug: 'gom-su',
    province: 'Đồng Nai',
    address: 'CCN gốm sứ Tân Hạnh, bờ sông Đồng Nai, P. Biên Hòa, Đồng Nai',
    lat: 10.935556,
    lng: 106.805,
    shortDescription:
      'Dòng gốm giao thoa Việt - Hoa - Pháp nổi danh quốc tế với men xanh đồng trổ bông.',
    description:
      'Hình thành TK XVII dọc sông Đồng Nai, giao thoa mỹ thuật Trường Bá Nghệ; nổi bật kỹ thuật khắc chìm, chạm lộng và men xanh đồng nung ~1.200°C.',
    history: 'TK XVII (>300 năm; lò Phong Sơn 1827). Thương hiệu gốm men xanh đồng danh tiếng.',
    openingHours: 'Cty Gốm Biên Hòa 08:00-20:00; Lò Hoàn Thành T2-T7 07:00-17:00',
  },
  {
    slug: 'lang-gach-gom-mang-thit',
    region: Region.SOUTH,
    name: 'Làng gạch gốm Mang Thít',
    craftTypeName: 'Gốm sứ',
    craftTypeSlug: 'gom-su',
    province: 'Vĩnh Long',
    address: 'Dọc sông Mang Thít, Cổ Chiên, kinh Thầy Cai, Xã Nhơn Phú, Vĩnh Long',
    lat: 10.182778,
    lng: 106.086944,
    shortDescription:
      '"Vương quốc gạch đỏ" với hàng trăm tháp lò gạch gốm cao 10-12m soi bóng sông Cổ Chiên.',
    description:
      'Khởi nguồn TK XIX, đỉnh cao gần 3.000 miệng lò xuất khẩu Mỹ, Úc, Nhật; nay quy hoạch vùng Di sản đương đại ~3.060 ha (vùng lõi 330 ha).',
    history: 'TK XIX - đầu TK XX (>100 năm). Top 100 làng nghề trăm tuổi VN 2025 (VietKings).',
    openingHours: 'Đường ven kênh miễn phí; một số lò tham quan ~20.000 VND',
  },
];

interface ImageSeed {
  slug: string;
  category: string;
  url: string;
  caption: string;
  sourceName: string;
  licenseCredit: string;
}

const IMAGES: ImageSeed[] = [
  { slug: 'lang-gom-bat-trang', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:Ceramics_shop_in_B%C3%A1t_Tr%C3%A0ng,_Hanoi_(1_March_2018)_12.jpg', caption: 'Cửa hàng gốm sứ Bát Tràng', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-gom-bat-trang', category: 'process', url: 'https://commons.wikimedia.org/wiki/File:B%C3%A1t_Tr%C3%A0ng,_molded_ware.jpg', caption: 'Gốm tạo hình bằng khuôn', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-lua-van-phuc', category: 'cover', url: 'https://commons.wikimedia.org/wiki/File:L%E1%BB%A5aV%E1%BA%A1nPh%C3%BAc-2198867187_a0d4cdce3b_o.jpg', caption: 'Lụa dệt tại Vạn Phúc (2008)', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Flickr ntlam)' },
  { slug: 'lang-lua-van-phuc', category: 'process', url: 'https://commons.wikimedia.org/wiki/File:Van_Phuc_loom_punch_cards.jpg', caption: 'Thẻ đục lỗ khung cửi Jacquard', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-lua-van-phuc', category: 'process', url: 'https://commons.wikimedia.org/wiki/File:Van_Phuc_loom_punch_cards_02.jpg', caption: 'Cận cảnh thẻ đục lỗ dệt lụa', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-tranh-dong-ho', category: 'cover', url: 'https://commons.wikimedia.org/wiki/File:Dong_Ho_painting_-_Dai_cat.jpg', caption: 'Tranh Đông Hồ Đại cát', sourceName: 'Wikimedia Commons', licenseCredit: 'Public Domain (PDM 1.0)' },
  { slug: 'lang-tranh-dong-ho', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:Dong_Ho_painting_-_Ly_Ngu_vong_nguyet.jpg', caption: 'Tranh Lý ngư vọng nguyệt', sourceName: 'Wikimedia Commons', licenseCredit: 'Public Domain' },
  { slug: 'lang-huong-quang-phu-cau', category: 'cover', url: 'https://commons.wikimedia.org/wiki/File:Incense_in_Vietnam.jpg', caption: 'Phơi tăm hương đỏ (POTY 2023)', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY-SA 4.0 (Trantuanviet)' },
  { slug: 'lang-duc-dong-dai-bai', category: 'overview', url: 'https://commons.wikimedia.org/wiki/File:L%C4%83ng_m%E1%BB%99_C%E1%BB%A5_t%E1%BB%95_truy%E1%BB%81n_ngh%E1%BB%81_%C4%91%C3%BAc_%C4%91%E1%BB%93ng,_th%C3%B4n_Qu%E1%BA%A3ng_B%E1%BB%91,_x%C3%A3_Qu%E1%BA%A3ng_Ph%C3%BA,_huy%E1%BB%87n_L%C6%B0%C6%A1ng_T%C3%A0i,_t%E1%BB%89nh_B%E1%BA%AFc_Ninh.jpg', caption: 'Lăng mộ Tổ nghề đúc đồng Bắc Ninh', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-duc-dong-dai-bai', category: 'overview', url: 'https://commons.wikimedia.org/wiki/File:C%E1%BB%95ng_v%C3%A0o_L%C4%83ng_m%E1%BB%99_C%E1%BB%A5_t%E1%BB%95_truy%E1%BB%81n_ngh%E1%BB%81_%C4%91%C3%BAc_%C4%91%E1%BB%93ng,_th%C3%B4n_Qu%E1%BA%A3ng_B%E1%BB%91,_x%C3%A3_Qu%E1%BA%A3ng_Ph%C3%BA,_huy%E1%BB%87n_L%C6%B0%C6%A1ng_T%C3%A0i,_t%E1%BB%89nh_B%E1%BA%AFc_Ninh.jpg', caption: 'Cổng Lăng mộ Tổ nghề đúc đồng Bắc Ninh', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-gom-thanh-ha', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:Con_th%E1%BB%95i_-_L%C3%A0ng_g%E1%BB%91m_Thanh_H%C3%A0,_H%E1%BB%99i_An,_Vi%E1%BB%87t_Nam.jpg', caption: 'Con thổi đất nung Thanh Hà', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY-SA 3.0 / Hungda' },
  { slug: 'lang-gom-thanh-ha', category: 'overview', url: 'https://commons.wikimedia.org/wiki/File:S%E1%BA%A3n_ph%E1%BA%A9m_l%C3%A0ng_g%E1%BB%91m_Thanh_H%C3%A0.JPG', caption: 'Sản phẩm gốm Thanh Hà', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-da-my-nghe-non-nuoc', category: 'cover', url: 'https://commons.wikimedia.org/wiki/File:Marble_Mountain_sculpture_shop.jpg', caption: 'Cửa hàng đá Non Nước', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY 2.0 / viajar24h.com' },
  { slug: 'lang-da-my-nghe-non-nuoc', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:Marble_Mtn_sculpture_display.jpg', caption: 'Trưng bày tượng đá Non Nước', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-moc-kim-bong', category: 'cover', url: 'https://commons.wikimedia.org/wiki/File:Kim_Bong_village_gate.JPG', caption: 'Cổng làng mộc Kim Bồng', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY-SA 3.0 / Dragfyre' },
  { slug: 'lang-moc-kim-bong', category: 'process', url: 'https://commons.wikimedia.org/wiki/File:Wood_Carver_Kim_Bong.JPG', caption: 'Nghệ nhân chạm khắc gỗ Kim Bồng', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY-SA 3.0 / Dragfyre' },
  { slug: 'lang-moc-kim-bong', category: 'experience', url: 'https://commons.wikimedia.org/wiki/File:Kim_Bong_Ferry_Hoi_An.jpg', caption: 'Đò qua sông Thu Bồn', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY-SA 3.0 / Dragfyre' },
  { slug: 'lang-moc-kim-bong', category: 'overview', url: 'https://commons.wikimedia.org/wiki/File:Huynh_Ri_Sign_Kim_Bong.JPG', caption: 'Biển hiệu mộc Huỳnh Ri', sourceName: 'Wikimedia Commons', licenseCredit: 'CC / Dragfyre' },
  { slug: 'lang-huong-thuy-xuan', category: 'cover', url: 'https://commons.wikimedia.org/wiki/File:Hue_Vietnam_Incense-stick-sale-near-Tomb-of-Emperor-T%E1%BB%B1-%C4%90%E1%BB%A9c-01.jpg', caption: 'Sạp hương gần lăng Tự Đức', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY-SA 3.0 / CEphoto, Uwe Aranas' },
  { slug: 'lang-gom-bau-truc', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:G%E1%BB%91m_B%C3%A0u_Tr%C3%BAc.JPG', caption: 'Sản phẩm gốm Bàu Trúc', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY-SA 3.0 / Liftold' },
  { slug: 'lang-gom-bau-truc', category: 'overview', url: 'https://commons.wikimedia.org/wiki/File:H%E1%BB%A3p_t%C3%A1c_x%C3%A3_G%E1%BB%91m_Ch%C4%83m_B%C3%A0u_Tr%C3%BAc.jpg', caption: 'HTX Gốm Chăm Bàu Trúc', sourceName: 'Wikimedia Commons', licenseCredit: 'CC BY-SA 4.0 / Windrain' },
  { slug: 'lang-gom-bau-truc', category: 'cover', url: 'https://commons.wikimedia.org/wiki/File:L%C3%A0ng_g%E1%BB%91m_B%E1%BA%A7u_Tr%C3%BAc,_Ph%C6%B0%E1%BB%9Bc_D%C3%A2n,_Ninh_Ph%C6%B0%E1%BB%9Bc.jpg', caption: 'Toàn cảnh làng gốm Bàu Trúc', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-hoa-sa-dec', category: 'overview', url: 'https://commons.wikimedia.org/wiki/File:S%C3%B4ng_Sa_%C4%90%C3%A9c.jpg', caption: 'Sông Sa Đéc gần chợ', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-hoa-sa-dec', category: 'overview', url: 'https://commons.wikimedia.org/wiki/File:Sa_Dec_Province_1885.jpg', caption: 'Bản đồ Sa Đéc 1885', sourceName: 'Wikimedia Commons', licenseCredit: 'Public Domain / Gallica' },
  { slug: 'lang-chieu-dinh-yen', category: 'overview', url: 'https://commons.wikimedia.org/wiki/File:%C4%90%E1%BB%8Bnh_Y%C3%AAn_temple.jpg', caption: 'Đình thần Định Yên', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-chieu-dinh-yen', category: 'experience', url: 'https://commons.wikimedia.org/wiki/File:B%C3%A0n_th%E1%BB%9D_%C4%91%C3%ACnh_%C4%90%E1%BB%8Bnh_Y%C3%AAn.jpg', caption: 'Bàn thờ đình Định Yên', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-son-mai-tuong-binh-hiep', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:Four_seasons,_lacquer_engraving_-_Vietnam_National_Museum_of_Fine_Arts_-_Hanoi,_Vietnam_-_DSC05121.JPG', caption: 'Tranh sơn mài tham khảo (BTMT VN)', sourceName: 'Wikimedia Commons', licenseCredit: 'CC0 (Daderot)' },
  { slug: 'lang-gom-bien-hoa', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:Bien_Hoa_Fine_Art_Ceramic_(9997599073).jpg', caption: 'Gốm mỹ nghệ Biên Hòa', sourceName: 'Wikimedia Commons', licenseCredit: 'WorldHistoryPics' },
  { slug: 'lang-gom-bien-hoa', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:Rice_container,_Bien_Hoa_ceramic,_green_glaze_-_Nguyen_dynasty,_19th_century_AD_-_Vietnam_National_Museum_of_Fine_Arts_-_Hanoi,_Vietnam_-_DSC05298.JPG', caption: 'Thạp gốm men xanh TK19', sourceName: 'Wikimedia Commons', licenseCredit: 'CC0 / Public Domain' },
  { slug: 'lang-gom-bien-hoa', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:Pot,_Bien_Hoa_ceramic,_brown_glaze_-_Nguyen_dynasty,_19th_century_AD_-_Vietnam_National_Museum_of_Fine_Arts_-_Hanoi,_Vietnam_-_DSC05300.JPG', caption: 'Bình gốm men nâu TK19', sourceName: 'Wikimedia Commons', licenseCredit: 'CC0 / Public Domain' },
  { slug: 'lang-gom-bien-hoa', category: 'product', url: 'https://commons.wikimedia.org/wiki/File:B%E1%BA%A3o_t%C3%A0ng_M%E1%BB%B9_thu%E1%BA%ADt_Tp_(%C4%90%E1%BB%93_g%E1%BB%91m_Bi%C3%AAn_H%C3%B2a,_ch%C3%A2n_n%E1%BA%BFn)_(1).jpg', caption: 'Chân nến gốm Biên Hòa', sourceName: 'Wikimedia Commons', licenseCredit: 'CC (Commons)' },
  { slug: 'lang-gach-gom-mang-thit', category: 'cover', url: 'https://commons.wikimedia.org/wiki/File:L%C3%B2_g%E1%BA%A1ch_Mang_Th%C3%ADt_V%C4%A9nh_Long.jpg', caption: 'Lò gạch Mang Thít', sourceName: 'Wikimedia Commons', licenseCredit: 'Tuong Lam Photos' },
  { slug: 'lang-gach-gom-mang-thit', category: 'artisan', url: 'https://commons.wikimedia.org/wiki/File:Woman_working_in_a_brick_kiln_in_Mang_Thit,_Vinh_Long,_Vietnam.jpg', caption: 'Thợ làm trong lò gạch Mang Thít', sourceName: 'Wikimedia Commons', licenseCredit: 'Trantuonglam' },
];

interface VideoSeed {
  slug: string;
  category: string;
  url: string;
  title: string;
  duration?: string;
  caption: string;
  credit: string;
}

const VIDEOS: VideoSeed[] = [
  { slug: 'lang-gom-bat-trang', category: 'process', url: 'https://www.youtube.com/watch?v=MdeIZ1xHlD0', title: 'Tinh Hoa Các Bước Làm Gốm Thủ Công Bát Tràng', caption: '6 bước làm gốm thủ công Bát Tràng', credit: 'Nhân Trí Dũng (2024)' },
  { slug: 'lang-gom-bat-trang', category: 'process', url: 'https://www.youtube.com/watch?v=o2dYqo2hnzg', title: 'Quy trình làm gốm Bát Tràng', caption: 'Quy trình chế tác gốm Bát Tràng', credit: '@hangshino (2025)' },
  { slug: 'lang-gom-bat-trang', category: 'interview', url: 'https://www.youtube.com/watch?v=sB5rVenOTD4', title: 'Gặp gỡ nghệ nhân Nguyễn Văn Hưng', caption: 'Tham quan cùng nghệ nhân gốm Bát Tràng', credit: 'NgocNhi travel (2019)' },
  { slug: 'lang-gom-bat-trang', category: 'interview', url: 'https://www.youtube.com/watch?v=6umEmS7AZj4', title: 'Người giữ lửa nghề - Nghệ nhân Hà Thị Vinh', caption: 'Câu chuyện bảo tồn gốm Bát Tràng', credit: 'YouTube (2022)' },
  { slug: 'lang-lua-van-phuc', category: 'overview', url: 'https://www.youtube.com/watch?v=1uLOa8oDBP0', title: 'Van Phuc Silk Village: World-class craft village', caption: 'Gia nhập Mạng lưới Thủ công sáng tạo TG', credit: 'YouTube (2025)' },
  { slug: 'lang-lua-van-phuc', category: 'process', url: 'https://www.youtube.com/watch?v=I_gYReWSHPU', title: 'Dệt lụa ở Vạn Phúc - Nhịp sống Hà Nội', caption: 'Kỹ thuật dệt lụa tơ tằm Vạn Phúc', credit: 'YouTube (2023)' },
  { slug: 'lang-lua-van-phuc', category: 'interview', url: 'https://www.youtube.com/watch?v=ubxDksPw_lg', title: 'Người lưu giữ lụa vân - Nghệ nhân Hà Nội', caption: 'Nghệ nhân giữ dòng lụa vân truyền thống', credit: 'YouTube (2024)' },
  { slug: 'lang-lua-van-phuc', category: 'experience', url: 'https://www.youtube.com/watch?v=TOufveEvjRg', title: 'Lụa Vạn Phúc - Nơi nghìn năm dệt gió', caption: 'Trải nghiệm làng lụa hơn 1.000 năm tuổi', credit: 'VTV Index (2025)' },
  { slug: 'lang-tranh-dong-ho', category: 'process', url: 'https://www.youtube.com/watch?v=nilC-HGA28o', title: 'Quy trình làm giấy Dó, giấy Điệp & in tranh', caption: 'Các bước làm giấy điệp và in tranh', credit: 'YouTube (2023)' },
  { slug: 'lang-tranh-dong-ho', category: 'process', url: 'https://www.youtube.com/watch?v=X8ywQqxhyhc', title: 'Đặc sắc quy trình làm tranh Đông Hồ', caption: 'Kỹ thuật in ván gỗ thủ công Đông Hồ', credit: 'YouTube (2022)' },
  { slug: 'lang-tranh-dong-ho', category: 'overview', url: 'https://www.youtube.com/watch?v=9WvJY28LTBs', title: 'Giữ lửa làng nghề tranh Đông Hồ - VTV4', caption: 'Phóng sự sau ghi danh UNESCO 2025', credit: 'VTV4 (2025)' },
  { slug: 'lang-tranh-dong-ho', category: 'overview', url: 'https://www.youtube.com/watch?v=ca96GEqQRTE', title: 'Tranh Đông Hồ được UNESCO ghi danh - VTV4', caption: 'Di sản thứ 17 của VN được UNESCO ghi danh', credit: 'VTV4 (2025)' },
  { slug: 'lang-huong-quang-phu-cau', category: 'experience', url: 'https://www.youtube.com/watch?v=euOCDw5YosE', title: 'Trải nghiệm làng hương Quảng Phú Cầu 100 năm', caption: 'Không gian rực đỏ làng hương Hà Nội', credit: 'dot đi đâu đó? (2025)' },
  { slug: 'lang-huong-quang-phu-cau', category: 'overview', url: 'https://www.youtube.com/watch?v=mwTGUcAHOGw', title: 'Hương thơm đất trời tại Quảng Phú Cầu - VTC10', caption: 'Nghề làm tăm hương hơn 100 năm tuổi', credit: 'VTC10 (2024)' },
  { slug: 'lang-huong-quang-phu-cau', category: 'overview', url: 'https://www.youtube.com/watch?v=711qC2EPfm0', title: 'Quảng Phú Cầu nhộn nhịp giáp Tết - VTV24', caption: 'Mùa sản xuất hương cao điểm cận Tết', credit: 'VTV24 (2024)' },
  { slug: 'lang-huong-quang-phu-cau', category: 'overview', url: 'https://www.youtube.com/watch?v=HXFGjiZFcek', title: 'Rực rỡ sắc hương trăm năm - VTV3', caption: 'Văn hóa & du lịch làng hương Quảng Phú Cầu', credit: 'VTV3 (2023)' },
  { slug: 'lang-duc-dong-dai-bai', category: 'overview', url: 'https://www.youtube.com/watch?v=d95sTwXWz8w', title: 'Làng Đúc Đồng Đại Bái - VTV2', caption: 'Khám phá nghề đúc đồng truyền thống', credit: 'VTV2 (2023)' },
  { slug: 'lang-duc-dong-dai-bai', category: 'process', url: 'https://www.youtube.com/watch?v=xhzY4ZBE8po', title: 'Nghề Đúc Đồng ở Đại Bái - Bắc Ninh', caption: 'Tư liệu đúc và hoàn thiện đồ đồng', credit: 'YouTube (2014)' },
  { slug: 'lang-duc-dong-dai-bai', category: 'interview', url: 'https://www.youtube.com/watch?v=YOYNx2QTpn0', title: 'Northern Artisan Breathes Life into Dai Bai Bronze', caption: 'Chân dung nghệ nhân đúc đồng Đại Bái', credit: 'YouTube (2026)' },
  { slug: 'lang-gom-thanh-ha', category: 'overview', url: 'https://www.youtube.com/watch?v=SZrMiluFlEk', title: '500 năm thăng trầm làng nghề truyền thống Việt Nam', caption: 'Lịch sử 500 năm làng gốm Thanh Hà', credit: 'YouTube' },
  { slug: 'lang-gom-thanh-ha', category: 'interview', url: 'https://www.youtube.com/watch?v=VS1O6RY4mbY', title: 'Podcast: Gốm Thanh Hà trong hành trình lột xác', caption: 'Câu chuyện chuyển mình của làng gốm', credit: 'Báo Tuổi Trẻ (TTO)' },
  { slug: 'lang-gom-thanh-ha', category: 'process', url: 'https://www.youtube.com/watch?v=IcoLgabS01M', title: 'Thanh Ha Pottery Village - VTV4', duration: '~15:56', caption: 'Phóng sự nghề gốm Thanh Hà trên VTV4', credit: 'VTV4 (@VTV4go)' },
  { slug: 'lang-gom-thanh-ha', category: 'experience', url: 'https://www.youtube.com/watch?v=pGDVHIr-Ev0', title: 'Làng gốm Thanh Hà - Nơi lưu giữ nét đẹp Hội An', caption: 'Tham quan làng gốm cổ ven sông Thu Bồn', credit: '@dnrt2' },
  { slug: 'lang-da-my-nghe-non-nuoc', category: 'overview', url: 'https://www.youtube.com/watch?v=Bw4pGnAsC2g', title: 'Làng Đá Mỹ Nghệ Non Nước - Nơi đá hóa tâm hồn', caption: 'Giới thiệu nghề điêu khắc đá Non Nước', credit: 'VOVTV Travel' },
  { slug: 'lang-da-my-nghe-non-nuoc', category: 'experience', url: 'https://www.youtube.com/watch?v=BKZlU77B9rw', title: 'Làng Đá Mỹ Nghệ Non Nước - Đà Nẵng', caption: 'Tham quan cơ sở điêu khắc Dũng Tuyết', credit: 'Tuyet Nguyen Vườn Ngô' },
  { slug: 'lang-da-my-nghe-non-nuoc', category: 'process', url: 'https://www.youtube.com/watch?v=Yl5vVLTRjUM', title: 'Đá mỹ nghệ Non Nước 400 năm danh trấn', caption: 'Phóng sự giao thoa Việt-Chăm và chế tác đá', credit: 'YouTube' },
  { slug: 'lang-da-my-nghe-non-nuoc', category: 'overview', url: 'https://www.youtube.com/watch?v=52Twg9sKUWA', title: 'Ký sự miền trung: Làng đá Non Nước', caption: 'Ký sự về kỹ thuật điêu khắc đá Đà Nẵng', credit: 'YouTube' },
  { slug: 'lang-moc-kim-bong', category: 'overview', url: 'https://www.youtube.com/watch?v=40R893nub5E', title: 'Làng mộc Kim Bồng - Trăm miền hội tụ', caption: 'Giới thiệu làng mộc cổ từ thế kỷ XVI', credit: 'YouTube' },
  { slug: 'lang-moc-kim-bong', category: 'interview', url: 'https://www.youtube.com/watch?v=WS3yGLhnlNw', title: 'Người dân làng mộc Kim Bồng mong có người giữ nghề', caption: 'Tâm tư truyền nghề cho thế hệ trẻ', credit: 'Báo Lao Động' },
  { slug: 'lang-moc-kim-bong', category: 'process', url: 'https://www.youtube.com/watch?v=PXXz1WNP1KE', title: 'Inside Vietnam 500-Year-Old Kim Bong Carpentry Village', caption: 'Khám phá xưởng mộc 500 năm tuổi', credit: 'YouTube' },
  { slug: 'lang-moc-kim-bong', category: 'overview', url: 'https://www.youtube.com/watch?v=zQy3tJtGCSE', title: 'HERITAGE MARK - KIM BONG CARPENTRY VILLAGE', caption: 'Dấu ấn di sản làng mộc Kim Bồng', credit: 'Báo & PTTH Đà Nẵng' },
  { slug: 'lang-huong-thuy-xuan', category: 'experience', url: 'https://www.youtube.com/watch?v=qciVmwpSpAA', title: 'Làng Hương Thủy Xuân Huế', caption: 'Tham quan 84 Huyền Trân Công Chúa', credit: 'YouTube' },
  { slug: 'lang-huong-thuy-xuan', category: 'experience', url: 'https://www.youtube.com/watch?v=gLIiQIEOBiY', title: 'Review: Làng Hương Thuỷ Xuân - Thang Vu', caption: 'Review chụp ảnh tại làng hương Huế', credit: 'Thang Vu (@vuthangtv)' },
  { slug: 'lang-huong-thuy-xuan', category: 'process', url: 'https://www.youtube.com/watch?v=Tbx1GYfkCE4', title: 'Sắc màu làng hương Thủy Xuân - Làng nghề Việt', caption: 'Sắc màu và quy trình làm hương thủ công', credit: 'Tư liệu TH VOV' },
  { slug: 'lang-huong-thuy-xuan', category: 'overview', url: 'https://www.youtube.com/watch?v=1K_fDt0PoEI', title: 'Discover Thuy Xuan Incense Village', caption: 'Vẻ đẹp làng hương giữa lòng cố đô Huế', credit: '@TraveltoVietnamOfficial' },
  { slug: 'lang-gom-bau-truc', category: 'overview', url: 'https://www.youtube.com/watch?v=CsOSBPCrJ6c', title: 'Làng gốm Bàu Trúc tỉnh Khánh Hòa hối hả vào xuân', caption: 'Không khí sản xuất đón xuân tại Ninh Phước', credit: 'VOV (@baodientuvov)' },
  { slug: 'lang-gom-bau-truc', category: 'experience', url: 'https://www.youtube.com/watch?v=0zsgil90WsE', title: 'Trải nghiệm: Gốm Chăm Bàu Trúc - NTV', caption: 'Trải nghiệm làm gốm truyền thống Chăm', credit: 'NTV' },
  { slug: 'lang-gom-bau-truc', category: 'process', url: 'https://www.youtube.com/watch?v=1TUQ2-DiFu0', title: 'Cách lọc đất sét để làm gốm Bàu Trúc', caption: 'Công đoạn lọc đất, chà láng, tạo hoa văn', credit: 'YouTube' },
  { slug: 'lang-gom-bau-truc', category: 'overview', url: 'https://www.youtube.com/watch?v=CRYSQN-aVMA', title: 'UNESCO vinh danh nghệ thuật làm gốm người Chăm', caption: 'Bản tin UNESCO ghi danh ngày 29/11/2022', credit: 'Truyền Hình Nhân Dân' },
  { slug: 'lang-hoa-sa-dec', category: 'overview', url: 'https://www.youtube.com/watch?v=8TnlPvril_o', title: 'Trăm năm Làng hoa Sa Đéc', caption: 'Lịch sử trăm năm làng hoa (12/2025)', credit: 'THDT' },
  { slug: 'lang-hoa-sa-dec', category: 'experience', url: 'https://www.youtube.com/watch?v=IdmTHS0_1kU', title: 'Làng hoa Sa Đéc 2026', caption: 'Tham quan, giá hoa Tết 2026', credit: 'Bước Chân Miền Tây' },
  { slug: 'lang-hoa-sa-dec', category: 'overview', url: 'https://www.youtube.com/watch?v=L8Vk9zNFnVk', title: 'Festival Hoa Kiểng Sa Đéc', caption: 'Festival lần II năm 2025', credit: 'Đồng Tháp ngày nay' },
  { slug: 'lang-hoa-sa-dec', category: 'overview', url: 'https://www.youtube.com/watch?v=wwRjuBUNPfs', title: 'Khai mạc Festival Sa Đéc II', caption: 'Bản tin khai mạc (28/12/2025)', credit: 'THDT' },
  { slug: 'lang-chieu-dinh-yen', category: 'overview', url: 'https://www.youtube.com/watch?v=Wc5qfGTIW6I', title: 'Làng dệt chiếu Định Yên', caption: 'Trăm năm di sản (02/2026)', credit: 'THDT' },
  { slug: 'lang-chieu-dinh-yen', category: 'overview', url: 'https://www.youtube.com/watch?v=rEDAdn4BumY', title: 'Chiếu Định Yên trăm năm', caption: 'Phóng sự làng nghề (09/2023)', credit: 'THDT' },
  { slug: 'lang-chieu-dinh-yen', category: 'experience', url: 'https://www.youtube.com/watch?v=dVXJvWjO4xA', title: 'Trải nghiệm chợ ma Định Yên', caption: 'Tái hiện chợ ma trăng tròn', credit: 'Cần Thơ TV' },
  { slug: 'lang-chieu-dinh-yen', category: 'process', url: 'https://www.youtube.com/watch?v=FZQMzcel6pg', title: 'Nghề dệt chiếu Định Yên', caption: 'Kỹ thuật dệt chiếu (02/2023)', credit: 'VTV4' },
  { slug: 'lang-son-mai-tuong-binh-hiep', category: 'overview', url: 'https://www.youtube.com/watch?v=eZGwNgFYQAA', title: 'Tương Bình Hiệp - Nơi nghề ở lại', caption: 'Di sản P. Chánh Hiệp (02/2026)', credit: 'YouTube' },
  { slug: 'lang-son-mai-tuong-binh-hiep', category: 'overview', url: 'https://www.youtube.com/watch?v=p-t8fsZtRUM', title: 'Khám phá sơn mài Tương Bình Hiệp', caption: 'Chuyên đề làng nghề (02/2023)', credit: 'BTV' },
  { slug: 'lang-son-mai-tuong-binh-hiep', category: 'process', url: 'https://www.youtube.com/watch?v=4YkQjVia1cU', title: 'Quy trình làm tranh sơn mài', caption: 'Chi tiết công đoạn (11/2024)', credit: 'Thanh Bình Lê' },
  { slug: 'lang-son-mai-tuong-binh-hiep', category: 'interview', url: 'https://www.youtube.com/watch?v=65OvufEUXJM', title: 'Khám phá làng sơn mài', caption: 'Nghệ nhân & làng nghề (09/2023)', credit: 'BTV' },
  { slug: 'lang-gom-bien-hoa', category: 'overview', url: 'https://www.youtube.com/watch?v=Za8fEmuB3Q4', title: 'Gốm Biên Hòa: Lửa và đất', caption: 'Di sản trăm năm (10/2025)', credit: 'VTV' },
  { slug: 'lang-gom-bien-hoa', category: 'process', url: 'https://www.youtube.com/watch?v=EBBd6ySniJU', title: 'Phim tài liệu Gốm Biên Hòa', caption: 'Giao thoa men màu (05/2024)', credit: 'YouTube' },
  { slug: 'lang-gom-bien-hoa', category: 'experience', url: 'https://www.youtube.com/watch?v=KlpPnltPtxg', title: 'Một ngày làm nghệ nhân gốm', caption: 'Trải nghiệm vuốt nặn (08/2026)', credit: 'SGGP' },
  { slug: 'lang-gach-gom-mang-thit', category: 'overview', url: 'https://www.youtube.com/watch?v=9FH619BdU6o', title: 'Vương quốc gạch gốm 4K', caption: 'Toàn cảnh di sản (07/2023)', credit: 'YouTube' },
  { slug: 'lang-gach-gom-mang-thit', category: 'overview', url: 'https://www.youtube.com/watch?v=VOx05b83Xpc', title: 'Vương quốc gạch gốm Tập 2', caption: 'Hướng đi mới làng nghề (12/2021)', credit: 'THVL' },
  { slug: 'lang-gach-gom-mang-thit', category: 'experience', url: 'https://www.youtube.com/watch?v=9H0yH89Zj4c', title: 'Lạc vào Vương Quốc Đỏ', caption: 'Đường đi & sông Cổ Chiên (12/2020)', credit: 'YouTube' },
  { slug: 'lang-gach-gom-mang-thit', category: 'experience', url: 'https://www.youtube.com/watch?v=8yr9NnfDFfQ', title: 'Du lịch Vĩnh Long 2026', caption: 'Cù lao An Bình - Mang Thít', credit: 'YouTube' },
];

function extractYouTubeId(url: string): string | null {
  try {
    return new URL(url).searchParams.get('v');
  } catch {
    return null;
  }
}

async function resolveWikimediaDirectUrl(wikiUrl: string): Promise<string | null> {
  const marker = '/wiki/';
  const idx = wikiUrl.indexOf(marker);
  if (idx === -1) return null;
  const title = decodeURIComponent(wikiUrl.slice(idx + marker.length));
  if (!title.startsWith('File:')) return null;

  try {
    const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url&iiurlwidth=1280&format=json`;
    const res = await fetch(apiUrl, {
      headers: { 'User-Agent': 'ApexCultureApp/1.0 (cultural-heritage-seed)' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { pages?: Record<string, { imageinfo?: Array<{ thumburl?: string; url?: string }> }> };
    };
    const pages = data.query?.pages ?? {};
    const first = Object.values(pages)[0];
    return first?.imageinfo?.[0]?.thumburl ?? first?.imageinfo?.[0]?.url ?? null;
  } catch {
    return null;
  }
}

async function maybeUploadToCloudinary(
  imageUrl: string,
  villageSlug: string,
  category: string,
): Promise<string> {
  if (!useCloudinary) return imageUrl;
  try {
    const res = await cloudinary.uploader.upload(imageUrl, {
      folder: `${cloudFolder}/villages/${villageSlug}`,
      resource_type: 'image',
      tags: [villageSlug, category],
      timeout: 25000,
    });
    return res.secure_url;
  } catch (err) {
    console.warn(`  [Cloudinary skip] ${villageSlug}: ${err instanceof Error ? err.message : err}`);
    return imageUrl;
  }
}

async function main() {
  console.log(`Seeding 15 master villages (Cloudinary=${useCloudinary ? 'ON' : 'OFF'})...`);
  const villageIdBySlug = new Map<string, string>();
  const coverBySlug = new Map<string, string>();

  // 1. Upsert craft types & villages
  for (const v of VILLAGES) {
    const craftType = await prisma.craftType.upsert({
      where: { slug: v.craftTypeSlug },
      update: {},
      create: {
        name: v.craftTypeName,
        slug: v.craftTypeSlug,
      },
    });

    const dbSlug = SLUG_ALIAS[v.slug] ?? v.slug;
    const village = await prisma.craftVillage.upsert({
      where: { slug: dbSlug },
      update: {
        name: v.name,
        shortDescription: v.shortDescription,
        description: v.description,
        history: v.history,
        address: v.address,
        province: v.province,
        region: v.region,
        latitude: v.lat,
        longitude: v.lng,
        openingHours: v.openingHours,
        isVerified: true,
        status: 'ACTIVE',
      },
      create: {
        craftTypeId: craftType.id,
        name: v.name,
        slug: dbSlug,
        shortDescription: v.shortDescription,
        description: v.description,
        history: v.history,
        address: v.address,
        province: v.province,
        region: v.region,
        latitude: v.lat,
        longitude: v.lng,
        openingHours: v.openingHours,
        isVerified: true,
        status: 'ACTIVE',
      },
    });

    villageIdBySlug.set(v.slug, village.id);
    if (village.thumbnailUrl) coverBySlug.set(v.slug, village.thumbnailUrl);
  }
  console.log(`Upserted ${villageIdBySlug.size} craft villages.`);

  // 2. Insert 58 YouTube videos via raw SQL (works even without regenerating Prisma Client)
  let videoCount = 0;
  for (let i = 0; i < VIDEOS.length; i++) {
    const vid = VIDEOS[i];
    const villageId = villageIdBySlug.get(vid.slug);
    if (!villageId) continue;
    const ytId = extractYouTubeId(vid.url);
    const thumb = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null;

    await prisma.$executeRaw`
      INSERT INTO "village_media"
        ("id", "village_id", "media_type", "category", "title", "caption", "url", "thumbnail_url", "platform", "duration", "source_name", "license_credit", "sort_order", "is_active", "created_at", "updated_at")
      VALUES
        (${randomUUID()}::uuid, ${villageId}::uuid, 'VIDEO'::"MediaType", ${vid.category}, ${vid.title}, ${vid.caption}, ${vid.url}, ${thumb}, 'YouTube', ${vid.duration ?? null}, 'YouTube', ${vid.credit}, ${i}, true, NOW(), NOW())
      ON CONFLICT ("village_id", "media_type", "url")
      DO UPDATE SET
        "title" = EXCLUDED."title",
        "caption" = EXCLUDED."caption",
        "thumbnail_url" = EXCLUDED."thumbnail_url",
        "duration" = EXCLUDED."duration",
        "license_credit" = EXCLUDED."license_credit",
        "updated_at" = NOW()
    `;
    videoCount++;
    if (!coverBySlug.has(vid.slug) && thumb) {
      coverBySlug.set(vid.slug, thumb);
    }
  }
  console.log(`Upserted ${videoCount} YouTube videos into village_media.`);

  // 3. Resolve Wikimedia images & upload cover/images to Cloudinary (fallback to original URL)
  let imageCount = 0;
  let uploadedCount = 0;
  for (let i = 0; i < IMAGES.length; i++) {
    const img = IMAGES[i];
    const villageId = villageIdBySlug.get(img.slug);
    if (!villageId) continue;

    const directUrl = await resolveWikimediaDirectUrl(img.url);
    let finalUrl = img.url;
    let thumbUrl: string | null = null;

    if (directUrl) {
      finalUrl = await maybeUploadToCloudinary(directUrl, img.slug, img.category);
      thumbUrl = finalUrl;
      if (finalUrl.includes('res.cloudinary.com')) {
        uploadedCount++;
        if (img.category === 'cover' || !coverBySlug.get(img.slug)?.includes('res.cloudinary.com')) {
          coverBySlug.set(img.slug, finalUrl);
        }
      }
    }

    await prisma.$executeRaw`
      INSERT INTO "village_media"
        ("id", "village_id", "media_type", "category", "title", "caption", "url", "thumbnail_url", "platform", "duration", "source_name", "license_credit", "sort_order", "is_active", "created_at", "updated_at")
      VALUES
        (${randomUUID()}::uuid, ${villageId}::uuid, 'IMAGE'::"MediaType", ${img.category}, ${img.caption}, ${img.caption}, ${finalUrl}, ${thumbUrl ?? finalUrl}, 'Wikimedia Commons', NULL, ${img.sourceName}, ${img.licenseCredit}, ${i}, true, NOW(), NOW())
      ON CONFLICT ("village_id", "media_type", "url")
      DO UPDATE SET
        "caption" = EXCLUDED."caption",
        "thumbnail_url" = EXCLUDED."thumbnail_url",
        "license_credit" = EXCLUDED."license_credit",
        "updated_at" = NOW()
    `;
    imageCount++;
  }
  console.log(`Upserted ${imageCount} images (${uploadedCount} uploaded to Cloudinary).`);

  // 4. Update thumbnail_url & cover_image_url on craft_villages
  for (const [slug, coverUrl] of coverBySlug.entries()) {
    const villageId = villageIdBySlug.get(slug);
    if (!villageId || !coverUrl) continue;
    await prisma.$executeRaw`
      UPDATE "craft_villages"
      SET "thumbnail_url" = COALESCE(${coverUrl}, "thumbnail_url"),
          "cover_image_url" = COALESCE(${coverUrl}, "cover_image_url")
      WHERE "id" = ${villageId}::uuid
    `;
  }

  console.log('Master data seed complete!');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
