import type { SVGProps } from 'react'

type LogoProps = SVGProps<SVGSVGElement> & {
  title?: string
}

function Logo({ title = 'Tindahan Tabi storefront', ...props }: LogoProps) {
  const titleId = title ? 'tindahan-tabi-logo-title' : undefined

  return (
    <svg
      viewBox="0 0 240 220"
      role={title ? 'img' : undefined}
      aria-labelledby={titleId}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title && <title id={titleId}>{title}</title>}

      <circle cx="120" cy="104" r="91" fill="#e8e4c9" />

      <g fill="none" stroke="#123f31" strokeLinecap="round" strokeLinejoin="round">
        <path d="M65 94v86h113V94" fill="#fffaf0" strokeWidth="6" />
        <path d="M78 58h89l19 37H59l19-37Z" fill="#194f3c" strokeWidth="6" />

        <path d="m79 61-9 34" stroke="#6f9878" strokeWidth="15" />
        <path d="m101 61-4 34" stroke="#d5d3a8" strokeWidth="15" />
        <path d="m124 61 2 34" stroke="#6f9878" strokeWidth="15" />
        <path d="m146 61 7 34" stroke="#d5d3a8" strokeWidth="15" />
        <path d="m167 61 13 34" stroke="#6f9878" strokeWidth="15" />

        <path d="M70 95c0 7 6 12 13 12s13-5 13-12c0 7 6 12 14 12 7 0 13-5 13-12 0 7 6 12 14 12s14-5 14-12c0 7 6 12 14 12 7 0 13-5 13-12" strokeWidth="6" />

        <path d="M84 122h47v38H84z" fill="#e8dfb9" strokeWidth="5" />
        <path d="M84 142h47" strokeWidth="4" />
        <path d="M89 160v-9h8v9m3-18v-11h8v11m4 18v-10h9v10m-1-18v-12h7v12" fill="#6f9878" strokeWidth="4" />

        <path d="M145 119h25v61h-25z" fill="#174a38" strokeWidth="5" />
        <circle cx="151" cy="150" r="2.5" fill="#e8dfb9" stroke="none" />
        <path d="M57 180h128" strokeWidth="6" />
      </g>

      <g>
        <path d="M182 157c-11-16-7-31 3-37 7 12 5 25-3 37Z" fill="#2d684d" />
        <path d="M184 159c8-17 20-21 29-17-3 12-13 19-29 17Z" fill="#79a17d" />
        <path d="M181 159c-12-10-23-9-29-3 6 10 16 13 29 3Z" fill="#90ab86" />
        <path d="M180 152c-4-17 2-28 11-31 5 12 1 23-11 31Z" fill="#174a38" />
        <path d="M164 160h35l-5 24h-25l-5-24Z" fill="#b89d50" />
        <path d="M163 159h37" stroke="#123f31" strokeLinecap="round" strokeWidth="5" />
      </g>

      <g fill="#91aa86">
        <path d="M53 142c-14-4-23-14-22-25 13-1 23 8 22 25Z" />
        <path d="M51 153c-15 3-26-2-31-12 10-7 23-3 31 12Z" />
        <path d="M55 132c0-15 7-25 18-28 4 12-2 23-18 28Z" />
      </g>
    </svg>
  )
}

export default Logo
