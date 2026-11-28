export default function Illustration({ compact = false }) {
  return (
    <svg
      className={`learning-illustration ${compact ? "compact-illustration" : ""}`}
      viewBox="0 0 560 460"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="285" cy="245" rx="202" ry="184" fill="#e4edce" />
      <ellipse
        cx="285"
        cy="245"
        rx="172"
        ry="156"
        stroke="#b5c69c"
        strokeDasharray="5 8"
      />
      <path d="M91 341c69 45 250 56 381-11" stroke="#174e46" strokeWidth="2" />
      <path
        d="M132 282c0-25 57-45 139-17v120c-71-32-124-11-139-34V282Z"
        fill="#fffdf4"
        stroke="#174e46"
        strokeWidth="2"
      />
      <path
        d="M271 265c79-28 132-8 139 17v69c-21 23-72 2-139 34V265Z"
        fill="#f2eacb"
        stroke="#174e46"
        strokeWidth="2"
      />
      <path
        d="M146 352c43-2 84 3 125 25 41-20 81-26 126-26"
        stroke="#174e46"
        strokeWidth="2"
      />
      <path
        d="m158 291 83 12m-83 9 83 12m-83 9 50 7m88-34 83-14m-83 35 83-14m-83 35 50-10"
        stroke="#b8c3a8"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect
        x="78"
        y="112"
        width="126"
        height="88"
        rx="19"
        fill="#174e46"
        transform="rotate(-9 78 112)"
      />
      <path d="m107 190 9 26 18-28" fill="#174e46" />
      <text
        x="99"
        y="161"
        transform="rotate(-9 99 161)"
        fill="#fffdf4"
        fontFamily="Georgia, serif"
        fontSize="31"
      >
        Hola!
      </text>
      <rect
        x="326"
        y="102"
        width="147"
        height="87"
        rx="20"
        fill="#f1b98d"
        transform="rotate(8 326 102)"
      />
      <path d="m404 187 20 27 1-29" fill="#f1b98d" />
      <text
        x="346"
        y="155"
        transform="rotate(8 346 155)"
        fill="#174e46"
        fontFamily="Georgia, serif"
        fontSize="29"
      >
        नमस्ते
      </text>
      <circle
        cx="285"
        cy="196"
        r="47"
        fill="#d4dfad"
        stroke="#174e46"
        strokeWidth="2"
      />
      <path
        d="M261 192c0-8 8-8 8 0m25 0c0-8 8-8 8 0m-29 18c8 9 19 9 27-1"
        stroke="#174e46"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="m277 147-7-17m30 20 9-15"
        stroke="#174e46"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="m265 236-13 22m46-22 15 24"
        stroke="#174e46"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="m236 255-19-16m107 16 18-17"
        stroke="#174e46"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="m242 78 5 12 13 4-13 5-5 13-5-13-13-5 13-4Z" fill="#ce744d" />
      <path d="m439 241 6 15 16 5-16 6-6 15-5-15-16-6 16-5Z" fill="#174e46" />
      <circle cx="135" cy="243" r="6" fill="#ce744d" />
      <circle cx="389" cy="73" r="5" fill="#174e46" />
      <path
        d="M91 372c-31-13-39-32-34-55 28 8 41 25 34 55Zm0 0c-2-28 14-46 36-51 4 26-12 45-36 51Z"
        fill="#a9bd8d"
        stroke="#174e46"
        strokeWidth="2"
      />
      <path d="M91 371v29" stroke="#174e46" strokeWidth="2" />
    </svg>
  );
}
