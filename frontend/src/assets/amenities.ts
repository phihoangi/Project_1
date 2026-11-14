export interface AmenityVisual {
  image: string;       // Rich multi-layered SVG data URI (400x220 viewBox, vibrant gradients, architectural/sport scene illustration)
  gradient: string;    // Tailwind gradient classes e.g. "from-sky-600 to-indigo-700"
  badge: string;       // Short Vietnamese highlight badge e.g. "Đặt theo khung giờ", "Phong cách Resort", "Tiện ích BBQ"
  accentColor: string; // Hex color e.g. "#0284c7"
  tagline: string;     // Short evocative Vietnamese subtitle
}

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const AMENITY_VISUALS: Record<string, AmenityVisual> = {
  BADMINTON: {
    gradient: 'from-emerald-600 to-teal-700',
    badge: 'Đặt theo khung giờ',
    accentColor: '#059669',
    tagline: 'Cụm 4 sân tiêu chuẩn thi đấu nội khu Sapphire 2 — Mặt thảm chống trượt cao cấp',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="bm-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#064e3b" />
            <stop offset="55%" stop-color="#047857" />
            <stop offset="100%" stop-color="#0f766e" />
          </linearGradient>
          <linearGradient id="bm-court" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10b981" />
            <stop offset="100%" stop-color="#059669" />
          </linearGradient>
          <linearGradient id="bm-glow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#a7f3d0" stop-opacity="0" />
            <stop offset="50%" stop-color="#6ee7b7" stop-opacity="0.85" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.95" />
          </linearGradient>
        </defs>
        <!-- Sky & ambient glow -->
        <rect width="400" height="220" fill="url(#bm-sky)" />
        <circle cx="330" cy="45" r="70" fill="#34d399" opacity="0.18" />
        <circle cx="70" cy="30" r="50" fill="#2dd4bf" opacity="0.14" />

        <!-- Sapphire 2 Apartment Towers silhouette -->
        <g fill="#065f46" opacity="0.55">
          <rect x="28" y="38" width="38" height="95" rx="3" />
          <rect x="74" y="26" width="44" height="107" rx="3" />
          <rect x="285" y="32" width="42" height="101" rx="3" />
          <rect x="334" y="46" width="36" height="87" rx="3" />
        </g>
        <!-- Tower windows -->
        <g fill="#a7f3d0" opacity="0.35">
          <rect x="82" y="36" width="8" height="4" rx="1" />
          <rect x="96" y="36" width="8" height="4" rx="1" />
          <rect x="82" y="46" width="8" height="4" rx="1" />
          <rect x="96" y="46" width="8" height="4" rx="1" />
          <rect x="82" y="56" width="8" height="4" rx="1" />
          <rect x="295" y="42" width="8" height="4" rx="1" />
          <rect x="309" y="42" width="8" height="4" rx="1" />
          <rect x="295" y="52" width="8" height="4" rx="1" />
        </g>

        <!-- Perspective Court Apron -->
        <polygon points="0,125 400,125 400,220 0,220" fill="#064e3b" opacity="0.85" />
        <!-- Isometric Badminton Court -->
        <polygon points="75,134 325,134 375,208 25,208" fill="url(#bm-court)" stroke="#ecfdf5" stroke-width="2.5" />
        <!-- Inner singles lines -->
        <line x1="95" y1="134" x2="52" y2="208" stroke="#d1fae5" stroke-width="1.5" opacity="0.85" />
        <line x1="305" y1="134" x2="348" y2="208" stroke="#d1fae5" stroke-width="1.5" opacity="0.85" />
        <!-- Service lines -->
        <line x1="58" y1="159" x2="342" y2="159" stroke="#ecfdf5" stroke-width="1.5" opacity="0.9" />
        <line x1="42" y1="183" x2="358" y2="183" stroke="#ecfdf5" stroke-width="1.5" opacity="0.9" />
        <!-- Center line -->
        <line x1="200" y1="134" x2="200" y2="208" stroke="#ecfdf5" stroke-width="1.8" opacity="0.9" />

        <!-- Badminton Net & Posts -->
        <line x1="50" y1="170" x2="50" y2="140" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" />
        <line x1="350" y1="170" x2="350" y2="140" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" />
        <rect x="50" y="142" width="300" height="18" fill="#0f172a" opacity="0.28" />
        <line x1="50" y1="142" x2="350" y2="142" stroke="#ffffff" stroke-width="2.5" />
        <line x1="50" y1="151" x2="350" y2="151" stroke="#a7f3d0" stroke-width="0.8" stroke-dasharray="4 4" />
        <line x1="50" y1="160" x2="350" y2="160" stroke="#d1fae5" stroke-width="1" />

        <!-- Dynamic Shuttlecock Trajectory Arc -->
        <path d="M 110,165 Q 195,55 278,92" fill="none" stroke="url(#bm-glow)" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 0" />
        <!-- Shuttlecock Icon -->
        <g transform="translate(278, 92) rotate(28)">
          <polygon points="0,0 -22,-12 -22,12" fill="#ffffff" opacity="0.95" />
          <line x1="0" y1="0" x2="-22" y2="-7" stroke="#10b981" stroke-width="1.2" />
          <line x1="0" y1="0" x2="-22" y2="0" stroke="#10b981" stroke-width="1.2" />
          <line x1="0" y1="0" x2="-22" y2="7" stroke="#10b981" stroke-width="1.2" />
          <circle cx="3" cy="0" r="5.5" fill="#fef08a" stroke="#059669" stroke-width="1.5" />
        </g>

        <!-- Zone Tag Pill -->
        <rect x="16" y="16" width="128" height="24" rx="12" fill="#022c22" opacity="0.65" />
        <text x="80" y="32" fill="#ecfdf5" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">SAPPHIRE 2 • 4 SÂN</text>
      </svg>
    `),
  },

  TENNIS: {
    gradient: 'from-blue-600 to-indigo-700',
    badge: 'Sân tiêu chuẩn Quốc tế',
    accentColor: '#2563eb',
    tagline: 'Mặt sân Hardcourt chuyên nghiệp kèm hệ thống đèn chiếu sáng thi đấu đêm',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="tn-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e1b4b" />
            <stop offset="50%" stop-color="#1d4ed8" />
            <stop offset="100%" stop-color="#0284c7" />
          </linearGradient>
          <linearGradient id="tn-court" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2563eb" />
            <stop offset="100%" stop-color="#1e40af" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#tn-sky)" />
        <!-- Stadium Floodlights -->
        <circle cx="75" cy="36" r="42" fill="#93c5fd" opacity="0.22" />
        <circle cx="325" cy="36" r="42" fill="#93c5fd" opacity="0.22" />
        <line x1="75" y1="36" x2="75" y2="125" stroke="#93c5fd" stroke-width="2" opacity="0.5" />
        <line x1="325" y1="36" x2="325" y2="125" stroke="#93c5fd" stroke-width="2" opacity="0.5" />
        <rect x="63" y="28" width="24" height="10" rx="3" fill="#f8fafc" />
        <rect x="313" y="28" width="24" height="10" rx="3" fill="#f8fafc" />

        <!-- Outer Green Surround -->
        <polygon points="0,122 400,122 400,220 0,220" fill="#15803d" />
        <!-- US Open Blue Inner Court -->
        <polygon points="65,132 335,132 380,210 20,210" fill="url(#tn-court)" stroke="#ffffff" stroke-width="2.5" />
        <!-- Singles Sidelines -->
        <line x1="90" y1="132" x2="52" y2="210" stroke="#ffffff" stroke-width="1.8" />
        <line x1="310" y1="132" x2="348" y2="210" stroke="#ffffff" stroke-width="1.8" />
        <!-- Service Boxes -->
        <line x1="73" y1="168" x2="327" y2="168" stroke="#ffffff" stroke-width="1.8" />
        <line x1="200" y1="132" x2="200" y2="168" stroke="#ffffff" stroke-width="1.8" />
        <!-- Net -->
        <rect x="46" y="140" width="308" height="14" fill="#0f172a" opacity="0.35" />
        <line x1="46" y1="140" x2="354" y2="140" stroke="#f8fafc" stroke-width="3" />
        <line x1="200" y1="140" x2="200" y2="154" stroke="#f8fafc" stroke-width="2" />

        <!-- Tennis Ball with Spin Trail -->
        <path d="M 115,178 Q 185,70 280,100" fill="none" stroke="#fde047" stroke-width="3.5" stroke-dasharray="6 4" opacity="0.9" />
        <g transform="translate(285, 102)">
          <circle cx="0" cy="0" r="16" fill="#eab308" />
          <circle cx="-2" cy="-2" r="14" fill="#facc15" />
          <path d="M -10,-10 Q 0,0 -10,10" fill="none" stroke="#ffffff" stroke-width="2.2" />
          <path d="M 10,-10 Q 0,0 10,10" fill="none" stroke="#ffffff" stroke-width="2.2" />
        </g>

        <rect x="16" y="16" width="136" height="24" rx="12" fill="#172554" opacity="0.7" />
        <text x="84" y="32" fill="#e0f2fe" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">TENNIS TRUNG TÂM</text>
      </svg>
    `),
  },

  BASKETBALL: {
    gradient: 'from-orange-500 to-red-600',
    badge: 'Sân năng động Sapphire',
    accentColor: '#ea580c',
    tagline: 'Sân bóng rổ ngoài trời mặt sơn Acrylic giảm chấn — Không gian thể thao sôi động',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="bb-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#7c2d12" />
            <stop offset="50%" stop-color="#ea580c" />
            <stop offset="100%" stop-color="#f59e0b" />
          </linearGradient>
          <linearGradient id="bb-court" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#c2410c" />
            <stop offset="100%" stop-color="#9a3412" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#bb-sky)" />
        <circle cx="310" cy="65" r="58" fill="#fef08a" opacity="0.22" />

        <!-- Court Surface -->
        <polygon points="0,132 400,132 400,220 0,220" fill="#431407" />
        <polygon points="45,136 355,136 390,220 10,220" fill="url(#bb-court)" stroke="#ffedd5" stroke-width="2.5" />
        <!-- Painted Key & 3-Point Arc -->
        <polygon points="155,136 245,136 270,195 130,195" fill="#1d4ed8" stroke="#ffffff" stroke-width="2" />
        <path d="M 85,136 Q 200,225 315,136" fill="none" stroke="#ffffff" stroke-width="2.5" />
        <ellipse cx="200" cy="195" rx="45" ry="12" fill="none" stroke="#ffffff" stroke-width="2" />

        <!-- Backboard, Pole & Hoop -->
        <rect x="196" y="75" width="8" height="62" fill="#334155" />
        <rect x="160" y="42" width="80" height="48" rx="4" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="3" />
        <rect x="184" y="58" width="32" height="22" fill="none" stroke="#ffffff" stroke-width="2" />
        <!-- Rim & Net -->
        <ellipse cx="200" cy="84" rx="18" ry="5" fill="none" stroke="#f97316" stroke-width="3.5" />
        <polygon points="184,86 216,86 209,112 191,112" fill="none" stroke="#f8fafc" stroke-width="1.5" stroke-dasharray="3 2" />

        <!-- Basketball -->
        <g transform="translate(128, 86)">
          <circle cx="0" cy="0" r="19" fill="#ea580c" stroke="#431407" stroke-width="1.5" />
          <path d="M -19,0 L 19,0" stroke="#431407" stroke-width="2" />
          <path d="M 0,-19 L 0,19" stroke="#431407" stroke-width="2" />
          <path d="M -13,-13 Q 0,0 -13,13" fill="none" stroke="#431407" stroke-width="2" />
          <path d="M 13,-13 Q 0,0 13,13" fill="none" stroke="#431407" stroke-width="2" />
        </g>

        <rect x="16" y="16" width="132" height="24" rx="12" fill="#431407" opacity="0.7" />
        <text x="82" y="32" fill="#ffedd5" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">BÓNG RỔ SAPPHIRE</text>
      </svg>
    `),
  },

  VOLLEYBALL: {
    gradient: 'from-violet-600 to-purple-700',
    badge: 'Gắn kết cộng đồng',
    accentColor: '#7c3aed',
    tagline: 'Không gian giao lưu thể thao cộng đồng thoáng đãng giữa công viên nội khu',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="vb-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3b0764" />
            <stop offset="55%" stop-color="#6d28d9" />
            <stop offset="100%" stop-color="#ec4899" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#vb-sky)" />
        <circle cx="320" cy="52" r="46" fill="#fbcfe8" opacity="0.22" />

        <!-- Court Ground -->
        <polygon points="0,132 400,132 400,220 0,220" fill="#2e1065" />
        <polygon points="65,138 335,138 378,212 22,212" fill="#f59e0b" stroke="#ffffff" stroke-width="2.5" />
        <!-- Attack lines -->
        <line x1="50" y1="164" x2="350" y2="164" stroke="#ffffff" stroke-width="2" />
        <line x1="38" y1="186" x2="362" y2="186" stroke="#ffffff" stroke-width="2" />

        <!-- High Volleyball Net & Antennas -->
        <line x1="58" y1="168" x2="58" y2="92" stroke="#e2e8f0" stroke-width="3.5" stroke-linecap="round" />
        <line x1="342" y1="168" x2="342" y2="92" stroke="#e2e8f0" stroke-width="3.5" stroke-linecap="round" />
        <line x1="68" y1="130" x2="68" y2="78" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="5 4" />
        <line x1="332" y1="130" x2="332" y2="78" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="5 4" />
        <rect x="58" y="96" width="284" height="32" fill="#1e1b4b" opacity="0.4" />
        <line x1="58" y1="96" x2="342" y2="96" stroke="#ffffff" stroke-width="3" />
        <line x1="58" y1="128" x2="342" y2="128" stroke="#ffffff" stroke-width="2" />

        <!-- Volleyball in Flight -->
        <g transform="translate(215, 62)">
          <circle cx="0" cy="0" r="18" fill="#fef08a" stroke="#ffffff" stroke-width="1.5" />
          <path d="M -16,-6 Q 0,-18 16,-6" fill="none" stroke="#2563eb" stroke-width="3" />
          <path d="M -14,10 Q 0,0 14,10" fill="none" stroke="#db2777" stroke-width="3" />
          <path d="M -4,-17 Q 6,0 -4,17" fill="none" stroke="#1e293b" stroke-width="1.5" opacity="0.6" />
        </g>

        <rect x="16" y="16" width="144" height="24" rx="12" fill="#2e1065" opacity="0.7" />
        <text x="88" y="32" fill="#f3e8ff" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">SÂN BÓNG CHUYỀN HƠI</text>
      </svg>
    `),
  },

  PICKLEBALL: {
    gradient: 'from-cyan-600 to-blue-700',
    badge: 'Xu hướng mới ven hồ',
    accentColor: '#0891b2',
    tagline: 'Tổ hợp 4 sân Pickleball ven hồ thoáng mát — Mặt sân thế hệ mới chuẩn USAPA',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="pb-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#083344" />
            <stop offset="50%" stop-color="#0891b2" />
            <stop offset="100%" stop-color="#0284c7" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#pb-sky)" />
        <!-- Shimmering Lake Waves in Background -->
        <path d="M 0,108 Q 100,98 200,108 T 400,108 L 400,132 L 0,132 Z" fill="#22d3ee" opacity="0.28" />

        <!-- Court Base -->
        <polygon points="0,128 400,128 400,220 0,220" fill="#0f172a" opacity="0.8" />
        <polygon points="65,134 335,134 378,212 22,212" fill="#0284c7" stroke="#ffffff" stroke-width="2.5" />
        <!-- Non-Volley Kitchen Zone (Contrast Teal/Lime) -->
        <polygon points="52,158 348,158 360,182 40,182" fill="#10b981" stroke="#ffffff" stroke-width="2" />
        <line x1="200" y1="134" x2="200" y2="158" stroke="#ffffff" stroke-width="2" />
        <line x1="200" y1="182" x2="200" y2="212" stroke="#ffffff" stroke-width="2" />

        <!-- Pickleball Low Net -->
        <rect x="44" y="152" width="312" height="16" fill="#0f172a" opacity="0.45" />
        <line x1="44" y1="152" x2="356" y2="152" stroke="#ffffff" stroke-width="3" />

        <!-- Paddle & Perforated Wiffle Ball -->
        <g transform="translate(275, 76) rotate(-22)">
          <rect x="-22" y="-28" width="44" height="52" rx="14" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5" />
          <rect x="-5" y="24" width="10" height="20" rx="3" fill="#f8fafc" />
        </g>
        <g transform="translate(222, 82)">
          <circle cx="0" cy="0" r="14" fill="#bef264" stroke="#65a30d" stroke-width="1.5" />
          <circle cx="-5" cy="-4" r="2.2" fill="#3f6212" />
          <circle cx="5" cy="-3" r="2.2" fill="#3f6212" />
          <circle cx="0" cy="5" r="2.2" fill="#3f6212" />
          <circle cx="-6" cy="5" r="1.8" fill="#3f6212" />
          <circle cx="6" cy="5" r="1.8" fill="#3f6212" />
        </g>

        <rect x="16" y="16" width="144" height="24" rx="12" fill="#083344" opacity="0.7" />
        <text x="88" y="32" fill="#cffafe" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">PICKLEBALL VEN HỒ</text>
      </svg>
    `),
  },

  BBQ: {
    gradient: 'from-amber-500 to-orange-600',
    badge: 'Tiện ích BBQ Biển Hồ',
    accentColor: '#d97706',
    tagline: 'Chòi nướng dã ngoại bên bờ cát trắng Biển Hồ — Không gian tiệc ngoài trời đẳng cấp',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="bbq-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#78350f" />
            <stop offset="55%" stop-color="#d97706" />
            <stop offset="100%" stop-color="#fde68a" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#bbq-sky)" />
        <!-- Sunset Sun over Lagoon -->
        <circle cx="310" cy="95" r="38" fill="#fef08a" opacity="0.55" />
        <!-- Turquoise Lagoon & White Sand Beach -->
        <path d="M 0,132 Q 140,124 280,134 T 400,130 L 400,165 L 0,165 Z" fill="#0284c7" opacity="0.85" />
        <path d="M 0,158 Q 160,146 400,158 L 400,220 L 0,220 Z" fill="#fef3c7" />

        <!-- Wooden Beach Pergola / Cabana -->
        <g stroke="#78350f" stroke-width="5" stroke-linecap="round">
          <line x1="72" y1="68" x2="72" y2="185" />
          <line x1="252" y1="68" x2="252" y2="185" />
          <line x1="54" y1="68" x2="270" y2="68" />
        </g>
        <polygon points="48,68 162,36 276,68" fill="#92400e" />
        <!-- Warm Festoon String Lights -->
        <path d="M 72,72 Q 117,88 162,72 Q 207,88 252,72" fill="none" stroke="#78350f" stroke-width="1.5" />
        <circle cx="95" cy="79" r="4" fill="#fef08a" />
        <circle cx="138" cy="79" r="4" fill="#fef08a" />
        <circle cx="185" cy="79" r="4" fill="#fef08a" />
        <circle cx="228" cy="79" r="4" fill="#fef08a" />

        <!-- Premium BBQ Grill & Glowing Flame -->
        <rect x="132" y="138" width="60" height="32" rx="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="2" />
        <line x1="142" y1="170" x2="134" y2="196" stroke="#334155" stroke-width="4" />
        <line x1="182" y1="170" x2="190" y2="196" stroke="#334155" stroke-width="4" />
        <path d="M 148,136 Q 155,112 162,126 Q 170,106 177,136 Z" fill="#f97316" />
        <path d="M 154,136 Q 162,118 170,136 Z" fill="#fef08a" />

        <rect x="16" y="16" width="154" height="24" rx="12" fill="#451a03" opacity="0.72" />
        <text x="93" y="32" fill="#fef3c7" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">BBQ BIỂN HỒ &amp; NGỌC TRAI</text>
      </svg>
    `),
  },

  POOL_OUTDOOR: {
    gradient: 'from-sky-500 to-blue-700',
    badge: 'Phong cách Resort 5*',
    accentColor: '#0284c7',
    tagline: 'Ốc đảo nghỉ dưỡng nhiệt đới với làn nước xanh trong và ghế tắm nắng chuẩn Resort',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="po-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0369a1" />
            <stop offset="50%" stop-color="#0ea5e9" />
            <stop offset="100%" stop-color="#38bdf8" />
          </linearGradient>
          <linearGradient id="po-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#06b6d4" />
            <stop offset="100%" stop-color="#0284c7" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#po-sky)" />
        <circle cx="335" cy="42" r="34" fill="#fef9c3" opacity="0.45" />

        <!-- Sun Deck & Curved Resort Lagoon Pool -->
        <path d="M 0,115 Q 200,98 400,118 L 400,220 L 0,220 Z" fill="#f8fafc" />
        <path d="M 18,136 Q 190,114 382,138 Q 395,185 360,212 L 35,212 Q 5,180 18,136 Z" fill="url(#po-water)" stroke="#bae6fd" stroke-width="4" />

        <!-- Swimming Lanes & Water Shimmer -->
        <path d="M 55,158 Q 200,145 345,160" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-dasharray="8 6" opacity="0.8" />
        <path d="M 48,184 Q 200,171 352,186" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-dasharray="8 6" opacity="0.8" />

        <!-- Resort Parasols & Loungers -->
        <g transform="translate(105, 108)">
          <line x1="0" y1="0" x2="0" y2="22" stroke="#475569" stroke-width="2.5" />
          <path d="M -26,4 Q 0,-18 26,4 Z" fill="#0284c7" stroke="#ffffff" stroke-width="1.5" />
        </g>
        <g transform="translate(275, 110)">
          <line x1="0" y1="0" x2="0" y2="22" stroke="#475569" stroke-width="2.5" />
          <path d="M -26,4 Q 0,-18 26,4 Z" fill="#0d9488" stroke="#ffffff" stroke-width="1.5" />
        </g>

        <rect x="16" y="16" width="142" height="24" rx="12" fill="#0c4a6e" opacity="0.7" />
        <text x="87" y="32" fill="#e0f2fe" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">BỂ BƠI RESORT NGOÀI TRỜI</text>
      </svg>
    `),
  },

  POOL_INDOOR_RUBY: {
    gradient: 'from-indigo-600 to-slate-800',
    badge: 'Đặc quyền phân khu Ruby',
    accentColor: '#4f46e5',
    tagline: 'Bể bơi nước ấm bốn mùa dưới vòm kính Panorama sang trọng tại phân khu Ruby',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="pi-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e1b4b" />
            <stop offset="55%" stop-color="#312e81" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
          <linearGradient id="pi-pool" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" />
            <stop offset="100%" stop-color="#4f46e5" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#pi-bg)" />

        <!-- Architectural Glass Dome Roof Arches -->
        <path d="M 20,136 Q 200,-15 380,136" fill="none" stroke="#818cf8" stroke-width="3" opacity="0.75" />
        <path d="M 55,136 Q 200,15 345,136" fill="none" stroke="#a5b4fc" stroke-width="2" opacity="0.55" />
        <line x1="200" y1="30" x2="200" y2="136" stroke="#818cf8" stroke-width="1.5" opacity="0.45" />
        <line x1="125" y1="50" x2="100" y2="136" stroke="#818cf8" stroke-width="1.5" opacity="0.45" />
        <line x1="275" y1="50" x2="300" y2="136" stroke="#818cf8" stroke-width="1.5" opacity="0.45" />

        <!-- Heated Pool Deck & Illuminated Water -->
        <polygon points="0,136 400,136 400,220 0,220" fill="#1e293b" />
        <polygon points="55,144 345,144 382,214 18,214" fill="url(#pi-pool)" stroke="#c7d2fe" stroke-width="2.5" />
        <!-- Lane Lines -->
        <line x1="130" y1="144" x2="105" y2="214" stroke="#e0e7ff" stroke-width="2" stroke-dasharray="6 4" />
        <line x1="200" y1="144" x2="200" y2="214" stroke="#fde047" stroke-width="2" stroke-dasharray="6 4" />
        <line x1="270" y1="144" x2="295" y2="214" stroke="#e0e7ff" stroke-width="2" stroke-dasharray="6 4" />

        <rect x="16" y="16" width="152" height="24" rx="12" fill="#1e1b4b" opacity="0.8" />
        <text x="92" y="32" fill="#e0e7ff" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">BỂ BƠI BỐN MÙA RUBY</text>
      </svg>
    `),
  },

  GYM_OUTDOOR: {
    gradient: 'from-rose-600 to-pink-700',
    badge: '700+ Máy tập ngoài trời',
    accentColor: '#e11d48',
    tagline: 'Đại công viên Gym ngoài trời ven sông — Rèn luyện sức khỏe miễn phí 24/7',
    image: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">
        <defs>
          <linearGradient id="gm-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#881337" />
            <stop offset="55%" stop-color="#e11d48" />
            <stop offset="100%" stop-color="#fb7185" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#gm-sky)" />
        <circle cx="320" cy="48" r="44" fill="#ffe4e6" opacity="0.22" />

        <!-- Green Park Lawn & Red Running Track -->
        <path d="M 0,130 Q 200,118 400,132 L 400,220 L 0,220 Z" fill="#065f46" />
        <polygon points="0,156 400,144 400,206 0,218" fill="#be123c" stroke="#fda4af" stroke-width="2" />

        <!-- Outdoor Fitness Rig & Pull-up / Elliptical Equipment -->
        <g stroke="#f8fafc" stroke-width="5" stroke-linecap="round">
          <line x1="115" y1="78" x2="115" y2="175" />
          <line x1="205" y1="78" x2="205" y2="175" />
          <line x1="115" y1="88" x2="205" y2="88" stroke="#fbbf24" stroke-width="4" />
        </g>
        <!-- Dumbbell / Barbell Graphic -->
        <g transform="translate(285, 132)">
          <line x1="-38" y1="0" x2="38" y2="0" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round" />
          <rect x="-32" y="-18" width="10" height="36" rx="3" fill="#1e293b" stroke="#fb7185" stroke-width="1.5" />
          <rect x="-20" y="-13" width="8" height="26" rx="2" fill="#334155" />
          <rect x="22" y="-18" width="10" height="36" rx="3" fill="#1e293b" stroke="#fb7185" stroke-width="1.5" />
          <rect x="12" y="-13" width="8" height="26" rx="2" fill="#334155" />
        </g>

        <rect x="16" y="16" width="146" height="24" rx="12" fill="#4c0519" opacity="0.72" />
        <text x="89" y="32" fill="#ffe4e6" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">CÔNG VIÊN GYM 700 MÁY</text>
      </svg>
    `),
  },
};

const DEFAULT_VISUAL: AmenityVisual = {
  gradient: 'from-sky-600 to-indigo-700',
  badge: 'Tiện ích Cư dân',
  accentColor: '#0284c7',
  tagline: 'Hệ sinh thái tiện ích chuẩn Resort tại Thành phố Biển hồ Vinhomes Ocean Park 1',
  image: AMENITY_VISUALS.POOL_OUTDOOR.image,
};

export function getAmenityVisual(
  codeOrName?: string | null,
  category?: string | null
): AmenityVisual {
  const raw = (codeOrName || '').trim();
  if (raw) {
    const upper = raw.toUpperCase();
    if (AMENITY_VISUALS[upper]) {
      return AMENITY_VISUALS[upper];
    }

    const lower = raw.toLowerCase();
    if (lower.includes('cầu lông') || lower.includes('cau long') || lower.includes('badminton')) {
      return AMENITY_VISUALS.BADMINTON;
    }
    if (lower.includes('tennis')) {
      return AMENITY_VISUALS.TENNIS;
    }
    if (lower.includes('bóng rổ') || lower.includes('bong ro') || lower.includes('basketball')) {
      return AMENITY_VISUALS.BASKETBALL;
    }
    if (lower.includes('bóng chuyền') || lower.includes('bong chuyen') || lower.includes('volleyball')) {
      return AMENITY_VISUALS.VOLLEYBALL;
    }
    if (lower.includes('pickleball')) {
      return AMENITY_VISUALS.PICKLEBALL;
    }
    if (lower.includes('bbq') || lower.includes('nướng') || lower.includes('nuong')) {
      return AMENITY_VISUALS.BBQ;
    }
    if (lower.includes('bốn mùa') || lower.includes('bon mua') || lower.includes('ruby') || lower.includes('mái kính') || lower.includes('indoor')) {
      return AMENITY_VISUALS.POOL_INDOOR_RUBY;
    }
    if (lower.includes('bể bơi') || lower.includes('be boi') || lower.includes('pool') || lower.includes('resort')) {
      return AMENITY_VISUALS.POOL_OUTDOOR;
    }
    if (lower.includes('gym') || lower.includes('máy tập') || lower.includes('may tap')) {
      return AMENITY_VISUALS.GYM_OUTDOOR;
    }
  }

  const cat = (category || '').trim().toLowerCase();
  if (cat === 'bbq') return AMENITY_VISUALS.BBQ;
  if (cat === 'pool') return AMENITY_VISUALS.POOL_OUTDOOR;
  if (cat === 'gym') return AMENITY_VISUALS.GYM_OUTDOOR;
  if (cat === 'sports') return AMENITY_VISUALS.BADMINTON;

  return DEFAULT_VISUAL;
}
