type OnboardingIllustrationProps = {
  variant: 'utang' | 'payments' | 'products'
}

function UtangIllustration() {
  return (
    <>
      <rect x="75" y="30" width="194" height="224" rx="24" fill="#174c38" />
      <rect x="88" y="48" width="168" height="188" rx="11" fill="#fffdf8" />
      <rect x="136" y="38" width="72" height="6" rx="3" fill="#0d3427" />
      <rect x="102" y="65" width="82" height="8" rx="4" fill="#d5ddd1" />
      {[91, 133, 175].map((y, index) => (
        <g key={y}>
          <circle cx="111" cy={y + 11} r="11" fill={index === 0 ? '#75a07b' : '#dbe1d8'} />
          <path d={`M105 ${y + 14}c2-5 10-5 12 0`} fill="none" stroke="#315d4a" strokeWidth="2" />
          <circle cx="111" cy={y + 8} r="3" fill="#315d4a" />
          <rect x="132" y={y + 3} width="72" height="7" rx="3.5" fill="#d8dcd6" />
          <rect x="132" y={y + 16} width="50" height="6" rx="3" fill="#ecece7" />
        </g>
      ))}
      <g>
        <rect x="171" y="102" width="158" height="78" rx="15" fill="#fff" stroke="#d9ddd5" strokeWidth="2" />
        <circle cx="195" cy="131" r="14" fill="#e4eadc" />
        <circle cx="195" cy="126" r="5" fill="#2e7754" />
        <path d="M185 141c2-10 18-10 20 0" fill="#2e7754" />
        <text x="218" y="126" fill="#173c30" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="700">
          Juan Dela Cruz
        </text>
        <text x="218" y="147" fill="#b24136" fontFamily="system-ui, sans-serif" fontSize="16" fontWeight="750">
          ₱160.00
        </text>
      </g>
      <path d="m285 70 10-15m3 23 15-8m-26 22 16 3" fill="none" stroke="#438363" strokeLinecap="round" strokeWidth="5" />
    </>
  )
}

function PaymentIllustration() {
  return (
    <>
      <rect x="42" y="54" width="190" height="203" rx="24" fill="#174c38" />
      <rect x="55" y="72" width="164" height="168" rx="11" fill="#fffdf8" />
      <rect x="103" y="62" width="68" height="6" rx="3" fill="#0d3427" />
      {[94, 129, 164].map((y) => (
        <g key={y}>
          <circle cx="76" cy={y + 8} r="8" fill="#dce4d8" />
          <rect x="94" y={y + 2} width="72" height="7" rx="3.5" fill="#d7dbd4" />
          <rect x="94" y={y + 14} width="48" height="5" rx="2.5" fill="#ecece7" />
        </g>
      ))}
      <g>
        <rect x="117" y="69" width="184" height="177" rx="18" fill="#fff" stroke="#d7dbd4" strokeWidth="2" />
        <text x="141" y="99" fill="#173c30" fontFamily="system-ui, sans-serif" fontSize="14" fontWeight="700">
          Payment
        </text>
        <circle cx="209" cy="140" r="28" fill="#2d8058" />
        <path d="m195 140 10 10 20-24" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="6" />
        <text x="165" y="194" fill="#17342b" fontFamily="system-ui, sans-serif" fontSize="21" fontWeight="750">
          ₱160.00
        </text>
        <text x="164" y="218" fill="#596a63" fontFamily="system-ui, sans-serif" fontSize="11">
          Payment recorded
        </text>
      </g>
      <path d="m311 101 10-15m0 25 15-7m-23 21 15 4" fill="none" stroke="#438363" strokeLinecap="round" strokeWidth="5" />
    </>
  )
}

function ProductsIllustration() {
  return (
    <>
      <path d="M54 209 70 99h87l15 110H54Z" fill="#e68638" stroke="#b9652e" strokeLinejoin="round" strokeWidth="3" />
      <path d="M70 99c15 12 72 12 87 0" fill="none" stroke="#f2aa54" strokeWidth="6" />
      <path d="M89 145c17-16 42-12 50 7-11 16-36 18-50-7Z" fill="#f2b844" />
      <circle cx="98" cy="167" r="10" fill="#f6c94d" />
      <path d="M199 58h35v22h-35z" fill="#9f382e" />
      <path d="M194 76h45l13 132h-71l13-132Z" fill="#642e25" stroke="#44251f" strokeLinejoin="round" strokeWidth="3" />
      <path d="M187 111h58l5 55h-68l5-55Z" fill="#bb4938" />
      <path d="M279 121c15-12 62-12 77 0v85c-15 13-62 13-77 0v-85Z" fill="#c8cbc3" stroke="#7e877f" strokeWidth="3" />
      <ellipse cx="317.5" cy="121" rx="38.5" ry="10" fill="#e5e7e1" stroke="#7e877f" strokeWidth="3" />
      <rect x="292" y="150" width="51" height="35" rx="5" fill="#fffdf8" />
      {[298, 304, 311, 315, 322, 330, 336].map((x, index) => (
        <rect key={x} x={x} y="157" width={index % 2 === 0 ? 3 : 2} height="21" fill="#173c30" />
      ))}
      <g>
        <rect x="244" y="43" width="92" height="64" rx="14" fill="#fff" stroke="#d7dbd4" strokeWidth="2" />
        {[257, 265, 274, 279, 289, 298, 304, 313, 322].map((x, index) => (
          <rect key={x} x={x} y="58" width={index % 3 === 0 ? 4 : 2.5} height="31" fill="#173c30" />
        ))}
        <circle cx="290" cy="96" r="3" fill="#7b8a81" />
      </g>
      <path d="m358 121 8-13m-3 27 14-5m-17 18 13 6" fill="none" stroke="#438363" strokeLinecap="round" strokeWidth="5" />
    </>
  )
}

const illustrationTitles = {
  utang: 'Customer records and balance tracking',
  payments: 'A successful customer payment record',
  products: 'Store products with scannable barcodes',
}

function OnboardingIllustration({ variant }: OnboardingIllustrationProps) {
  return (
    <svg
      viewBox="0 0 390 290"
      role="img"
      aria-labelledby={`onboarding-${variant}-illustration-title`}
    >
      <title id={`onboarding-${variant}-illustration-title`}>
        {illustrationTitles[variant]}
      </title>
      <path
        d="M34 203C7 154 25 80 84 42c52-34 105-4 150-14 55-13 112 2 137 52 27 53-6 110-50 144-42 33-101 12-150 22-55 12-109 7-137-43Z"
        fill="#e5ecd9"
      />
      {variant === 'utang' && <UtangIllustration />}
      {variant === 'payments' && <PaymentIllustration />}
      {variant === 'products' && <ProductsIllustration />}
    </svg>
  )
}

export default OnboardingIllustration
