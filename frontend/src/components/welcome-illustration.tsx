import type { SVGProps } from 'react'

function WelcomeIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 440 250"
      role="img"
      aria-labelledby="welcome-illustration-title"
      {...props}
    >
      <title id="welcome-illustration-title">
        A sari-sari store owner standing behind a neighborhood shop counter
      </title>

      <path
        d="M27 177C9 131 33 62 92 39c50-20 93 5 139-5 52-11 91-2 123 28 38 35 70 104 25 144-44 39-114 10-169 19-67 11-158 16-183-48Z"
        fill="#e4ead7"
      />

      <g stroke="#123f31" strokeLinecap="round" strokeLinejoin="round">
        <path d="M43 73h122v116H43z" fill="#f6e9c8" strokeWidth="5" />
        <path d="M34 76h140L159 45H51L34 76Z" fill="#1c563f" strokeWidth="5" />
        <path d="M56 47 48 76m35-29-4 29m31-29v29m28-29 5 29m-87 33h96m-96 35h96" fill="none" strokeWidth="4" />

        <g strokeWidth="3">
          <path d="M61 87h18v20H61z" fill="#c99746" />
          <path d="M91 91h19v16H91z" fill="#7ca178" />
          <path d="M122 84h20v23h-20z" fill="#d58a43" />
          <path d="M62 120h20v22H62z" fill="#6f9878" />
          <path d="M94 125h18v17H94z" fill="#d5b55f" />
          <path d="M123 117h19v25h-19z" fill="#bd7140" />
        </g>
      </g>

      <g>
        <path d="M226 120c-3-31 16-54 47-54s50 23 47 54l-10 43h-75l-9-43Z" fill="#403127" />
        <circle cx="273" cy="105" r="29" fill="#dc9b6a" />
        <path d="M246 98c2-23 15-35 31-34 16 1 28 13 28 34-15-4-25-12-31-24-7 13-15 21-28 24Z" fill="#3b2b23" />
        <circle cx="262" cy="105" r="2.5" fill="#213d33" />
        <circle cx="284" cy="105" r="2.5" fill="#213d33" />
        <path d="M266 117c5 4 10 4 15 0" fill="none" stroke="#8d4d3c" strokeLinecap="round" strokeWidth="2.5" />
        <path d="M234 173c2-30 15-47 39-47s38 17 40 47h-79Z" fill="#2f7252" />
        <path d="M255 130h36l8 43h-52l8-43Z" fill="#fff7e8" />
      </g>

      <g stroke="#123f31" strokeLinecap="round" strokeLinejoin="round">
        <path d="M143 167h238v57H143z" fill="#1b513d" strokeWidth="5" />
        <path d="M134 166h256v16H134z" fill="#d1ad60" strokeWidth="5" />
        <path d="M181 191h52v20h-52z" fill="#f7edd4" strokeWidth="3" />
        <path d="M190 201h34" fill="none" strokeWidth="3" />
      </g>

      <g>
        <path d="M344 157c-6-24 1-43 17-50 10 18 5 37-17 50Z" fill="#3d7855" />
        <path d="M350 158c14-21 33-25 45-17-7 17-22 23-45 17Z" fill="#86a57e" />
        <path d="M336 158c-18-14-35-12-43-3 10 15 25 18 43 3Z" fill="#6f9878" />
        <path d="M323 164h50l-7 24h-36l-7-24Z" fill="#b88e46" />
      </g>
    </svg>
  )
}

export default WelcomeIllustration
