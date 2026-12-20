const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/google-cast-W5HPtt7-.js","assets/google-cast-Cc81IBvt.js","assets/videojs.js","assets/shared-runtime.js","assets/hls-engine.js","assets/anime4k-renderer-BxzajiTG.js","assets/rolldown-runtime-WkwZ5CU-.js","assets/preload-helper.js","assets/anime4k-plan.js","assets/ass-renderer.js","assets/subtitle-quality.js","assets/subtitles-ass.js"])))=>i.map(i=>d[i]);
import{t as e}from"./embed-route.js";import{t}from"./hover-highlight.js";import{t as n}from"./preload-helper.js";import{n as r,r as i,t as a}from"./videojs.js";import{n as o,r as s,t as c}from"./protocol.js";import{t as l}from"./hls-engine.js";import{n as u,t as d}from"./anime4k-plan.js";import{t as f}from"./subtitle-quality.js";function p(e=typeof navigator>`u`?void 0:navigator){return e?/iPad|iPhone|iPod/i.test(e.userAgent)||/Macintosh/i.test(e.userAgent)&&e.maxTouchPoints>1:!1}function m(){return typeof globalThis<`u`&&`WebKitPlaybackTargetAvailabilityEvent`in globalThis}function h(){return typeof globalThis>`u`||m()?!1:!!globalThis.chrome}function g(e,t){let n=e.ownerDocument.defaultView,r=e.querySelector(`.vjs-feedback-island__content`),i,a,o,s=!1,c=()=>{i!==void 0&&n.clearTimeout(i),a!==void 0&&n.clearTimeout(a),o!==void 0&&n.cancelAnimationFrame(o)},l={show(l,{icon:u,duration:d=5e3}={}){if(s||t.aborted)return;c();let f=e.ownerDocument.createElement(`span`);if(f.className=`vjs-feedback-island__value`,f.textContent=l,r.replaceChildren(),u){let e=u.cloneNode(!0);e.setAttribute(`class`,`vjs-track-feedback__icon`),r.append(e)}r.append(f),e.toggleAttribute(`data-notification`,!u);let p=e.hidden;e.removeAttribute(`data-ending-style`),p&&e.setAttribute(`data-starting-style`,``),e.hidden=!1,p&&(e.offsetWidth,o=n.requestAnimationFrame(()=>e.removeAttribute(`data-starting-style`))),i=n.setTimeout(()=>{e.setAttribute(`data-ending-style`,``),a=n.setTimeout(()=>{e.hidden=!0},250)},d)},destroy(){s=!0,c(),e.hidden=!0}};return t.addEventListener(`abort`,l.destroy,{once:!0}),l}var _=`<svg
      class="media-icon media-menu__chevron"
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
    >
      <path
        stroke="currentColor"
        stroke-linecap="round"
        stroke-width="1.5"
        d="M11.667 9.014 6.364 3.711m0 10.606 5.303-5.303"
      />
    </svg>
`;function v(e,t){return e.replace(/\{\{(\w+)\}\}/g,(e,n)=>{if(!Object.hasOwn(t,n))throw Error(`Missing UI fragment: ${n}`);return t[n]})}var y=`<media-play-button
  class="media-button media-button--subtle media-button--icon media-button--play vjs-play-button"
  title="Play / Pause"
>
  <span class="vc-play-buffering" aria-hidden="true">{{bufferingSpinner}}</span>
  <svg
    class="media-glyph media-icon media-icon--restart vjs-icon vjs-icon-restart"
    viewBox="0 0 18 18"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M9 17a8 8 0 0 1-8-8h1.5a6.5 6.5 0 1 0 1.43-4.07l1.643 1.643A.25.25 0 0 1 5.396 7H1.25A.25.25 0 0 1 1 6.75V2.604a.25.25 0 0 1 .427-.177l1.438 1.438A8 8 0 1 1 9 17"
    />
    <path
      d="m11.61 9.639-3.331 2.07a.826.826 0 0 1-1.15-.266.86.86 0 0 1-.129-.452V6.849C7 6.38 7.374 6 7.834 6c.158 0 .312.045.445.13l3.331 2.071a.858.858 0 0 1 0 1.438"
    /></svg
  ><svg
    class="media-glyph media-icon media-icon--play vjs-icon vjs-icon-play"
    viewBox="0 0 36 36"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M 17 8.6 L 10.89 4.99 C 9.39 4.11 7.5 5.19 7.5 6.93 V 29.06 C 7.5 30.8 9.39 31.88 10.89 31 L 17 27.4 Z M 17 8.6 V 27.4 L 33 18 Z"
    /></svg
  ><svg
    class="media-glyph media-icon media-icon--pause vjs-icon vjs-icon-pause"
    viewBox="0 0 36 36"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M10 6h5v24h-5zM22 6h5v24h-5z" />
  </svg>
</media-play-button>
`,b=`<button
  type="button"
  class="media-button media-button--subtle media-button--icon media-button--next-episode"
  data-control="next-episode"
  aria-label="Next episode"
  aria-keyshortcuts="Shift+N"
  disabled
>
  <svg
    class="media-glyph media-icon media-icon--next-episode"
    viewBox="4 4 16 16"
    width="26"
    height="26"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M0 0h24v24H0z" fill="none" />
    <path
      d="M18.75 7a.75.75 0 0 0-1.5 0v10a.75.75 0 0 0 1.5 0zm-4.296 3.945c.69.534.69 1.576 0 2.11a25.5 25.5 0 0 1-7.073 3.863l-.466.166c-.87.308-1.79-.28-1.907-1.178a30.3 30.3 0 0 1 0-7.812c.118-.898 1.037-1.486 1.907-1.177l.466.165a25.5 25.5 0 0 1 7.073 3.863"
    />
  </svg>
</button>
`,x=`<button
  type="button"
  class="media-button media-button--subtle media-button--icon media-button--previous-episode"
  data-control="previous-episode"
  aria-label="Previous episode"
  aria-keyshortcuts="Shift+P"
  disabled
>
  <svg
    class="media-glyph media-icon media-icon--previous-episode"
    viewBox="4 4 16 16"
    width="26"
    height="26"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M0 0h24v24H0z" fill="none" />
    <path
      d="M18.75 7a.75.75 0 0 0-1.5 0v10a.75.75 0 0 0 1.5 0zm-4.296 3.945c.69.534.69 1.576 0 2.11a25.5 25.5 0 0 1-7.073 3.863l-.466.166c-.87.308-1.79-.28-1.907-1.178a30.3 30.3 0 0 1 0-7.812c.118-.898 1.037-1.486 1.907-1.177l.466.165a25.5 25.5 0 0 1 7.073 3.863"
    />
  </svg>
</button>
`,S=`<media-mute-button
  class="media-button media-button--subtle media-button--icon media-button--mute vjs-mute-button"
  title="Mute / Unmute"
>
  <svg
    class="media-glyph media-icon media-icon--volume-off vjs-icon vjs-icon-volume-off"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M11.6 2.08 3.91 6.68A6 6 0 0 0 1 11.83v.34a6 6 0 0 0 2.91 5.14l7.57 4.54A1 1 0 0 0 13 21V3a1 1 0 0 0-1.4-.92ZM16.7 8.3 19 10.6l2.3-2.3a1 1 0 1 1 1.4 1.4L20.4 12l2.3 2.3a1 1 0 0 1-1.4 1.4L19 13.4l-2.3 2.3a1 1 0 0 1-1.4-1.4l2.3-2.3-2.3-2.3a1 1 0 0 1 1.4-1.4Z"
    /></svg
  ><svg
    class="media-glyph media-icon media-icon--volume-low vjs-icon vjs-icon-volume-low"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M11.6 2.08 3.91 6.68A6 6 0 0 0 1 11.83v.34a6 6 0 0 0 2.91 5.14l7.57 4.54A1 1 0 0 0 13 21V3a1 1 0 0 0-1.4-.92ZM15.53 7.05a1 1 0 0 0 0 1.41 5 5 0 0 1 0 7.07 1 1 0 0 0 1.42 1.42 7 7 0 0 0 0-9.9 1 1 0 0 0-1.42 0Z"
    /></svg
  ><svg
    class="media-glyph media-icon media-icon--volume-high vjs-icon vjs-icon-volume-high"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M11.6 2.08 3.91 6.68A6 6 0 0 0 1 11.83v.34a6 6 0 0 0 2.91 5.14l7.57 4.54A1 1 0 0 0 13 21V3a1 1 0 0 0-1.4-.92ZM15.53 7.05a1 1 0 0 0 0 1.41 5 5 0 0 1 0 7.07 1 1 0 0 0 1.42 1.42 7 7 0 0 0 0-9.9 1 1 0 0 0-1.42 0ZM18.36 4.22a1 1 0 0 0 0 1.41 9 9 0 0 1 0 12.73 1 1 0 0 0 1.41 1.41 11 11 0 0 0 0-15.55 1 1 0 0 0-1.41 0Z"
    />
  </svg>
</media-mute-button>
`,C=`<button
  type="button"
  class="media-button media-button--subtle media-button--icon media-button--captions vjs-captions-button"
  data-control="captions"
  aria-label="Enable captions"
  aria-pressed="false"
  title="Captions"
>
  <svg
    class="media-glyph media-icon media-icon--captions-on vjs-icon vjs-icon-captions-on"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill-rule="evenodd"
      d="M4 3H20Q23 3 23 6V18Q23 21 20 21H4Q1 21 1 18V6Q1 3 4 3ZM9.03 8.08L9.29 8.16C9.79 8.35 10.24 8.65 10.60 9.05L10.77 9.26L10.83 9.34C10.96 9.55 11.01 9.80 10.96 10.05C10.92 10.29 10.79 10.51 10.59 10.66C10.40 10.81 10.15 10.89 9.91 10.87C9.66 10.85 9.43 10.74 9.26 10.57L9.19 10.49L9.11 10.39C8.98 10.24 8.81 10.12 8.62 10.05L8.54 10.02C8.32 9.97 8.10 10.00 7.91 10.11C7.67 10.24 7.48 10.43 7.35 10.67L7.28 10.79C7.09 11.16 6.99 11.58 7 12L7.00 12.16C7.02 12.52 7.11 12.88 7.28 13.20L7.35 13.32C7.48 13.56 7.67 13.75 7.91 13.88L7.99 13.92C8.16 14.00 8.35 14.02 8.54 13.97L8.62 13.94C8.85 13.85 9.05 13.70 9.19 13.50L9.26 13.43C9.44 13.24 9.68 13.13 9.93 13.12C10.19 13.11 10.44 13.20 10.63 13.37C10.82 13.53 10.94 13.77 10.97 14.02C11.00 14.27 10.93 14.53 10.77 14.73C10.39 15.23 9.88 15.61 9.29 15.83L9.03 15.91C8.43 16.06 7.79 16.01 7.21 15.77L6.97 15.65C6.42 15.35 5.95 14.90 5.64 14.36L5.50 14.12C5.21 13.55 5.04 12.92 5.00 12.27L5 12C4.99 11.26 5.17 10.53 5.50 9.87L5.64 9.63C5.96 9.09 6.42 8.64 6.97 8.34C7.60 8.00 8.34 7.91 9.03 8.08ZM17.03 8.08L17.29 8.16C17.79 8.35 18.24 8.65 18.6 9.05L18.77 9.26L18.83 9.34C18.96 9.55 19.01 9.80 18.96 10.05C18.92 10.29 18.79 10.51 18.59 10.66C18.4 10.81 18.15 10.89 17.91 10.87C17.66 10.85 17.43 10.74 17.26 10.57L17.19 10.49L17.11 10.39C16.98 10.24 16.81 10.12 16.62 10.05L16.54 10.02C16.32 9.97 16.1 10.00 15.91 10.11C15.67 10.24 15.48 10.43 15.35 10.67L15.28 10.79C15.09 11.16 14.99 11.58 15 12L15 12.16C15.02 12.52 15.11 12.88 15.28 13.20L15.35 13.32C15.48 13.56 15.67 13.75 15.91 13.88L15.99 13.92C16.16 14.00 16.35 14.02 16.54 13.97L16.62 13.94C16.85 13.85 17.05 13.70 17.19 13.50L17.26 13.43C17.44 13.24 17.68 13.13 17.93 13.12C18.19 13.11 18.44 13.20 18.63 13.37C18.82 13.53 18.94 13.77 18.97 14.02C19 14.27 18.93 14.53 18.77 14.73C18.39 15.23 17.88 15.61 17.29 15.83L17.03 15.91C16.43 16.06 15.79 16.01 15.21 15.77L14.97 15.65C14.42 15.35 13.95 14.90 13.64 14.36L13.5 14.12C13.21 13.55 13.04 12.92 13 12.27L13 12C12.99 11.26 13.17 10.53 13.5 9.87L13.64 9.63C13.96 9.09 14.42 8.64 14.97 8.34C15.6 8.00 16.34 7.91 17.03 8.08Z"
    /></svg
  ><svg
    class="media-glyph media-icon media-icon--captions-off vjs-icon vjs-icon-captions-off"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <rect x="2" y="4" width="20" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="2" />
    <path
      d="M9.03 8.08L9.29 8.16C9.79 8.35 10.24 8.65 10.60 9.05L10.77 9.26L10.83 9.34C10.96 9.55 11.01 9.80 10.96 10.05C10.92 10.29 10.79 10.51 10.59 10.66C10.40 10.81 10.15 10.89 9.91 10.87C9.66 10.85 9.43 10.74 9.26 10.57L9.19 10.49L9.11 10.39C8.98 10.24 8.81 10.12 8.62 10.05L8.54 10.02C8.32 9.97 8.10 10.00 7.91 10.11C7.67 10.24 7.48 10.43 7.35 10.67L7.28 10.79C7.09 11.16 6.99 11.58 7 12L7.00 12.16C7.02 12.52 7.11 12.88 7.28 13.20L7.35 13.32C7.48 13.56 7.67 13.75 7.91 13.88L7.99 13.92C8.16 14.00 8.35 14.02 8.54 13.97L8.62 13.94C8.85 13.85 9.05 13.70 9.19 13.50L9.26 13.43C9.44 13.24 9.68 13.13 9.93 13.12C10.19 13.11 10.44 13.20 10.63 13.37C10.82 13.53 10.94 13.77 10.97 14.02C11.00 14.27 10.93 14.53 10.77 14.73C10.39 15.23 9.88 15.61 9.29 15.83L9.03 15.91C8.43 16.06 7.79 16.01 7.21 15.77L6.97 15.65C6.42 15.35 5.95 14.90 5.64 14.36L5.50 14.12C5.21 13.55 5.04 12.92 5.00 12.27L5 12C4.99 11.26 5.17 10.53 5.50 9.87L5.64 9.63C5.96 9.09 6.42 8.64 6.97 8.34C7.60 8.00 8.34 7.91 9.03 8.08ZM17.03 8.08L17.29 8.16C17.79 8.35 18.24 8.65 18.6 9.05L18.77 9.26L18.83 9.34C18.96 9.55 19.01 9.80 18.96 10.05C18.92 10.29 18.79 10.51 18.59 10.66C18.4 10.81 18.15 10.89 17.91 10.87C17.66 10.85 17.43 10.74 17.26 10.57L17.19 10.49L17.11 10.39C16.98 10.24 16.81 10.12 16.62 10.05L16.54 10.02C16.32 9.97 16.1 10.00 15.91 10.11C15.67 10.24 15.48 10.43 15.35 10.67L15.28 10.79C15.09 11.16 14.99 11.58 15 12L15 12.16C15.02 12.52 15.11 12.88 15.28 13.20L15.35 13.32C15.48 13.56 15.67 13.75 15.91 13.88L15.99 13.92C16.16 14.00 16.35 14.02 16.54 13.97L16.62 13.94C16.85 13.85 17.05 13.70 17.19 13.50L17.26 13.43C17.44 13.24 17.68 13.13 17.93 13.12C18.19 13.11 18.44 13.20 18.63 13.37C18.82 13.53 18.94 13.77 18.97 14.02C19 14.27 18.93 14.53 18.77 14.73C18.39 15.23 17.88 15.61 17.29 15.83L17.03 15.91C16.43 16.06 15.79 16.01 15.21 15.77L14.97 15.65C14.42 15.35 13.95 14.90 13.64 14.36L13.5 14.12C13.21 13.55 13.04 12.92 13 12.27L13 12C12.99 11.26 13.17 10.53 13.5 9.87L13.64 9.63C13.96 9.09 14.42 8.64 14.97 8.34C15.6 8.00 16.34 7.91 17.03 8.08Z"
    />
  </svg>
</button>
`,w=`<summary
  role="button"
  class="media-button media-button--subtle media-button--icon media-button--settings"
  aria-label="Settings"
  title="Settings"
>
  <span class="media-settings-gear" aria-hidden="true"
    ><svg
      class="media-glyph media-icon media-icon--settings"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M10.825 22q-.675 0-1.162-.45t-.588-1.1L8.85 18.8q-.325-.125-.612-.3t-.563-.375l-1.55.65q-.625.275-1.25.05t-.975-.8l-1.175-2.05q-.35-.575-.2-1.225t.675-1.075l1.325-1Q4.5 12.5 4.5 12.337v-.675q0-.162.025-.337l-1.325-1Q2.675 9.9 2.525 9.25t.2-1.225L3.9 5.975q.35-.575.975-.8t1.25.05l1.55.65q.275-.2.575-.375t.6-.3l.225-1.65q.1-.65.588-1.1T10.825 2h2.35q.675 0 1.163.45t.587 1.1l.225 1.65q.325.125.613.3t.562.375l1.55-.65q.625-.275 1.25-.05t.975.8l1.175 2.05q.35.575.2 1.225t-.675 1.075l-1.325 1q.025.175.025.338v.674q0 .163-.05.338l1.325 1q.525.425.675 1.075t-.2 1.225l-1.2 2.05q-.35.575-.975.8t-1.25-.05l-1.5-.65q-.275.2-.575.375t-.6.3l-.225 1.65q-.1.65-.587 1.1t-1.163.45zm1.225-6.5q1.45 0 2.475-1.025T15.55 12t-1.025-2.475T12.05 8.5q-1.475 0-2.488 1.025T8.55 12t1.013 2.475T12.05 15.5"
      /></svg></span
  ><span class="media-settings-hd-badge" aria-hidden="true" hidden>HD</span>
</summary>
`,T=`<media-pip-button
  class="media-button media-button--subtle media-button--icon media-button--pip vjs-pip-button"
  title="Picture in picture"
>
  <svg
    class="media-glyph media-icon media-icon--pip-enter vjs-icon vjs-icon-pip-enter"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="currentColor"
      d="M3 11q-.425 0-.712-.288T2 10t.288-.712T3 9h2.6L2 5.425q-.3-.3-.3-.712T2 4t.713-.3t.712.3L7 7.6V5q0-.425.288-.712T8 4t.713.288T9 5v5q0 .425-.288.713T8 11zm1 9q-.825 0-1.412-.587T2 18v-4q0-.425.288-.712T3 13t.713.288T4 14v4h7q.425 0 .713.288T12 19t-.288.713T11 20zm16.288-7.288Q20 12.425 20 12V6h-8q-.425 0-.712-.288T11 5t.288-.712T12 4h8q.825 0 1.413.588T22 6v6q0 .425-.288.713T21 13t-.712-.288M15 20q-.425 0-.712-.288T14 19v-3q0-.425.288-.712T15 15h6q.425 0 .713.288T22 16v3q0 .425-.288.713T21 20z"
    /></svg
  ><svg
    class="media-glyph media-icon media-icon--pip-exit vjs-icon vjs-icon-pip-exit"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="currentColor"
      d="M3 11q-.425 0-.712-.288T2 10t.288-.712T3 9h2.6L2 5.425q-.3-.3-.3-.712T2 4t.713-.3t.712.3L7 7.6V5q0-.425.288-.712T8 4t.713.288T9 5v5q0 .425-.288.713T8 11zm1 9q-.825 0-1.412-.587T2 18v-4q0-.425.288-.712T3 13t.713.288T4 14v4h7q.425 0 .713.288T12 19t-.288.713T11 20zm16.288-7.288Q20 12.425 20 12V6h-8q-.425 0-.712-.288T11 5t.288-.712T12 4h8q.825 0 1.413.588T22 6v6q0 .425-.288.713T21 13t-.712-.288M15 20q-.425 0-.712-.288T14 19v-3q0-.425.288-.712T15 15h6q.425 0 .713.288T22 16v3q0 .425-.288.713T21 20z"
    />
  </svg>
</media-pip-button>
`,E=`<button
  type="button"
  data-control="cast"
  aria-label="Cast"
  class="media-button media-button--subtle media-button--icon media-button--cast vjs-cast-button"
  title="Cast"
>
  <svg
    class="media-glyph media-icon media-icon--cast-enter vjs-icon vjs-icon-cast-enter"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M21 3H3a2 2 0 0 0-2 2v3q1 0 2 .15V5h18v14h-7.15q.15 1 .15 2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM1 10v2a9 9 0 0 1 9 9h2A11 11 0 0 0 1 10Zm0 4v2a5 5 0 0 1 5 5h2a7 7 0 0 0-7-7Zm0 4v3h3a3 3 0 0 0-3-3Z"
    /></svg
  ><svg
    class="media-glyph media-icon media-icon--cast-exit vjs-icon vjs-icon-cast-exit"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M21 3H3a2 2 0 0 0-2 2v3q1 0 2 .15V5h18v14h-7.15q.15 1 .15 2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM1 10v2a9 9 0 0 1 9 9h2A11 11 0 0 0 1 10Zm0 4v2a5 5 0 0 1 5 5h2a7 7 0 0 0-7-7Zm0 4v3h3a3 3 0 0 0-3-3Z"
    />
  </svg>
</button>
`,D=`<media-airplay-button
  class="media-button media-button--subtle media-button--icon media-button--airplay vjs-airplay-button"
  title="AirPlay"
>
  <svg
    class="media-glyph media-icon media-icon--airplay-enter vjs-icon vjs-icon-airplay-enter"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M6 3h12a3 3 0 0 1 3 3v8h-2V6a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v8H3V6a3 3 0 0 1 3-3Zm6 11 7 8H5l7-8Zm0 3.1L9.3 20h5.4L12 17.1Z"
    />
  </svg>
  <svg
    class="media-glyph media-icon media-icon--airplay-exit vjs-icon vjs-icon-airplay-exit"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M6 3h12a3 3 0 0 1 3 3v8h-2V6a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v8H3V6a3 3 0 0 1 3-3Zm6 5 7 8H5l7-8Z"
    />
  </svg>
</media-airplay-button>
`,O=`<button
  type="button"
  class="media-button media-button--subtle media-button--icon media-button--theater"
  data-control="theater"
  aria-label="Theater mode"
  aria-pressed="false"
  title="Theater mode"
>
  <svg
    class="media-glyph media-icon media-icon--theater"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M3 3h18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v10h18V5H3Zm0 12v2h18v-2H3Zm5-10L5 10l3 3 1.4-1.4L7.8 10l1.6-1.6L8 7Zm8 0-1.4 1.4 1.6 1.6-1.6 1.6L16 13l3-3-3-3Z"
    />
  </svg>
</button>
`,k=`<media-fullscreen-button
  class="media-button media-button--subtle media-button--icon media-button--fullscreen vjs-fullscreen-button"
  title="Fullscreen"
>
  <span class="media-plate-tint vc-mobile-fullscreen-tint" aria-hidden="true"></span>
  <svg
    class="media-glyph media-icon media-icon--fullscreen-enter vjs-icon vjs-icon-fullscreen-enter"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M10 3H3v7a1 1 0 0 0 2 0V6.41l4.29 4.29a1 1 0 0 0 1.41-1.41L6.41 5H10a1 1 0 0 0 0-2Zm10 10a1 1 0 0 0-1 1v3.58l-4.3-4.29a1 1 0 0 0-1.41 1.41L17.58 19H14a1 1 0 0 0 0 2h7v-7a1 1 0 0 0-1-1Z"
    /></svg
  ><svg
    class="media-glyph media-icon media-icon--fullscreen-exit vjs-icon vjs-icon-fullscreen-exit"
    viewBox="0 0 18 18"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M10.75 2a.75.75 0 0 1 .75.75V6.5h3.75a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 1 .75-.75"
    />
    <path
      d="M14.72 2.22a.75.75 0 1 1 1.06 1.06l-4.5 4.5a.75.75 0 1 1-1.06-1.06zM7.25 10a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0V11.5H2.75a.75.75 0 0 1 0-1.5z"
    />
    <path d="M6.72 10.22a.75.75 0 1 1 1.06 1.06l-4.5 4.5a.75.75 0 0 1-1.06-1.06z" />
  </svg>
</media-fullscreen-button>
`,A=`<button
  type="button"
  class="media-button media-button--subtle media-button--icon media-button--capture"
  data-control="capture"
  aria-label="Save screenshot"
  title="Save screenshot"
  disabled
>
  <svg
    class="media-glyph media-icon media-icon--capture"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="currentColor"
      d="M12 17.5q1.875 0 3.188-1.312T16.5 13t-1.312-3.187T12 8.5T8.813 9.813T7.5 13t1.313 3.188T12 17.5m0-2q-1.05 0-1.775-.725T9.5 13t.725-1.775T12 10.5t1.775.725T14.5 13t-.725 1.775T12 15.5M4 21q-.825 0-1.412-.587T2 19V7q0-.825.588-1.412T4 5h3.15L8.4 3.65q.275-.3.663-.475T9.875 3h4.25q.425 0 .813.175t.662.475L16.85 5H20q.825 0 1.413.588T22 7v12q0 .825-.587 1.413T20 21z"
    />
  </svg>
</button>
`,j=`<button
  type="button"
  class="media-time-group media-time-group--clickable"
  data-control="time-display"
  aria-label="Show remaining time"
  title="Toggle elapsed / remaining time"
>
  <span class="media-plate-tint" aria-hidden="true"></span>
  <media-time-group>
    <media-time class="media-time media-time--current" type="current"></media-time>
    <media-time-separator class="media-time-separator">/</media-time-separator>
    <media-time class="media-time media-time--duration" type="duration"></media-time>
  </media-time-group>
</button>
`,M=`<media-seek-button
  class="media-button media-button--seek"
  seconds="-10"
  aria-label="Seek backward 10 seconds"
  title="Seek backward 10 seconds"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="1em"
    height="1em"
    viewBox="0 0 16 16"
    aria-hidden="true"
    class="media-button-icon media-seek-button-backward-icon"
  >
    <path d="M0 0h16v16H0z" fill="none" />
    <path
      fill="currentColor"
      fill-rule="evenodd"
      d="M13.53 4.72a.75.75 0 0 1 0 1.06l-3 3a.75.75 0 1 1-1.06-1.06L11.19 6H7a3.25 3.25 0 0 0 0 6.5h1A.75.75 0 0 1 8 14H7a4.75 4.75 0 1 1 0-9.5h4.19L9.47 2.78a.75.75 0 0 1 1.06-1.06z"
      clip-rule="evenodd"
    />
  </svg>
</media-seek-button>
`,N=`<media-seek-button
  class="media-button media-button--seek"
  seconds="10"
  aria-label="Seek forward 10 seconds"
  title="Seek forward 10 seconds"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="1em"
    height="1em"
    viewBox="0 0 16 16"
    aria-hidden="true"
    class="media-button-icon media-seek-button-forward-icon"
  >
    <path d="M0 0h16v16H0z" fill="none" />
    <path
      fill="currentColor"
      fill-rule="evenodd"
      d="M13.53 4.72a.75.75 0 0 1 0 1.06l-3 3a.75.75 0 1 1-1.06-1.06L11.19 6H7a3.25 3.25 0 0 0 0 6.5h1A.75.75 0 0 1 8 14H7a4.75 4.75 0 1 1 0-9.5h4.19L9.47 2.78a.75.75 0 0 1 1.06-1.06z"
      clip-rule="evenodd"
    />
  </svg>
</media-seek-button>
`,P=`<button
  type="button"
  role="switch"
  aria-checked="false"
  aria-label="Autoplay"
  title="Autoplay"
  data-control="autoplay-toggle"
  data-toggle-select="autoplay"
  class="media-autoplay"
>
  <span class="media-autoplay__knob"
    ><svg
      class="media-glyph media-icon media-icon--autoplay"
      viewBox="0 0 18 18"
      width="24"
      height="24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="m13.473 10.476-6.845 4.256a1.697 1.697 0 0 1-2.364-.547 1.77 1.77 0 0 1-.264-.93v-8.51C4 3.78 4.768 3 5.714 3c.324 0 .64.093.914.268l6.845 4.255a1.763 1.763 0 0 1 0 2.953"
      /></svg
    ><svg
      class="media-glyph media-icon media-icon--pause-small"
      viewBox="0 0 18 18"
      width="24"
      height="24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="4" height="12" x="3" y="3" rx="1.75" />
      <rect width="4" height="12" x="11" y="3" rx="1.75" /></svg
  ></span>
</button>
`,F=`<button
  type="button"
  role="switch"
  aria-checked="false"
  aria-label="Auto-next episode"
  title="Auto-next episode"
  data-control="auto-next-toggle"
  data-toggle-select="auto-next"
  class="media-auto-next"
>
  <span class="media-auto-next__knob"
    ><svg
      class="media-glyph media-icon media-icon--auto-next"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m4 5 8 7-8 7V5zm9 0 8 7-8 7V5z" /></svg
  ></span>
</button>
`,I=`<video-player class="vc-player">
  <media-container class="vc-surface vjs-ejected text-sm" tabindex="0" aria-label="Video player">
    <hlsjs-video crossorigin="anonymous" playsinline webkit-playsinline preload="auto">
      <video
        slot="media"
        class="vc-video"
        crossorigin="anonymous"
        playsinline
        webkit-playsinline
        preload="auto"
      ></video>
    </hlsjs-video>
    <div class="vc-remote-playback" data-interactive hidden>
      <span class="media-plate-tint" aria-hidden="true"></span>
      {{airplayButton}}{{castButton}}
    </div>
    <media-hotkey keys="Space" action="togglePaused"></media-hotkey>
    <media-hotkey keys="k" action="togglePaused"></media-hotkey>
    <media-hotkey keys="m" action="toggleMuted"></media-hotkey>
    <media-hotkey keys="f" action="toggleFullscreen"></media-hotkey>
    <media-hotkey keys="ArrowLeft" action="seekStep" value="-5"></media-hotkey>
    <media-hotkey keys="ArrowRight" action="seekStep" value="5"></media-hotkey>
    <media-hotkey keys="ArrowUp" action="volumeStep" value="0.05"></media-hotkey>
    <media-hotkey keys="ArrowDown" action="volumeStep" value="-0.05"></media-hotkey>
    {{feedback}} {{buffering}}
    <media-poster class="vc-poster"><img alt="" /></media-poster>
    <media-status-announcer class="sr-only"></media-status-announcer>
    <media-gesture type="tap" pointer="mouse" action="togglePaused"></media-gesture>
    <media-gesture type="doubletap" pointer="mouse" action="toggleFullscreen"></media-gesture>
    <media-gesture type="tap" pointer="touch" action="toggleControls"></media-gesture>
    <media-gesture
      type="doubletap"
      pointer="touch"
      region="left"
      action="seekStep"
      value="-10"
    ></media-gesture>
    <media-gesture type="doubletap" pointer="touch" region="center" action="toggleFullscreen"></media-gesture>
    <media-gesture
      type="doubletap"
      pointer="touch"
      region="right"
      action="seekStep"
      value="10"
    ></media-gesture>
    {{controls}}
  </media-container>
</video-player>
`,L=`<media-controls class="vc-controls-provider">
  <div class="vc-mobile-header">
    <div class="vc-mobile-tools media-button-group" data-mobile-tools data-interactive>
      <span class="media-plate-tint" aria-hidden="true"></span>
      <div class="vc-mobile-toggles">{{autoplayButton}}{{autoNextButton}}</div>
    </div>
  </div>
  <div
    class="vc-mobile-center"
    data-mobile-center
    data-interactive
    role="group"
    aria-label="Playback controls"
  ></div>
  <media-controls-content class="media-controls vc-controls">
    <div class="vc-mobile-status" data-mobile-status data-interactive></div>
    {{timeline}}
    <div class="media-button-group media-button-group--transport">
      <div class="media-playback-pill media-playback-pill--transport">
        <span class="media-plate-tint" aria-hidden="true"></span>
        {{previousEpisodeButton}}{{playButton}}<span class="vc-mobile-bottom-play">{{playButton}}</span
        >{{nextEpisodeButton}}
      </div>
      {{volumeSlider}}{{timeDisplay}}
    </div>
    <div
      class="vc-mobile-actions media-playback-pill"
      data-mobile-actions
      data-interactive
      role="group"
      aria-label="Casting and picture in picture"
    >
      <span class="media-plate-tint" aria-hidden="true"></span>
    </div>
    <div class="media-button-group media-button-group--actions">
      <span class="media-plate-tint" aria-hidden="true"></span>
      <div class="media-overflow">
        <div class="media-seek-buttons">{{seekBackButton}}{{seekForwardButton}}</div>
        {{captionsButton}}{{captureButton}}{{settingsMenu}} {{pipButton}}{{theaterButton}}{{fullscreenButton}}
      </div>
    </div>
  </media-controls-content>
</media-controls>
`,R=`<div
  class="vjs-track-feedback vjs-feedback-island"
  role="status"
  aria-live="polite"
  aria-atomic="true"
  hidden
>
  <div class="vjs-feedback-island__content"></div>
</div>
<div class="vjs-input-feedback" aria-hidden="true">
  <media-status-indicator class="vjs-play-feedback vjs-feedback-bubble" actions="togglePaused">
    <svg class="vjs-icon vjs-icon-play" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
      <path d="M10 6a2 2 0 0 0-3 1.73v20.54A2 2 0 0 0 10 30l22-12Z" />
    </svg>
    <svg class="vjs-icon vjs-icon-pause" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
      <path d="M10 6h5v24h-5zM22 6h5v24h-5z" />
    </svg>
  </media-status-indicator>
  <media-seek-indicator class="vjs-seek-feedback vjs-feedback-bubble">
    <svg
      class="vjs-icon vjs-icon-seek"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m3 5 9 7-9 7zM12 5l9 7-9 7z" />
    </svg>
    <media-seek-indicator-value class="vjs-feedback-time"></media-seek-indicator-value>
  </media-seek-indicator>
  <media-volume-indicator class="vjs-volume-feedback vjs-feedback-island">
    <media-volume-indicator-fill class="vjs-feedback-island__content">
      <svg
        class="vjs-icon vjs-icon-volume-off"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="m11 5-6 4H2v6h3l6 4zM16 9l6 6M22 9l-6 6" /></svg
      ><svg
        class="vjs-icon vjs-icon-volume-low"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="m11 5-6 4H2v6h3l6 4zM16 9a5 5 0 0 1 0 6" /></svg
      ><svg
        class="vjs-icon vjs-icon-volume-high"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="m11 5-6 4H2v6h3l6 4zM16 9a5 5 0 0 1 0 6M19 5a10 10 0 0 1 0 14" />
      </svg>
      <media-volume-indicator-value class="vjs-feedback-island__value"></media-volume-indicator-value>
    </media-volume-indicator-fill>
  </media-volume-indicator>
  <media-status-indicator class="vjs-status-feedback vjs-feedback-island" actions="toggleFullscreen">
    <div class="vjs-feedback-island__content">
      <svg
        class="vjs-icon vjs-icon-fullscreen-enter"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" /></svg
      ><svg
        class="vjs-icon vjs-icon-fullscreen-exit"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3 8h5V3M16 3v5h5M8 21v-5H3M16 21v-5h5" />
      </svg>
      <media-status-indicator-value class="vjs-feedback-island__value"></media-status-indicator-value>
    </div>
  </media-status-indicator>
</div>
`,z=`<media-buffering-indicator class="media-buffering-indicator" delay="500" role="status" aria-label="Buffering">
  {{bufferingSpinner}}
</media-buffering-indicator>
`,B=`<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" class="media-icon media-spinner" aria-hidden="true">
  <path d="M0 0h24v24H0z" fill="none" />
  <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 0 1-18 0m0 0a9 9 0 0 1 9-9" />
</svg>
`,V=`<div class="media-volume-inline" data-vol-layout="inline">
  <span class="media-plate-tint" aria-hidden="true"></span>
  <div class="media-volume-inline__content">
    {{muteButton}}
    <div class="media-volume-inline__reveal">
      <media-volume-slider
        class="media-slider media-volume-inline__slider vc-volume vjs-slider"
        aria-label="Volume"
      >
        <media-slider-track class="media-slider__track vc-slider-track">
          <media-slider-fill class="media-slider__fill vc-slider-fill vjs-slider-fill"></media-slider-fill>
        </media-slider-track>
        <media-slider-thumb
          class="media-slider__thumb media-slider__thumb--persistent vc-slider-thumb vjs-slider-thumb"
        ></media-slider-thumb>
      </media-volume-slider>
    </div>
  </div>
</div>
`,ee=`<div class="media-time-controls">
  <button type="button" class="media-skip-prompt" data-skip-chapter data-interactive hidden>
    <span class="media-plate-tint" aria-hidden="true"></span>
    <span data-skip-label>Skip intro</span>
    <span class="media-skip-prompt__icon" aria-hidden="true">
      <svg
        class="media-glyph media-icon media-icon--skip-chapter"
        viewBox="4 4 16 16"
        width="20"
        height="20"
        fill="currentColor"
        focusable="false"
      >
        <path
          d="M18.75 7a.75.75 0 0 0-1.5 0v10a.75.75 0 0 0 1.5 0zm-4.296 3.945c.69.534.69 1.576 0 2.11a25.5 25.5 0 0 1-7.073 3.863l-.466.166c-.87.308-1.79-.28-1.907-1.178a30.3 30.3 0 0 1 0-7.812c.118-.898 1.037-1.486 1.907-1.177l.466.165a25.5 25.5 0 0 1 7.073 3.863"
        />
      </svg>
    </span>
  </button>
  <div class="media-episode-preview" data-episode-preview aria-hidden="true">
    <div class="media-episode-preview__head">
      <strong data-episode-direction>NEXT EPISODE</strong><kbd data-episode-shortcut>SHIFT + N</kbd>
    </div>
    <div class="vc-preview__frame media-episode-preview__frame"><img alt="" /></div>
    <div class="vc-preview__meta media-episode-preview__meta">
      <span class="media-episode-preview__title-clip" data-episode-title-clip
        ><span class="media-episode-preview__title" data-episode-title></span
      ></span>
    </div>
  </div>
  <media-time-slider class="media-slider vc-seek vjs-slider" aria-label="Seek">
    <media-slider-track class="media-slider__track vc-slider-track">
      <div
        class="vc-segment"
        style="flex-basis: 100%; --chapter-start: 0%; --chapter-scale: 1"
        aria-hidden="true"
      >
        <div class="vc-segment__track">
          <div class="vc-segment__buffer"></div>
          <div class="vjs-buffer-ahead"></div>
          <div class="vc-segment__fill"></div>
        </div>
      </div>
    </media-slider-track>
    <media-slider-thumb class="media-slider__thumb vc-slider-thumb vjs-slider-thumb"></media-slider-thumb>
    <media-slider-preview class="media-slider__preview vc-preview vjs-slider-preview" overflow="clamp">
      <div class="vc-preview__hint" data-precise-seek-hint hidden>⌃ Pull up for precise seeking</div>
      <div class="vc-preview__frame">
        <canvas class="vc-storyboard-canvas" aria-hidden="true"></canvas>
      </div>
      <div class="vc-preview__meta">
        <media-slider-value class="media-slider__value" type="pointer"></media-slider-value>
      </div>
    </media-slider-preview>
  </media-time-slider>
</div>
`,H=`<details class="vc-settings media-settings" data-interactive>
  {{settingsButton}}
  <div class="media-settings-drawer-backdrop" data-settings-backdrop aria-hidden="true"></div>
  <div
    class="vc-settings-panel media-settings-panel media-menu media-menu--settings"
    aria-label="Playback settings"
  >
    <span class="media-menu__glide hover-highlight" aria-hidden="true" data-menu-glide data-hover-highlight></span>
    <button
      type="button"
      class="media-settings-drawer-handle"
      data-settings-drawer-handle
      aria-label="Close settings"
    >
      <span></span>
    </button>
    <div class="media-settings-views" data-view="root">
      <div data-settings-rows></div>
      <div data-settings-submenu inert aria-hidden="true">
        <button type="button" class="media-menu__back" data-settings-back>{{chevron}} <span></span></button>
        <div class="media-menu__separator"></div>
        <div data-settings-options></div>
      </div>
    </div>
    <div class="vc-settings-inputs" hidden>
      <label class="vc-setting" data-setting="source"
        >Source<select data-control="source" aria-label="Source"></select
      ></label>
      <label class="vc-setting" data-setting="quality"
        >Quality<select data-control="quality" aria-label="Quality"></select
      ></label>
      <label class="vc-setting" data-setting="audio"
        >Audio<select data-control="audio" aria-label="Audio"></select
      ></label>
      <label class="vc-setting" data-setting="subtitles"
        >Subtitles<select data-control="subtitles" aria-label="Subtitles"></select
      ></label>
      <label class="vc-setting" data-setting="subtitle-quality"
        >Subtitle Quality<select data-control="subtitle-quality" aria-label="Subtitle quality"></select
      ></label>
      <label class="vc-setting" data-setting="subtitle-delay" hidden
        >Subtitle delay<select data-control="subtitle-delay" aria-label="Subtitle delay"></select
      ></label>
      <label class="vc-setting" data-setting="aspect-ratio"
        >Aspect ratio<select data-control="aspect-ratio" aria-label="Aspect ratio"></select
      ></label>
      <label class="vc-setting" data-setting="speed" hidden
        >Speed<select data-control="speed" aria-label="Speed"></select
      ></label>
      <label class="vc-setting" data-setting="audio-boost"
        >Audio Boost<select data-control="audio-boost" aria-label="Audio boost"></select
      ></label>
      <label class="vc-setting" data-setting="audio-clarity" hidden
        >Dialogue clarity<select data-control="audio-clarity" aria-label="Dialogue clarity"></select
      ></label>
      <label class="vc-setting" data-setting="audio-bass" hidden
        >Bass<select data-control="audio-bass" aria-label="Bass"></select
      ></label>
      <label class="vc-setting" data-setting="audio-treble" hidden
        >Treble<select data-control="audio-treble" aria-label="Treble"></select
      ></label>
      <label class="vc-setting" data-setting="audio-leveling" hidden
        >Volume leveling<select data-control="audio-leveling" aria-label="Volume leveling"></select
      ></label>
      <label class="vc-setting" hidden
        >Anime4K<select data-control="anime4k" aria-label="Anime4K"></select
      ></label>
      <label class="vc-setting" hidden
        >Brightness<select data-control="brightness" aria-label="Brightness"></select
      ></label>
      <label class="vc-setting" hidden
        >Contrast<select data-control="contrast" aria-label="Contrast"></select
      ></label>
      <label class="vc-setting" hidden
        >Saturation<select data-control="saturation" aria-label="Saturation"></select
      ></label>
      <label class="vc-setting" hidden>Hue<select data-control="hue" aria-label="Hue"></select></label>
      <label class="vc-setting" hidden
        >Autoplay<select data-control="autoplay" aria-label="Autoplay">
          <option value="off">Off</option>
          <option value="on">On</option>
        </select></label
      >
      <label class="vc-setting" hidden
        >Auto-next episode<select data-control="auto-next" aria-label="Auto-next episode">
          <option value="off">Off</option>
          <option value="on">On</option>
        </select></label
      >
      <label class="vc-setting" hidden
        >Auto-skip intro/outro<select data-control="auto-skip" aria-label="Auto-skip intro/outro">
          <option value="off">Off</option>
          <option value="on">On</option>
        </select></label
      >
    </div>
  </div>
</details>
`,U={playButton:v(y,{bufferingSpinner:B}),seekBackButton:M,seekForwardButton:N,nextEpisodeButton:b,previousEpisodeButton:x,muteButton:S,captionsButton:C,settingsButton:w,pipButton:T,castButton:E,airplayButton:D,theaterButton:O,fullscreenButton:k,captureButton:A,timeDisplay:j,autoplayButton:P,autoNextButton:F},W=v(I,{feedback:R,buffering:v(z,{bufferingSpinner:B}),controls:v(L,{...U,timeline:ee,volumeSlider:v(V,U),settingsMenu:v(H,{...U,chevron:_})}),airplayButton:D,castButton:E});function te(e,t){let n=e.ownerDocument.defaultView,r=document.createElement(`template`);r.innerHTML=W;let i=r.content.cloneNode(!0),a=i.querySelector(`video`);a.playsInline=!0,a.controls=!1,e.replaceChildren(i);let o=e.querySelector(`video-player`),s=e.querySelector(`hlsjs-video`);s.adapter.attach(a),s.playsInline=!0,s.controls=!1;let c=e.querySelector(`media-container`),l=()=>c.removeAttribute(`data-keyboard-focus`);n.addEventListener(`keydown`,e=>{e.key===`Meta`||e.key===`OS`?l():!e.metaKey&&!e.ctrlKey&&!e.altKey&&[`Tab`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`Home`,`End`,`PageUp`,`PageDown`].includes(e.key)&&c.setAttribute(`data-keyboard-focus`,``)},{capture:!0,signal:t}),c.addEventListener(`pointerdown`,l,{capture:!0,signal:t}),n.addEventListener(`blur`,l,{signal:t});let u=p();c.toggleAttribute(`data-ios`,u),c.toggleAttribute(`data-android`,/Android/i.test(navigator.userAgent)),u&&(s.removeAttribute(`crossorigin`),a.removeAttribute(`crossorigin`));let d=t=>e.querySelector(`[data-control="${t}"]`),f=g(e.querySelector(`.vjs-track-feedback`),t),_=e.querySelector(`[data-control="capture"]`),v=d(`autoplay`),y=e.querySelector(`[data-control="cast"]`),b=e.querySelector(`media-airplay-button`);return y.hidden=!h(),b.hidden=!m(),e.querySelector(`.vc-remote-playback`).hidden=y.hidden&&b.hidden,{element:o,media:s,video:a,surface:c,ios:u,control:d,feedback:f,captureButton:_,autoplaySelector:v,castButton:y}}function ne(e){let t=new Map,n=e.currentTime,r=!1;function i(){t.clear(),n=e.currentTime,r=!1}return{reset:i,loading(a){if(Math.abs(e.currentTime-n)>=.5&&i(),r)return!1;let o=`${a.type}:${a.sn}`,s=(t.get(o)??0)+1;return t.delete(o),t.set(o,s),t.size>32&&t.delete(t.keys().next().value),s<=6?!1:(r=!0,!0)}}}function re({ios:e}){let t=l.DefaultConfig;return{backBufferLength:t.backBufferLength,capLevelToPlayerSize:t.capLevelToPlayerSize,capLevelOnFPSDrop:t.capLevelOnFPSDrop,liveDurationInfinity:t.liveDurationInfinity,...e?{preferManagedMediaSource:!0}:{}}}function ie({media:e,video:t,sources:n,selector:r,language:i,ios:a,signal:o,notify:s,setCastSource:c}){let u=n,d=-1,f=null,p=null,m=new Set,h=new Set,g=ne(t),_,v=(e,t)=>{let n=f;n&&g.loading(t.frag)&&(p=n,queueMicrotask(()=>{o.aborted||f!==n||p!==n||(n.stopLoad(),console.warn(`[player] Repeated segment requests without playback progress`),_())}))},y=(e,n)=>{if(f&&f!==p&&(n.details!==`aborted`||n.fatal)){if(n.details===`bufferAppendNoProgress`){let e=`${n.frag?.level??`?`}:${n.frag?.sn??`?`}`;h.has(e)||(h.add(e),console.debug(`[player] HLS skipped a segment that did not extend the buffer`,{fragment:n.frag?.sn,track:n.frag?.type,level:n.frag?.level}))}else console.warn(`[player] HLS error`,{details:n.details,fatal:!!n.fatal,reason:n.reason??n.error?.message,fragment:n.frag?.sn,track:n.frag?.type,level:n.frag?.level,gap:n.frag?.gap,status:n.response?.code,time:t.currentTime,readyState:t.readyState,buffered:Array.from({length:t.buffered.length},(e,n)=>[t.buffered.start(n),t.buffered.end(n)])})}};function b(){let t=e.engine;t!==f&&(f?.off(l.Events.ERROR,y),f?.off(l.Events.FRAG_LOADING,v),f=t,p=null,h.clear(),g.reset(),f?.on(l.Events.ERROR,y),f?.on(l.Events.FRAG_LOADING,v))}let x=e=>(c(e),{src:e,type:`application/vnd.apple.mpegurl`,preferPlayback:`mse`,engine:{hlsJs:re({ios:a})}}),S=()=>{r.replaceChildren(...u.map((e,t)=>new Option(e.label??`Source ${t+1}`,String(t))));let e=u.findIndex(e=>e.label?.trim().toLowerCase()===i);d=e>=0?e:u.findIndex(e=>e.label?.trim().toLowerCase()===`both`),d>=0&&(r.value=String(d)),r.closest(`label`).hidden=u.length<2};S();let C=0,w;r.addEventListener(`change`,()=>{let n=u[Number(r.value)];if(!n)return;g.reset(),p=null;let i=++C,a=t.currentTime,c=t.paused;w?.();let l=()=>{i!==C||o.aborted||(Number.isFinite(t.duration)&&(t.currentTime=Math.min(a,Math.max(0,t.duration-.1))),c||e.play().catch(()=>s(`Press play to resume`)),w?.(),w=void 0)};t.addEventListener(`loadedmetadata`,l,{once:!0,signal:o}),w=()=>t.removeEventListener(`loadedmetadata`,l),e.source=x(n.src)},{signal:o}),_=()=>{let t=Number(r.value),n=u[t];n&&m.add(n.src);let i=u.findIndex(e=>!m.has(e.src));i>=0?(s(`Playback stalled. Trying another source`),r.value=String(i),r.dispatchEvent(new Event(`change`,{bubbles:!0}))):(e.pause(),s(`This stream cannot be played. Try another server or reload`))},o.addEventListener(`abort`,()=>{f?.off(l.Events.ERROR,y),f?.off(l.Events.FRAG_LOADING,v),f=null,w?.()},{once:!0});let T=()=>{let t=u[d>=0?d:0];t&&(e.source=x(t.src))};return{syncEngine:b,setSources(e){o.aborted||(u=e,m.clear(),C++,w?.(),w=void 0,g.reset(),p=null,S(),T())}}}var G=[`audio-boost`,`audio-clarity`,`audio-bass`,`audio-treble`,`audio-leveling`],ae={"audio-boost":`1`,"audio-clarity":`off`,"audio-bass":`0`,"audio-treble":`0`,"audio-leveling":`off`},oe={off:{label:`Off`,cutoff:0,presence:0},low:{label:`Low`,cutoff:70,presence:1.5},medium:{label:`Medium`,cutoff:100,presence:3},high:{label:`High`,cutoff:130,presence:4.5}},se={off:{label:`Off`,threshold:0,knee:0,ratio:1,attack:.01,release:.25},gentle:{label:`Gentle`,threshold:-24,knee:18,ratio:2,attack:.01,release:.25},strong:{label:`Strong`,threshold:-32,knee:24,ratio:4,attack:.006,release:.3}};function ce(e){return`${e>0?`+`:``}${e} dB`}function le(e){return e===`audio-boost`?Array.from({length:21},(e,t)=>{let n=Number((1+t*.05).toFixed(2));return{value:String(n),label:n===1?`Off`:`${Math.round(n*100)}%`}}):e===`audio-clarity`?Object.entries(oe).map(([e,t])=>({value:e,label:t.label})):e===`audio-leveling`?Object.entries(se).map(([e,t])=>({value:e,label:t.label})):Array.from({length:25},(e,t)=>({value:String(t-12),label:ce(t-12)}))}function ue(){return globalThis.AudioContext??globalThis.webkitAudioContext}function de(e,t){let n=t===`dub`?/(^|[^a-z])(hi|hin|hindi|en|eng|english)([^a-z]|$)/i:/(^|[^a-z])(ja|jp|jpn|japanese)([^a-z]|$)/i;return e.find(e=>n.test(`${e.language??``} ${e.label??``}`))??e[0]}function fe(e,t,n){let r,i,a=()=>{let t=e.audioTracks;return t?Array.from({length:t.length},(e,n)=>t[n]):[]},o=(e,t)=>e.id||`native-audio:${t}`,s=()=>{let t=e.audioTracks;if(r!==t){i?.abort(),r=t,i=new AbortController;for(let e of[`addtrack`,`removetrack`,`change`])t?.addEventListener(e,n,{signal:i.signal})}},c=()=>{s(),n()};for(let n of[`loadedmetadata`,`loadstart`,`canplay`])e.addEventListener(n,c,{signal:t});return t.addEventListener(`abort`,()=>i?.abort(),{once:!0}),s(),{list:()=>a().map((e,t)=>({id:o(e,t),label:e.label,language:e.language,enabled:e.enabled})),select(e){let t=a(),r=t.find((t,n)=>o(t,n)===e);if(r){r.enabled=!0;for(let e of t)e!==r&&(e.enabled=!1);n()}}}}function pe({root:e,element:t,media:n,video:i,ios:o,language:s,preferredQuality:c,signal:l,onEngineChange:u}){let d=t=>e.querySelector(`select[data-control="${t}"]`),f=d(`quality`),p=d(`audio`),m=e.querySelector(`.media-settings-hd-badge`),h=``,g=``,_=!1,v=!1,y,b=!1,x=o?fe(i,l,C):void 0,S=e=>{!n.engine&&x?x.select(e):a(t.store.state)?.selectAudioTrack(e)};function C(){u(),f.dataset.nativeHls=String(!n.engine);let e=r(t.store.state),o=e?.videoRenditionList??[],l=((o.find(e=>e.selected)??e?.activeVideoRendition)?.height??0)>=720;m.hidden===l&&(m.hidden=!l);let d=JSON.stringify(o);d!==h&&(h=d,f.replaceChildren(new Option(`Auto`,`auto`),...o.map((e,t)=>{let n=e.height?`${e.height}p`:``,r=e.bitrate&&Number.isFinite(e.bitrate)&&e.bitrate>0?e.bitrate>=1e5?`${(e.bitrate/1e6).toFixed(1)} Mbps`:`${Math.round(e.bitrate/1e3)} kbps`:``,i=new Option([n,r].filter(Boolean).join(` · `)||`Quality ${t+1}`,e.id);return i.dataset.qualityResolution=n||`Quality ${t+1}`,i.dataset.qualityBitrate=r,i})));let C=o.find(e=>e.selected)?.id??`auto`;f.value!==C&&(f.value=C),!_&&c&&[...f.options].some(e=>e.value===c)&&(f.value=c,b&&(_=!0,r(t.store.state)?.selectVideoRendition(c)));let w=f.closest(`label`);w.hidden&&=!1;let T=a(t.store.state),E=n.engine?T?.audioTrackList??[]:x?.list()??T?.audioTrackList??[],D=JSON.stringify(E);D!==g&&(g=D,p.replaceChildren(...E.map((e,t)=>new Option(e.label||e.language||`Audio ${t+1}`,e.id))));let O=E.find(e=>e.enabled)?.id??E[0]?.id??``;p.value!==O&&(p.value=O);let k=de(E,s);!v&&b&&i.readyState>=1&&k&&y!==k.id&&(y=k.id,p.value=k.id,S(k.id));let A=p.closest(`label`),j=E.length<2&&!ue();A.hidden!==j&&(A.hidden=j)}return f.addEventListener(`change`,()=>{r(t.store.state)?.selectVideoRendition(f.value)},{signal:l}),p.addEventListener(`change`,()=>{v=!0,S(p.value)},{signal:l}),b=!0,i.addEventListener(`loadedmetadata`,C,{signal:l}),C(),t.store.subscribe(C)}var me=[`auto`,`16:9`,`4:3`,`21:9`],he={auto:`Auto`,"16:9":`16:9`,"4:3":`4:3`,"21:9":`21:9`};function ge(e){return typeof e==`string`&&me.includes(e)}function _e(e,t,n,r){n.replaceChildren(...me.map(e=>new Option(he[e],e)),new Option(`Stretch`,`fill`),new Option(`Fill screen`,`cover`));let i=()=>{let r=n.value||`auto`;if(t.dataset.aspectRatio=r,r===`auto`){e.style.cssText=``;return}let i=t.clientWidth,a=t.clientHeight;if(!i||!a)return;let o=i,s=a;if(ge(r)){let[e,t]=r.split(`:`).map(Number),n=e/t;i/a>n?o=a*n:s=i/n}let c=(t,n)=>e.style.setProperty(t,n,`important`);c(`position`,`absolute`),c(`inset`,`auto`),c(`left`,`50%`),c(`top`,`50%`),c(`width`,`${o}px`),c(`height`,`${s}px`),c(`transform`,`translate(-50%, -50%)`),c(`object-fit`,r===`cover`?`cover`:r===`fill`||ge(r)?`fill`:`contain`)},a=new ResizeObserver(i);a.observe(t),r.addEventListener(`abort`,()=>a.disconnect(),{once:!0}),n.addEventListener(`change`,i,{signal:r}),i()}function ve(t,n,r,i,a){let{timestamp:o,...s}=r.route,c={...s,episode:i.episodeNumber},l=`/s?k=${e(c)}${c.autostart?`&autostart=1`:``}`;t.parent===t?t.location.assign(l):n.dispatchEvent(new CustomEvent(`kowaii:navigate`,{detail:{direction:a,episode:i,route:c,url:l}}))}function ye(e,t){let n=e.querySelector(`[data-episode-title-clip]`),r=n.querySelector(`[data-episode-title]`),i=()=>{let t=Math.max(0,r.scrollWidth-n.clientWidth),i=e.hasAttribute(`data-visible`)&&n.clientWidth>0&&t>1;n.toggleAttribute(`data-overflow`,i),i?(n.style.setProperty(`--episode-title-offset`,`${-t}px`),n.style.setProperty(`--episode-title-duration`,`${Math.max(6,t/24*2+2)}s`)):(n.style.removeProperty(`--episode-title-offset`),n.style.removeProperty(`--episode-title-duration`))},a=new ResizeObserver(i);a.observe(n),a.observe(r);let o=new MutationObserver(i);o.observe(e,{attributes:!0,attributeFilter:[`data-visible`]});let s=new MutationObserver(()=>{n.removeAttribute(`data-overflow`),n.offsetWidth,i()});s.observe(r,{childList:!0,characterData:!0,subtree:!0}),i();let c=()=>{a.disconnect(),o.disconnect(),s.disconnect(),n.removeAttribute(`data-overflow`),n.style.removeProperty(`--episode-title-offset`),n.style.removeProperty(`--episode-title-duration`)};return t.addEventListener(`abort`,c,{once:!0}),c}function be(e,t,n,r,i){let a=e.querySelector(`[data-control="previous-episode"]`),o=e.querySelector(`[data-control="next-episode"]`),s=e.querySelector(`[data-episode-preview]`),c=ye(s,i),l=(e,t)=>{r&&ve(window,n,r,e,t)};e.querySelector(`[data-control="auto-next-toggle"]`).disabled=!r?.next,t.addEventListener(`ended`,()=>{e.querySelector(`[data-control="auto-next"]`).value===`on`&&r?.next&&ve(window,n,{...r,route:{...r.route,autostart:!0}},r.next,`next`)},{signal:i});let u=(t,n,c)=>{if(!r||!n)return;t.disabled=!1;let u=n.title||`Episode ${n.episodeNumber}`,d=`${c===`next`?`Next`:`Previous`} episode: ${u}`;t.setAttribute(`aria-label`,d),t.title=d,t.addEventListener(`click`,()=>l(n,c),{signal:i});let f=()=>{s.querySelector(`[data-episode-direction]`).textContent=`${c.toUpperCase()} EPISODE`,s.querySelector(`[data-episode-shortcut]`).textContent=`SHIFT + ${c===`next`?`N`:`P`}`,s.querySelector(`[data-episode-title]`).textContent=`Episode ${n.episodeNumber} · ${u}`;let r=s.querySelector(`img`);r.hidden=!n.image,n.image&&r.src!==n.image&&(r.src=n.image);let i=e.querySelector(`.media-time-controls`).getBoundingClientRect(),a=t.getBoundingClientRect(),o=s.getBoundingClientRect().width||200,l=a.left+a.width/2-i.left,d=o/2+4,f=i.width-o/2-4;s.style.left=`${f<d?i.width/2:Math.max(d,Math.min(f,l))}px`,s.dataset.visible=``,s.setAttribute(`aria-hidden`,`false`)},p=()=>{queueMicrotask(()=>{a.matches(`:hover, :focus-visible`)||o.matches(`:hover, :focus-visible`)||(delete s.dataset.visible,s.setAttribute(`aria-hidden`,`true`))})};t.addEventListener(`pointerenter`,f,{signal:i}),t.addEventListener(`pointerleave`,p,{signal:i}),t.addEventListener(`focus`,f,{signal:i}),t.addEventListener(`blur`,p,{signal:i})};return u(a,r?.previous,`previous`),u(o,r?.next,`next`),r&&window.addEventListener(`keydown`,e=>{if(!e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;let t=e.target;if(t instanceof HTMLElement&&t.closest(`input, textarea, select, [contenteditable="true"]`))return;let n=e.key.toLowerCase()===`n`?r.next:e.key.toLowerCase()===`p`?r.previous:null;n&&(e.preventDefault(),l(n,e.key.toLowerCase()===`n`?`next`:`previous`))},{signal:i}),c}var xe=`https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1`;function Se(){let e=globalThis;return!!e.chrome?.cast?.isAvailable&&typeof e.cast?.framework?.CastContext?.getInstance==`function`}var Ce;function we(e=12e3){return Se()?Promise.resolve():Ce||(Ce=new Promise((t,n)=>{let r=globalThis,i=r.__onGCastApiAvailable,a=!1,o=[...document.scripts].find(e=>e.src===`https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1`&&e.dataset.castFailed!==`true`),s=!o;o??=document.createElement(`script`);let c=o,l=e=>{a||(a=!0,clearInterval(p),clearTimeout(m),c.removeEventListener(`error`,d),r.__onGCastApiAvailable===f&&(i?r.__onGCastApiAvailable=i:delete r.__onGCastApiAvailable),e?(c.dataset.castFailed=`true`,n(e)):t())},u=()=>{Se()&&l()},d=()=>l(Error(`Google Cast SDK could not load. Check whether gstatic.com is blocked.`)),f=e=>{try{i?.(e)}catch(e){console.error(`Existing Google Cast callback failed`,e)}e?u():l(Error(`Google Cast is unavailable in this browser.`))};r.__onGCastApiAvailable=f;let p=setInterval(u,100),m=setTimeout(()=>l(Error(`Google Cast did not initialize. Check browser Cast support or blocked SDK requests.`)),e);c.addEventListener(`error`,d,{once:!0}),s&&(c.src=xe,c.async=!0,document.head.append(c)),u()}),Ce=Ce.finally(()=>{Ce=void 0}),Ce)}function Te({player:e,button:t,supported:r,signal:i,state:a,subscribe:o,notify:s,loadSdk:c=we}){let l=``,u,d=!1,f=!1,p=!1,m,h=()=>{if(p||i.aborted)return;let e=a();t.dataset.castState=e.remotePlaybackState,t.dataset.availability=e.remotePlaybackAvailability,t.disabled=f,t.setAttribute(`aria-busy`,String(f)),t.setAttribute(`aria-label`,e.remotePlaybackState===`connected`?`Stop casting`:e.remotePlaybackState===`connecting`?`Connecting to Chromecast`:t.dataset.castSdk===`error`?`Retry Google Cast`:`Cast`)},g=e=>{l=e,u&&u.setAttribute(`src`,l)},_=()=>m||(t.dataset.castSdk=`loading`,m=c().then(async()=>{p||i.aborted||(await n(()=>import(`./google-cast-W5HPtt7-.js`),__vite__mapDeps([0,1,2,3,4])),!(p||i.aborted)&&(u=document.createElement(`google-cast`),u.setAttribute(`receiver`,`CC1AD845`),u.setAttribute(`content-type`,`application/vnd.apple.mpegurl`),l&&u.setAttribute(`src`,l),e.append(u),await Promise.resolve(),p||i.aborted?u.remove():(d=!0,t.dataset.castSdk=`ready`,h())))}).catch(e=>{throw!p&&!i.aborted&&(t.dataset.castSdk=`error`,h()),e}).finally(()=>{m=void 0}),m),v=async()=>{if(!(f||p||i.aborted)){if(!d)try{await _(),!i.aborted&&!p&&s(`Cast is ready. Tap Cast again to choose a device.`)}catch(e){console.warn(`Google Cast initialization failed`,e),!i.aborted&&!p&&s(`Google Cast is unavailable. Please try again.`)}else if(!l)s(`Wait for the stream to load before casting.`);else{f=!0,h();try{await a().promptRemotePlayback()}catch(e){let t=e instanceof Error?e.message:String(e);!i.aborted&&!p&&!/cancel/i.test(t)&&(console.error(`Google Cast request failed`,e),s(/not.?found|no.?devices|receiver.?unavailable/i.test(t)?`No Cast device found. Check that Chromecast is on the same network.`:`Could not start Cast. Check browser Cast support and device connectivity.`))}finally{f=!1,h()}}}},y=()=>{};if(r){t.addEventListener(`click`,()=>{v()},{signal:i}),y=o(h),h();let e=()=>{d||i.aborted||p||_().catch(e=>{!i.aborted&&!p&&console.warn(`Google Cast SDK unavailable`,e)})};for(let n of[`pointerenter`,`focus`,`pointerdown`])t.addEventListener(n,e,{signal:i})}return{setSource:g,destroy(){p=!0,y(),u?.remove()}}}var Ee=`(max-width: 650px), (pointer: coarse) and (max-width: 1024px) and (max-height: 600px)`;function De(e,t){let n=e.querySelector(`media-container`),r=e.querySelector(`[data-mobile-tools]`),i=e.querySelector(`[data-mobile-status]`),a=e.querySelector(`[data-mobile-actions]`),o=[...e.querySelectorAll(`media-gesture[type="tap"][pointer="mouse"]`)].map(e=>({element:e,action:e.getAttribute(`action`)})),s=[e.querySelector(`.media-volume-inline`),e.querySelector(`[data-control="captions"]`),e.querySelector(`.vc-settings`)].map(e=>{let t=document.createComment(`desktop control position`);return e.before(t),{element:e,marker:t}}),c=e.querySelector(`[data-mobile-center]`),l=[e.querySelector(`media-seek-button[seconds="-10"]`),e.querySelector(`.media-button--play`),e.querySelector(`media-seek-button[seconds="10"]`)].flatMap(e=>{if(!e)return[];let t=document.createComment(`desktop playback control position`);return e.before(t),[{element:e,marker:t}]}),u=window.matchMedia(Ee),d=[[e.querySelector(`[data-control="time-display"]`),i],[e.querySelector(`media-fullscreen-button`),i],[e.querySelector(`.vc-remote-playback`),a],[e.querySelector(`media-pip-button`),a]].map(([e,t])=>{let n=document.createComment(`desktop landscape control position`);return e.before(n),{element:e,slot:t,marker:n}}),f=()=>{if(!c)return;let e=window.screen,t=navigator.maxTouchPoints>0&&(e.orientation?.type?e.orientation.type.startsWith(`portrait`):e.height>e.width),i=navigator.maxTouchPoints===0&&n.clientWidth>0&&n.clientWidth<=650,a=u.matches&&(n.clientHeight>n.clientWidth||t||i);n.toggleAttribute(`data-mobile-portrait`,a);let f=u.matches&&!a;for(let{element:e,action:t}of o){let r=u.matches||n.hasAttribute(`data-ios`)?`toggleControls`:t;e.getAttribute(`action`)!==r&&e.setAttribute(`action`,r)}for(let{element:e,marker:t}of s)u.matches&&(a||!e.matches(`.media-volume-inline`))?e.parentElement!==r&&r.append(e):e.previousSibling!==t&&t.after(e);s.filter(({element:e})=>e.parentElement===r).forEach(({element:e},t)=>{r.children[t+1]!==e&&r.insertBefore(e,r.children[t+1]??null)});for(let{element:e,marker:t,slot:n}of d)f?e.parentElement!==n&&n.append(e):e.previousSibling!==t&&t.after(e);for(let{element:e,marker:t}of l)u.matches?e.parentElement!==c&&c.append(e):e.previousSibling!==t&&t.after(e)},p=()=>{n.toggleAttribute(`data-mobile-layout`,u.matches),f()};u.addEventListener(`change`,p,{signal:t});let m=new ResizeObserver(f);return m.observe(n),window.addEventListener(`resize`,f,{signal:t}),window.screen.orientation?.addEventListener(`change`,f,{signal:t}),p(),()=>{u.removeEventListener(`change`,p),m.disconnect();for(let{element:e,marker:t}of[...s,...l,...d])t.after(e),t.remove();n.removeAttribute(`data-mobile-layout`),n.removeAttribute(`data-mobile-portrait`);for(let{element:e,action:t}of o)e.setAttribute(`action`,t)}}function Oe(e,t){let n=e.querySelector(`media-container`),r=e.querySelector(`.media-volume-inline`),i=r.querySelector(`media-mute-button`),a=r.querySelector(`.media-volume-inline__reveal`),o=r.querySelector(`media-volume-slider`),s=i.getAttribute(`label`),c=!1,l=!1,u=!1,d=!1,f=e=>{u=c&&e,r.toggleAttribute(`data-vol-open`,u),a.inert=c&&!u,c&&i.setAttribute(`aria-expanded`,String(u)),u&&!n.hasAttribute(`data-interactive`)?(n.setAttribute(`data-interactive`,``),d=!0):!u&&d&&(n.removeAttribute(`data-interactive`),d=!1)},p=()=>{let e=n.hasAttribute(`data-mobile-layout`),t=e&&n.hasAttribute(`data-mobile-portrait`);(c!==e||l!==t)&&(c=e,l=t,o.setAttribute(`orientation`,l?`vertical`:`horizontal`),c?(i.setAttribute(`label`,`Volume`),l?i.setAttribute(`aria-haspopup`,`true`):i.removeAttribute(`aria-haspopup`)):(s===null?i.removeAttribute(`label`):i.setAttribute(`label`,s),i.removeAttribute(`aria-haspopup`),i.removeAttribute(`aria-expanded`)),f(!1))};r.addEventListener(`click`,e=>{c&&i.contains(e.target)&&(e.preventDefault(),e.stopImmediatePropagation(),f(!u))},{capture:!0,signal:t});for(let e of[`keydown`,`keyup`])r.addEventListener(e,t=>{c&&i.contains(t.target)&&[`Enter`,` `].includes(t.key)&&(t.preventDefault(),t.stopImmediatePropagation(),e===`keydown`&&!t.repeat&&f(!u))},{capture:!0,signal:t});document.addEventListener(`click`,e=>{u&&!r.contains(e.target)&&f(!1)},{signal:t}),document.addEventListener(`keydown`,e=>{u&&e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),f(!1),i.focus())},{signal:t});let m=new MutationObserver(p);return m.observe(n,{attributes:!0,attributeFilter:[`data-mobile-layout`,`data-mobile-portrait`]}),p(),()=>{m.disconnect(),f(!1),a.inert=!1}}async function ke(e,t,n,r){r.throwIfAborted();let i=new URL(e,t);if(n!==null||i.origin===new URL(t).origin||!/^https?:$/.test(i.protocol))return e;let a=await fetch(i.href,{signal:r});if(!a.ok)throw Error(`Text track download failed`);let o=await a.blob();r.throwIfAborted();let s=URL.createObjectURL(new Blob([o],{type:`text/vtt`}));return r.addEventListener(`abort`,()=>URL.revokeObjectURL(s),{once:!0}),s}function Ae(e,t){let n=[],r=new Map;return e.forEach((e,i)=>{if(/chapter|storyboard|thumbnail|metadata/i.test(`${e.kind??``} ${e.label??``}`))return;let a=e.label??`Subtitle ${i+1}`,o=encodeURIComponent(a.trim().toLowerCase()),s=r.get(o)??0;r.set(o,s+1);let c=(t,r)=>n.push({id:`${t}:${o}:${s}`,format:t,url:r,label:a,trackIndex:i,default:e.default}),l=!!e.url&&/\.(ass|ssa)(?:[?#]|$)/i.test(e.url);!t&&l&&c(`ass`,e.url);let u=e.vttUrl||(l?null:e.url);u&&c(`vtt`,u)}),n}function je(e,t){if(t===`-1`)return`-1`;let n=e.find(e=>e.id===t);if(n)return n.id;if(t?.startsWith(`ass:`)){let n=e.find(e=>e.id===t.replace(/^ass:/,`vtt:`));if(n)return n.id}if(t&&/^\d+$/.test(t)){let n=e.find(e=>e.trackIndex===Number(t));if(n)return n.id}return e.find(e=>e.default)?.id??`-1`}function Me(e,t){if(!(t.format!==`ass`||t.local))return e.find(e=>e.format===`vtt`&&!e.local&&e.trackIndex===t.trackIndex)}function Ne(e,t){for(let n of e.querySelectorAll(`button[data-toggle-select]`)){let r=e.querySelector(`select[data-control="${n.dataset.toggleSelect}"]`),i=()=>n.setAttribute(`aria-checked`,String(r.value===`on`));n.addEventListener(`click`,()=>{r.value=r.value===`on`?`off`:`on`,r.dispatchEvent(new Event(`change`,{bubbles:!0}))},{signal:t}),r.addEventListener(`change`,i,{signal:t}),i()}}function Pe(e,t,n){let r=n.coords?.x??0,i=n.coords?.y??0,a=n.width??t.naturalWidth,o=n.height??t.naturalHeight;if(a<=0||o<=0||r<0||i<0||r+a>t.naturalWidth||i+o>t.naturalHeight)throw Error(`Invalid storyboard crop`);let s=Math.min(e.canvas.width/a,e.canvas.height/o),c=a*s,l=o*s;e.fillStyle=`#000`,e.fillRect(0,0,e.canvas.width,e.canvas.height),e.imageSmoothingEnabled=!0,e.imageSmoothingQuality=`high`,e.drawImage(t,r,i,a,o,(e.canvas.width-c)/2,(e.canvas.height-l)/2,c,l)}function Fe(e){let t=new Map,n=new WeakMap,r=new Map,i=!1;function a(n){let r=t.get(n);return r||(r=new Promise((t,r)=>{let i=e.createElement(`img`);i.decoding=`async`,i.onload=()=>t(i),i.onerror=()=>r(Error(`Storyboard image unavailable`)),i.src=n}),t.set(n,r),t.size>16&&t.delete(t.keys().next().value)),r}let o=async(t,o)=>{if(i)return;r.set(t,o);let s=(n.get(t)??0)+1;n.set(t,s);try{let r=await a(o.url);if(i||n.get(t)!==s)return;let c=t.getBoundingClientRect();if(c.width<=0||c.height<=0)return;let l=Math.min(e.defaultView?.devicePixelRatio||1,2),u=Math.max(1,Math.round(c.width*l)),d=Math.max(1,Math.round(c.height*l));(t.width!==u||t.height!==d)&&(t.width=u,t.height=d);let f=t.getContext(`2d`,{alpha:!1});if(!f)return;Pe(f,r,o),t.removeAttribute(`data-error`)}catch{!i&&n.get(t)===s&&t.setAttribute(`data-error`,``)}},s=new ResizeObserver(e=>{for(let t of e){let e=t.target,n=r.get(e);n&&o(e,n)}});return{observe(e){s.observe(e)},draw:o,destroy(){i=!0,s.disconnect(),t.clear(),r.clear()}}}function Ie({video:e,surface:t,storyboard:n,signal:r}){let a=t.querySelector(`media-time-slider`),o=a.closest(`.media-time-controls`),s=o.closest(`.media-controls`),c=a.querySelector(`[data-precise-seek-hint]`),l=a.querySelector(`.vc-preview__frame`),u=a.querySelector(`.vc-storyboard-canvas`),d=Fe(t.ownerDocument);u&&d.observe(u);let f=document.createElement(`div`);f.className=`vc-precise-preview`,f.hidden=!0,f.setAttribute(`aria-hidden`,`true`);let p=c.cloneNode(!0);p.hidden=!1;let m=document.createElement(`div`);m.className=`vc-preview__frame`;let h=document.createElement(`canvas`);h.className=`vc-storyboard-canvas`,d.observe(h),m.append(h);let g=document.createElement(`div`);g.className=`vc-preview__meta`,f.append(p,m,g);let _=document.createElement(`div`);_.className=`vc-precise-strip`,_.hidden=!0,_.setAttribute(`aria-hidden`,`true`);let v=document.createElement(`div`);v.className=`vc-precise-strip__frames`;let y=[],b=()=>{let e=s.getBoundingClientRect().top+o.offsetTop+a.offsetTop+a.offsetHeight/2,n=Math.min(24,Math.max(12,t.clientHeight*.04)),r=Math.max(1,Math.min(90,t.getBoundingClientRect().bottom-e+n-10));return s.style.setProperty(`--fine-rise`,`${n}px`),s.style.setProperty(`--fine-strip-height`,`${r}px`),s.style.setProperty(`--fine-frame-width`,`${r*16/9}px`),r*16/9+2},x=()=>{let e=b(),n=Math.ceil((_.getBoundingClientRect().width||t.clientWidth)/e)*2+5,r=n%2==0?n+1:n;for(;y.length<r;){let e=document.createElement(`div`);e.className=`vc-precise-strip__frame`;let t=document.createElement(`canvas`);t.className=`vc-storyboard-canvas`,e.append(t),d.observe(t),v.append(e),y.push(t)}},S=document.createElement(`span`);S.className=`vc-precise-strip__marker`,_.append(v,S),o.append(f,_);let C=[],w,T=new WeakSet,E=t=>Math.max(0,Math.min(e.duration,t)),D=e=>{let t=0,n=C.length-1;for(;t<n;){let r=Math.ceil((t+n)/2);C[r].startTime<=e?t=r:n=r-1}return t},O=()=>{let e=n.track.cues;C=e?i(Array.from(e),n.dataset.sourceUrl??n.src).filter(e=>Number.isFinite(e.startTime)&&/^https?:\/\//.test(e.url)).sort((e,t)=>e.startTime-t.startTime):[],c.hidden=C.length===0,l&&(l.hidden=C.length===0),C[0]?.width&&o.style.setProperty(`--storyboard-frame-width`,`${C[0].width}px`)},k=t=>{let n=a.getBoundingClientRect();return E((t-n.left)/Math.max(1,n.width)*e.duration)},A=()=>{if(!w)return;if(a.toggleAttribute(`data-precise-seeking`,w.precise),f.hidden=!w.precise,_.hidden=!w.precise,!w.precise){s.style.removeProperty(`--fine-reveal`);return}let t=w.time,n=C[D(t)];s.style.setProperty(`--fine-reveal`,String(w.precise?Math.max(.15,Math.min(1,(w.lift-20)/60)):0)),p.hidden=w.precise&&w.lift>=80,d.draw(h,n),g.textContent=`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,`0`)}`,p.textContent=`⌃ Pull up for precise seeking`;let r=o.getBoundingClientRect(),i=f.getBoundingClientRect().width||144,c=t/e.duration*r.width;if(f.style.left=`${Math.max(i/2,Math.min(r.width-i/2,c))}px`,w.precise){x();let e=r.left+c-_.getBoundingClientRect().left;v.style.left=S.style.left=`${e}px`;let i=D(t),a=Math.floor(y.length/2);y.forEach((e,t)=>{d.draw(e,C[Math.max(0,Math.min(C.length-1,i+t-a))])});let o=(y[0].parentElement.getBoundingClientRect().width||80)+2,s=Math.max(.1,(n.endTime??n.startTime+5)-n.startTime);v.style.transform=`translateX(calc(-50% - ${(t-n.startTime-s/2)/s*o}px))`}},j=()=>{w&&(w=void 0,f.hidden=!0,_.hidden=!0,a.removeAttribute(`data-seek-scrubbing`),a.removeAttribute(`data-precise-seeking`),s.style.removeProperty(`--fine-reveal`),s.style.removeProperty(`--fine-strip-height`),s.style.removeProperty(`--fine-frame-width`),s.style.removeProperty(`--fine-rise`))},M=(n,r,i=n.type)=>{if(!w)return;let o=t.ownerDocument.defaultView.PointerEvent,s=new o(i,{bubbles:!0,cancelable:!0,composed:!0,pointerId:n.pointerId,pointerType:n.pointerType,isPrimary:n.isPrimary,button:n.button,buttons:n.buttons,clientY:n.clientY,clientX:w.rect.left+E(r)/e.duration*w.rect.width});T.add(s),n.preventDefault(),n.stopImmediatePropagation(),a.dispatchEvent(s)},N=e=>{if(!C.length||!u||!Number.isFinite(e))return;let t=C[D(e)];l&&t.width&&t.height&&(l.style.aspectRatio=`${t.width} / ${t.height}`),d.draw(u,t)};a.addEventListener(`pointerdown`,t=>{if(w&&t.pointerId!==w.id){t.preventDefault(),t.stopImmediatePropagation();return}if(w||t.button!==0||!t.isPrimary||!C.length||!Number.isFinite(e.duration)||e.duration<=0||a.hasAttribute(`disabled`)||a.getAttribute(`aria-disabled`)===`true`)return;let n=k(t.clientX);w={id:t.pointerId,y:t.clientY,time:n,precise:!1,originalTime:e.currentTime,rect:a.getBoundingClientRect(),anchorX:t.clientX,anchorTime:n,secondsPerPixel:0,lift:0},a.setAttribute(`data-seek-scrubbing`,``),N(n)},{capture:!0,signal:r}),a.addEventListener(`pointermove`,t=>{if(!T.has(t)){if(!w)Number.isFinite(e.duration)&&e.duration>0&&N(k(t.clientX));else if(t.pointerId!==w.id)t.stopImmediatePropagation();else{if(w.lift=w.y-t.clientY,!w.precise&&w.y-t.clientY>=36){w.precise=!0,w.anchorX=t.clientX,w.anchorTime=w.time;let n=C[D(w.time)];w.secondsPerPixel=Math.min(Math.max(.1,(n.endTime??n.startTime+5)-n.startTime)/b(),e.duration/Math.max(1,a.getBoundingClientRect().width)/4)}else w.precise&&w.y-t.clientY<16&&(w.precise=!1);w.time=w.precise?E(w.anchorTime+(t.clientX-w.anchorX)*w.secondsPerPixel):k(t.clientX),w.precise?M(t,w.time):N(w.time),A()}}},{capture:!0,signal:r}),a.addEventListener(`pointerup`,e=>{T.has(e)||w&&(e.pointerId===w.id?(w.precise&&M(e,w.anchorTime+(e.clientX-w.anchorX)*w.secondsPerPixel),j()):e.stopImmediatePropagation())},{capture:!0,signal:r});for(let e of[`pointercancel`,`lostpointercapture`])a.addEventListener(e,t=>{w&&t.pointerId===w.id&&(e===`pointercancel`&&M(t,w.originalTime,`pointerup`),j())},{signal:r});t.addEventListener(`keydown`,e=>{if(e.key!==`Escape`||!w)return;e.preventDefault(),e.stopImmediatePropagation();let n=t.ownerDocument.defaultView.PointerEvent,r=w.id,i=new n(`pointerup`,{pointerId:r,pointerType:`touch`,isPrimary:!0});M(i,w.originalTime),j();try{a.releasePointerCapture(r)}catch{}},{capture:!0,signal:r}),e.addEventListener(`emptied`,j,{signal:r}),n.addEventListener(`load`,O,{signal:r}),n.addEventListener(`error`,()=>{C=[],c.hidden=!0,l&&(l.hidden=!0),j()},{signal:r});let P=new ResizeObserver(A);return P.observe(t),O(),()=>{j(),P.disconnect(),d.destroy(),c.hidden=!0,o.style.removeProperty(`--storyboard-frame-width`),f.remove(),_.remove()}}function Le(e,t){if(!Number.isFinite(e)||e<=0)return[];let n=[...new Set([0,e,...t.filter(e=>Number.isFinite(e.start)&&Number.isFinite(e.end)&&e.end>e.start).flatMap(t=>[Math.max(0,Math.min(e,t.start)),Math.max(0,Math.min(e,t.end))])])].sort((e,t)=>e-t);return n.slice(0,-1).map((t,r)=>{let i=(n[r+1]-t)/e*100;return{start:t/e*100,span:i,scale:100/i}})}function Re(e,t,n,r){let i=t.querySelector(`.vc-segment__track`),a=``,o=()=>{let t=Le(e.duration,n),r=i.getBoundingClientRect().width,o=``;if(t.length>1&&r>0){let e=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r} 5" preserveAspectRatio="none" fill="white">${t.map((e,n)=>{let i=e.span/100*r,a=n===t.length-1?0:Math.min(2,i/2);return`<rect x="${Number((e.start/100*r).toFixed(4))}" width="${Number(Math.max(0,i-a).toFixed(4))}" height="5" rx="2"/>`}).join(``)}</svg>`;o=`url("data:image/svg+xml,${encodeURIComponent(e)}")`}o!==a&&(a=o,o?i.style.setProperty(`--chapter-mask`,o):i.style.removeProperty(`--chapter-mask`))};for(let t of[`loadedmetadata`,`durationchange`,`emptied`])e.addEventListener(t,o,{signal:r});let s=new ResizeObserver(o);return s.observe(i),o(),()=>{s.disconnect(),i.style.removeProperty(`--chapter-mask`)}}function ze(e){return e.filter(e=>/^(Opening|Ending)$/i.test(e.title)&&Number.isFinite(e.start)&&Number.isFinite(e.end)&&e.start>=0&&e.end>e.start)}function Be(e,t,n){if(!Number.isFinite(t))return;let r=e.find(e=>t>=e.start&&t<e.end);if(!r)return;let i=Number.isFinite(n)?Math.min(r.end,n):r.end;return i>t?{...r,end:i}:void 0}function Ve({video:e,selector:t,chapters:n,signal:r,seek:i,notify:a}){let o,s=()=>{if(r.aborted||t.value!==`on`||e.paused||e.seeking||e.readyState<2)return;let s=Be(ze(n),e.currentTime,e.duration);if(!s){o=void 0;return}let c=s.end;c<=e.currentTime||o===c||(o=c,i(c),a(s.title.toLowerCase()===`opening`?`Skipped intro`:`Skipped outro`))};e.addEventListener(`timeupdate`,s,{signal:r}),e.addEventListener(`playing`,s,{signal:r}),e.addEventListener(`seeked`,()=>{o=void 0,s()},{signal:r}),t.addEventListener(`change`,()=>{o=void 0,s()},{signal:r})}function He({video:e,button:t,chapters:n,signal:r,seek:i,notify:a}){let o=t.querySelector(`[data-skip-label]`),s,c=()=>{let i=Be(ze(n),e.currentTime,e.duration);if(i||(s=void 0),t.hidden=!(!r.aborted&&e.readyState>=1&&!e.ended&&i&&s!==i.end),i){let e=i.title.toLowerCase()===`opening`;o.textContent=e?`Skip intro`:`Skip outro`,t.setAttribute(`aria-label`,o.textContent)}};t.addEventListener(`click`,o=>{if(o.stopPropagation(),r.aborted||e.readyState<1||e.seeking)return;let l=Be(ze(n),e.currentTime,e.duration);!l||s===l.end?c():(s=l.end,t.hidden=!0,i(l.end),a(l.title.toLowerCase()===`opening`?`Skipped intro`:`Skipped outro`))},{signal:r});for(let t of[`loadedmetadata`,`durationchange`,`timeupdate`,`seeking`,`playing`,`pause`,`ended`,`emptied`])e.addEventListener(t,c,{signal:r});e.addEventListener(`seeked`,()=>{s=void 0,c()},{signal:r}),r.addEventListener(`abort`,()=>{t.hidden=!0},{once:!0}),c()}var Ue={playback:`Won’t play`,buffering:`Buffering`,"wrong-episode":`Wrong episode`,subtitles:`Subtitles`,audio:`Audio`,quality:`Quality`,other:`Other`},We={minor:{label:`Minor`,color:6333946},annoying:{label:`Annoying`,color:16498468},unwatchable:{label:`Can’t watch`,color:16281969}},Ge=Object.entries(Ue).map(([e,t])=>({value:e,label:t})),Ke=Object.entries(We).map(([e,t])=>({value:e,label:t.label}));function qe(){return{issue:null,severity:`annoying`,description:``,attachDetails:!0,showDetails:!1}}function Je(e,t){let n=e.description.trim();return!e.issue||n.length<3||n.length>2e3?null:{issue:e.issue,severity:e.severity,description:n,...e.attachDetails?{playbackDetails:t()}:{}}}function Ye(e){if(!Number.isFinite(e))return`—`;let t=Math.max(0,Math.floor(e));return`${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)}`}function Xe(e){for(let[t,n]of[[/Edg(?:A|iOS)?\/([\d.]+)/,`Edge`],[/OPR\/([\d.]+)/,`Opera`],[/(?:Chrome|CriOS)\/([\d.]+)/,`Chrome`],[/(?:Firefox|FxiOS)\/([\d.]+)/,`Firefox`],[/Version\/([\d.]+).*Safari/,`Safari`]]){let r=e.match(t);if(r)return`${n} ${r[1].split(`.`)[0]}`}return`Unknown`}function Ze(e){return/iPhone|iPad|iPod/.test(e)||/Macintosh/.test(e)&&navigator.maxTouchPoints>1?`iOS / iPadOS`:/Android/.test(e)?`Android`:/Windows/.test(e)?`Windows`:/Macintosh|Mac OS X/.test(e)?`macOS`:/Linux/.test(e)?`Linux`:`Unknown`}function Qe(e,t,n={}){let r=e=>Number.isFinite(e)?Math.round(e*100)/100:null,i=e=>t.querySelector(`select[data-control="${e}"]`)?.selectedOptions[0]?.textContent??`—`,a=t.querySelector(`media-container`),o=t.querySelector(`[data-control="subtitles"]`),s=0;for(let t=0;t<e.buffered.length;t++)if(e.buffered.start(t)<=e.currentTime&&e.buffered.end(t)>=e.currentTime){s=e.buffered.end(t)-e.currentTime;break}let c=e.getVideoPlaybackQuality?.(),l=n.stream?.(),u=navigator.connection,d=t.ownerDocument.defaultView?.screen,f=e.getBoundingClientRect(),p=e.webkitPresentationMode,m=n.episode;return{episode:m?`${m.title} · E${m.number}`:t.ownerDocument.title||`—`,episodeId:m?.episodeId??null,externalId:m?.externalId??null,server:m?.server??null,language:m?.language??navigator.language,time:`${Ye(e.currentTime)} / ${Ye(e.duration)}`,paused:e.paused,resolution:e.videoWidth?`${e.videoWidth}×${e.videoHeight}`:`—`,bufferedAhead:`${r(s)??0} s`,engine:l?.engine??`HTML video`,rate:`${r(e.playbackRate)??1}×`,audio:e.muted?`Muted`:`${Math.round(e.volume*100)}%`,audioTrack:i(`audio`),subtitles:i(`subtitles`),subtitleFormat:o?.dataset.subtitleFormat??`off`,subtitleDelay:`${t.querySelector(`[data-control="subtitle-delay"]`)?.value||`0`} s`,readyState:e.readyState,networkState:e.networkState,quality:i(`quality`),inlinePlayback:e.playsInline,nativeControls:e.controls,presentation:p??`unknown`,videoBox:`${Math.round(f.width)}×${Math.round(f.height)}`,inlineRenderer:a?.dataset.inlineRenderer??`video`,controlsVisible:t.querySelector(`.vc-controls-provider`)?.hasAttribute(`data-visible`)??!1,customCues:a?.hasAttribute(`data-custom-cues`)??!1,bitrate:l?.bitrate?`${(l.bitrate/1e6).toFixed(2)} Mbps`:`—`,stalls:n.stalls??0,watchedFor:`${r(n.watchedFor??0)} s`,device:Ze(navigator.userAgent),browser:Xe(navigator.userAgent),screen:d?`${d.width}×${d.height}@${t.ownerDocument.defaultView?.devicePixelRatio||1}`:`—`,fullscreen:!!t.ownerDocument.fullscreenElement||!!e.webkitDisplayingFullscreen,theater:a?.hasAttribute(`data-theater`)??!1,player:`Kowaii / Video.js 10.1.0`,connection:u&&[u.effectiveType,u.downlink===void 0?``:`${u.downlink} Mbps`].filter(Boolean).join(` / `)||`—`,browserLanguage:navigator.language,anime4k:i(`anime4k`),frames:c?`${c.droppedVideoFrames} / ${c.totalVideoFrames} dropped`:`—`,errorCode:e.error?.code??null}}function $e(e,t,n,r={}){let i=0,a=0,o,s=!1,c=!1,l=()=>{o!==void 0&&(a+=Math.max(0,performance.now()-o)/1e3),o=void 0};e.addEventListener(`playing`,()=>{s=!0,c=!1,o===void 0&&(o=performance.now())},{signal:n}),e.addEventListener(`waiting`,()=>{s&&!c&&!e.paused&&!e.seeking&&(i++,c=!0),l()},{signal:n});for(let t of[`pause`,`ended`,`seeking`,`emptied`,`error`])e.addEventListener(t,()=>{l(),c=!1},{signal:n});return n.addEventListener(`abort`,l,{once:!0}),()=>Qe(e,t,{...r,stalls:i,watchedFor:a+(o===void 0?0:Math.max(0,performance.now()-o)/1e3)})}var et={"mode-c":{label:`Sharpen`,hint:`Light, WebGPU`},"mode-b":{label:`Fast`,hint:`Cleaner lines`},"mode-a":{label:`Balanced`,hint:`Sharper lines`},"mode-ca":{label:`Restore`,hint:`Old / blurry anime`},"mode-aa":{label:`Quality`,hint:`Best, strong GPU`},"mode-bb":{label:`Soft quality`,hint:`Smoother lines`}},tt=Object.keys(et);function nt(e){return typeof e==`string`&&Object.hasOwn(et,e)}function rt(e){return Number.isFinite(e)?Math.max(50,Math.min(150,e)):100}function it(e){return{contrast:ot(e?.contrast,50,150,100),saturation:ot(e?.saturation,0,200,100),hue:ot(e?.hue,-180,180,0)}}function at(e,t){let n=it(t),r=rt(e);return r===100&&n.contrast===100&&n.saturation===100&&n.hue===0?`none`:`brightness(${r}%) contrast(${n.contrast}%) saturate(${n.saturation}%) hue-rotate(${n.hue}deg)`}function ot(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.max(t,Math.min(n,e)):r}var K=[`brightness`,`contrast`,`saturation`,`hue`],st={brightness:{min:50,max:150,default:100,step:1},contrast:{min:50,max:150,default:100,step:1},saturation:{min:0,max:200,default:100,step:1},hue:{min:-180,max:180,default:0,step:1}};function ct({video:e,surface:t,anime4k:r,filters:i,signal:a,notify:o,createRenderer:s=e=>n(async()=>{let{createAnime4KRenderer:e}=await import(`./anime4k-renderer-BxzajiTG.js`);return{createAnime4KRenderer:e}},__vite__mapDeps([5,6,7,8])).then(({createAnime4KRenderer:t})=>t(e))}){let c=p()?lt(e,t,r,a):()=>{},l=!!navigator.gpu&&typeof e.requestVideoFrameCallback==`function`;r.replaceChildren(new Option(`Off`,`off`),...tt.map(e=>new Option(et[e].label,e))),r.value=`off`,r.dataset.unavailable=l?``:`Anime4K requires WebGPU and video frame callbacks in a secure browser context.`;for(let e of[...r.options].slice(1))e.disabled=!l;let f=()=>{t.style.setProperty(`--video-filter`,at(Number(i.brightness.value),{contrast:Number(i.contrast.value),saturation:Number(i.saturation.value),hue:Number(i.hue.value)}))};for(let e of K){let t=i[e],n=st[e];t.replaceChildren(...Array.from({length:(n.max-n.min)/n.step+1},(t,r)=>{let i=n.min+r*n.step;return new Option(`${i}${e===`hue`?`°`:`%`}`,String(i))})),t.value=String(n.default),t.addEventListener(`change`,f,{signal:a})}i.brightness.addEventListener(`video-filters-reset`,()=>{for(let e of K)i[e].value=String(st[e].default);i.brightness.dispatchEvent(new Event(`change`,{bubbles:!0}))},{signal:a}),f();let m,h,g,_,v,y=0,b=``,x=``,S=``,C=0,w=0,T,E=!1,D=!1,O=()=>{y++,g?.abort(),g=void 0,_?.remove(),_=void 0},k=()=>{O(),h?.abort(),h=void 0,m?.stop(),m=void 0,v?.remove(),v=void 0,x=``,S=``,C=0,b=``},A=()=>D||!!document.pictureInPictureElement||!!e.webkitCurrentPlaybackTargetIsWireless||!!t.querySelector(`[data-control="cast"][data-cast-state="connected"], media-airplay-button[data-airplay-state="connected"]`),j=()=>{for(let t of[v,_])t&&(t.style.cssText=e.style.cssText)};async function M(){if(E||a.aborted)return;let n=r.value,i=A();if(r.dataset.suspended=String(i),!l||!nt(n)||i||!e.videoWidth||!e.videoHeight||e.readyState<2){k(),r.dataset.status=nt(n)&&!i?`Waiting for video…`:``;return}let c=w,f=u(e,n,c);if(j(),b===f.key){m?.render();return}O(),b=f.key;let p=y,T=new AbortController;g=T;let D=document.createElement(`canvas`);D.className=`vc-anime4k`,D.hidden=!0,D.setAttribute(`aria-hidden`,`true`),D.style.cssText=e.style.cssText,_=D,t.append(D),r.dataset.unavailable=``,r.dataset.status=m?`Updating Anime4K…`:`Starting Anime4K…`;let N,P=!1,F=()=>{P&&N&&p===y&&!T.signal.aborted&&(h?.abort(),m?.stop(),v?.remove(),h=T,m=N,v=D,x=n,S=f.key,C=c,g=void 0,_=void 0,D.hidden=!1,r.dataset.status=w?`Active · optimized for your device`:`Active`,N.render())},I=e=>{if(!(T.signal.aborted||E)){if(h===T)k(),r.value=`off`,o(`Anime4K could not continue. Original video restored.`);else if(p===y)O(),N?.stop(),b=S,w=C,r.value=x||`off`,o(`This Anime4K mode is unavailable. Your current picture was kept.`);else return;r.dataset.unavailable=e.message,r.dataset.status=m?`Active`:``,r.dispatchEvent(new Event(`change`,{bubbles:!0}))}};try{N=await s({video:e,canvas:D,preset:n,level:w,signal:T.signal,onFirstFrame:()=>{P=!0,F()},onSlow:()=>{h!==T||g||T.signal.aborted||(w<2?(w++,M()):(r.value=d(n),r.dispatchEvent(new Event(`change`,{bubbles:!0})),o(`Anime4K adjusted to keep playback smooth.`)))},onError:I}),T.signal.aborted||p!==y?N.stop():F()}catch(e){I(e instanceof Error?e:Error(`Anime4K initialization failed.`))}}let N=()=>{clearTimeout(T),T=setTimeout(()=>{M()},120)};r.addEventListener(`change`,()=>{r.value!==x&&(w=0),M()},{signal:a});for(let t of[`loadeddata`,`resize`,`seeked`,`enterpictureinpicture`,`leavepictureinpicture`,`webkitcurrentplaybacktargetiswirelesschanged`])e.addEventListener(t,()=>{M()},{signal:a});e.addEventListener(`emptied`,k,{signal:a}),e.addEventListener(`webkitbeginfullscreen`,()=>{D=!0,M()},{signal:a}),e.addEventListener(`webkitendfullscreen`,()=>{D=!1,M()},{signal:a});let P=new ResizeObserver(N);P.observe(t);let F=new MutationObserver(()=>{j(),N()});F.observe(e,{attributes:!0,attributeFilter:[`style`]});let I=new MutationObserver(()=>{M()});return I.observe(t,{subtree:!0,attributes:!0,attributeFilter:[`data-cast-state`,`data-airplay-state`]}),()=>{c(),E=!0,clearTimeout(T),k(),P.disconnect(),F.disconnect(),I.disconnect(),t.style.removeProperty(`--video-filter`)}}function lt(e,t,n,r){let i=e.ownerDocument,a=i.defaultView,o=i.createElement(`canvas`);o.className=`vc-ios-video`,o.hidden=!0,o.setAttribute(`aria-hidden`,`true`);let s=o.getContext(`2d`,{alpha:!1});if(!s)return()=>{};let c=e.closest(`hlsjs-video`);t.insertBefore(o,c?.nextSibling??null);let l,u=-1/0,d=!1,f=!1,p=()=>e.webkitPresentationMode,m=()=>!f&&!r.aborted&&!d&&p()!==`fullscreen`&&p()!==`picture-in-picture`&&i.pictureInPictureElement!==e&&n.value===`off`,h=()=>{l!==void 0&&a.cancelAnimationFrame(l),l=void 0},g=()=>{if(o.style.cssText=e.style.cssText,!e.videoWidth||!e.videoHeight)return;let t=e.getBoundingClientRect();if(!t.width||!t.height)return;let n=Math.max(1,Math.min(e.videoWidth,Math.ceil(t.width*Math.min(a.devicePixelRatio||1,2)))),r=Math.max(1,Math.round(n*e.videoHeight/e.videoWidth));o.width!==n&&(o.width=n),o.height!==r&&(o.height=r)},_=()=>{if(!(!m()||e.readyState<2||!e.videoWidth||!e.videoHeight))try{s.drawImage(e,0,0,o.width,o.height),o.hidden=!1,t.dataset.inlineRenderer=`canvas`}catch{o.hidden=!0,t.removeAttribute(`data-inline-renderer`)}},v=t=>{l=void 0,!(!m()||i.hidden||e.paused||e.ended)&&(t-u>=1e3/30-.5&&(u=t,_()),l=a.requestAnimationFrame(v))},y=()=>{h(),!m()||e.readyState<2?(o.hidden=!0,t.removeAttribute(`data-inline-renderer`)):(g(),_(),!i.hidden&&!e.paused&&!e.ended&&(l=a.requestAnimationFrame(v)))};for(let t of[`loadeddata`,`playing`,`seeked`,`emptied`,`resize`,`enterpictureinpicture`,`leavepictureinpicture`,`webkitpresentationmodechanged`])e.addEventListener(t,y,{signal:r});e.addEventListener(`pause`,h,{signal:r}),e.addEventListener(`ended`,h,{signal:r}),e.addEventListener(`webkitbeginfullscreen`,()=>{d=!0,y()},{signal:r}),e.addEventListener(`webkitendfullscreen`,()=>{d=!1,y()},{signal:r}),i.addEventListener(`visibilitychange`,y,{signal:r}),n.addEventListener(`change`,y,{signal:r});let b=new ResizeObserver(y);b.observe(e);let x=new MutationObserver(y);return x.observe(e,{attributes:!0,attributeFilter:[`style`]}),y(),()=>{f=!0,h(),b.disconnect(),x.disconnect(),o.remove(),t.removeAttribute(`data-inline-renderer`)}}function ut(e,t,n){e.addEventListener(`change`,t=>{let r=t.target;if(!(r instanceof e.ownerDocument.defaultView.HTMLSelectElement))return;let i=r.dataset.control===`subtitles`;if(!i&&r.dataset.control!==`audio`)return;let a=i&&r.value!==`-1`&&r.selectedIndex>=0,o=i?a?`Captions: ${r.selectedOptions[0]?.textContent??``}`:`Captions off`:`Audio: ${r.selectedOptions[0]?.textContent??``}`,s=e.querySelector(i?`.media-button--captions .media-icon--captions-${a?`on`:`off`}`:`.media-button--mute .vjs-icon-volume-high`);n.show(o,{icon:s,duration:1400})},{signal:t})}function dt(e,t,n,r){if(t===void 0||!Number.isFinite(t)||t<0)return;let i=!1,a=()=>{i||r.aborted||e.readyState<1||!Number.isFinite(e.duration)||e.duration<=0||(i=!0,n(Math.min(t,e.duration)))};for(let t of[`loadedmetadata`,`durationchange`,`loadeddata`,`canplay`])e.addEventListener(t,a,{signal:r});a()}var ft={fontFamily:`trebuchet`,fontWeight:700,textBorder:100,fontSize:100,textColor:`#ffffff`,textOpacity:100,textShadow:`none`,textBg:`#000000`,textBgOpacity:0,displayBg:`#000000`,displayBgOpacity:0},pt=[{value:`trebuchet`,label:`Trebuchet MS (Default)`,stack:`"Trebuchet MS", "Lucida Grande", "Lucida Sans Unicode", Tahoma, sans-serif`},{value:`sans-serif`,label:`Sans-Serif`,stack:`system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`},{value:`serif`,label:`Serif`,stack:`Georgia, "Times New Roman", Times, "PT Serif Caption", serif`},{value:`monospace`,label:`Monospace`,stack:`ui-monospace, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace`},{value:`casual`,label:`Casual`,stack:`"Comic Sans MS", Impact, Handlee, fantasy`},{value:`cursive`,label:`Cursive`,stack:`"Monotype Corsiva", "URW Chancery L", "Apple Chancery", "Dancing Script", cursive`},{value:`capitals`,label:`Small Capitals`,stack:`"Arial Unicode Ms", Arial, Helvetica, Verdana, "Marcellus SC", sans-serif`}],mt=[{value:`none`,label:`None`},{value:`drop shadow`,label:`Drop Shadow`},{value:`raised`,label:`Raised`},{value:`depressed`,label:`Depressed`},{value:`outline`,label:`Outline`}],ht=[{value:400,label:`Normal`},{value:500,label:`Medium`},{value:600,label:`Semibold`},{value:700,label:`Bold`},{value:800,label:`Extra Bold`}],gt=[{value:`#ffffff`,label:`White`},{value:`#000000`,label:`Black`},{value:`#ff0000`,label:`Red`},{value:`#00ff00`,label:`Green`},{value:`#0000ff`,label:`Blue`},{value:`#ffff00`,label:`Yellow`},{value:`#ff00ff`,label:`Magenta`},{value:`#00ffff`,label:`Cyan`}],_t={"drop shadow":`rgb(34, 34, 34) 1.86389px 1.86389px 2.79583px, rgb(34, 34, 34) 1.86389px 1.86389px 3.72778px, rgb(34, 34, 34) 1.86389px 1.86389px 4.65972px`,raised:`rgb(34, 34, 34) 1px 1px, rgb(34, 34, 34) 2px 2px`,depressed:`rgb(204, 204, 204) 1px 1px, rgb(34, 34, 34) -1px -1px`,outline:[,,,,,].fill(`rgb(34, 34, 34) 0px 0px 1.86389px`).join(`, `)},vt={"pro-sans":`sans-serif`,"pro-serif":`serif`,"mono-sans":`monospace`,"mono-serif":`monospace`,"fira-sans":`sans-serif`,nunito:`sans-serif`,arial:`sans-serif`,verdana:`sans-serif`,georgia:`serif`};function q(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(r,Math.max(n,e)):t}function yt(e,t){if(typeof e!=`string`||!/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(e))return t;let n=e.slice(1).toLowerCase();return`#${n.length===3?[...n].map(e=>e+e).join(``):n}`}function bt(e){let t=e&&typeof e==`object`?e:{},n=t.fontFamily;n&&Object.hasOwn(vt,n)&&(n=vt[n]);let r=String(t.textShadow)===`drop-shadow`?`drop shadow`:t.textShadow,i=ft;return{fontFamily:pt.some(e=>e.value===n)?n:i.fontFamily,fontWeight:q(t.fontWeight,i.fontWeight,400,800),textBorder:q(t.textBorder,i.textBorder,0,100),fontSize:q(t.fontSize,i.fontSize,0,400),textColor:yt(t.textColor,i.textColor),textOpacity:q(t.textOpacity,i.textOpacity,0,100),textShadow:mt.some(e=>e.value===r)?r:i.textShadow,textBg:yt(t.textBg,i.textBg),textBgOpacity:q(t.textBgOpacity,i.textBgOpacity,0,100),displayBg:yt(t.displayBg,i.displayBg),displayBgOpacity:q(t.displayBgOpacity,i.displayBgOpacity,0,100)}}function xt(e){return q(e,0,0,100)/5*.008}function St(e){let t=xt(e);return t>0?`${t.toFixed(4)}em`:`0`}function Ct(e){return(pt.find(t=>t.value===e)??pt[0]).stack}function wt(e){return e===`none`?``:_t[e]??``}function J(e,t){let n=Number.parseInt(e.slice(1),16);return`rgb(${n>>16&255} ${n>>8&255} ${n&255} / ${t/100})`}function Tt(e){let t=bt(e),n=ft,r=t.textOpacity<=0,i={"--media-user-font-family":Ct(t.fontFamily),"--media-user-font-weight":String(t.fontWeight),"--media-user-text-stroke-width":St(t.textBorder),"--media-user-text-stroke-color":r?`transparent`:`#000`,"--media-user-text-shadow":r?`none`:wt(t.textShadow)||`none`};return t.fontFamily===`capitals`&&(i[`--media-user-font-variant`]=`small-caps`),t.fontSize!==n.fontSize&&(i[`--media-user-font-size`]=String(t.fontSize/100)),(t.textColor!==n.textColor||t.textOpacity!==n.textOpacity)&&(i[`--media-user-text-opacity`]=String(t.textOpacity/100),i[`--media-user-text-color`]=J(t.textColor,100).replace(` / 1)`,` / var(--media-user-text-opacity, 1))`)),i[`--media-user-text-bg-opacity`]=String(r?0:t.textBgOpacity/100),i[`--media-user-text-bg`]=r||t.textBgOpacity<=0?`transparent`:J(t.textBg,100).replace(` / 1)`,` / var(--media-user-text-bg-opacity, 1))`),i[`--media-cue-backdrop`]=`none`,(t.displayBg!==n.displayBg||t.displayBgOpacity!==n.displayBgOpacity)&&(i[`--media-user-display-bg-opacity`]=String(t.displayBgOpacity/100),i[`--media-user-display-bg`]=J(t.displayBg,100).replace(` / 1)`,` / var(--media-user-display-bg-opacity, 1))`)),i}function Et(e){let t=bt(e),n=new Set,r=e=>{if(JSON.stringify(e)!==JSON.stringify(t)){t=e;for(let e of n)e()}};return{get:()=>t,update:e=>r(bt({...t,...e})),reset:()=>r({...ft}),subscribe(e){return n.add(e),()=>{n.delete(e)}}}}var Dt=e=>typeof e==`object`&&!!e&&!Array.isArray(e),Y=(e=`Invalid command parameters`)=>{throw new o(`INVALID_PARAMS`,e)},Ot=(e,t,n)=>typeof e==`number`&&Number.isFinite(e)&&e>=t&&e<=n?e:Y(),X=e=>typeof e==`boolean`?e:Y(),kt=e=>{throw new o(`NOT_AVAILABLE`,e)};function At({root:e,surface:t,video:n,media:r,signal:i,captionStyles:a,sleepTimer:s,episode:l,chapters:u,capture:d,collectDetails:f,persist:p,lockControls:m}){let h=e.ownerDocument,g=h.defaultView,_=new Set,v=(e,t)=>{for(let n of _)n(e,t)},y=()=>[...e.querySelectorAll(`select[data-control]`)],b=e=>y().find(t=>t.dataset.control===e),x=e=>e?[...e.options].map(t=>({id:t.value,label:t.textContent??``,selected:t.selected,disabled:e.disabled||t.disabled,...t.dataset.subtitleFormat?{format:t.dataset.subtitleFormat,language:t.dataset.subtitleLanguage}:{}})):[],S=()=>({audio:x(b(`audio`)),quality:x(b(`quality`)),subtitles:x(b(`subtitles`))}),C=e=>Number.isFinite(e)?e:null,w=()=>!!h.fullscreenElement||!!n.webkitDisplayingFullscreen,T=()=>!!h.pictureInPictureElement||n.webkitPresentationMode===`picture-in-picture`,E=()=>({currentTime:C(n.currentTime),duration:C(n.duration),paused:n.paused,buffered:Array.from({length:n.buffered.length},(e,t)=>[n.buffered.start(t),n.buffered.end(t)])}),D=()=>({...E(),ended:n.ended,seeking:n.seeking,readyState:n.readyState,networkState:n.networkState,volume:n.volume,muted:n.muted,rate:n.playbackRate,loop:n.loop,fullscreen:w(),pictureInPicture:T(),theater:t.hasAttribute(`data-theater`),settingsOpen:e.querySelector(`.vc-settings`)?.open??!1,settings:Object.fromEntries(y().map(e=>[e.dataset.control,e.value])),captionStyle:a.get(),sleepTimer:s.get(),tracks:S(),episode:l?{route:l.route,current:l.current,next:l.next,previous:l.previous}:null,capabilities:{commands:c,fullscreen:!!h.fullscreenEnabled||`webkitEnterFullscreen`in n,pictureInPicture:!!h.pictureInPictureEnabled||`webkitSetPresentationMode`in n,airplay:typeof n.webkitShowPlaybackTargetPicker==`function`,cast:!!e.querySelector(`[data-control="cast"]:not([hidden])`)}}),O=(e,t)=>{(typeof e!=`string`||typeof t!=`string`||e===`source`)&&Y();let n=b(e);(!n||n.disabled||![...n.options].some(e=>e.value===t&&!e.disabled))&&Y(`Unknown or unavailable setting value`),n.value=t,n.dispatchEvent(new Event(`change`,{bubbles:!0}))},k=e.querySelector(`[data-control="theater"]`),A=e=>{t.toggleAttribute(`data-theater`,e),k?.setAttribute(`aria-pressed`,String(e)),p()};k?.setAttribute(`aria-label`,`Theater mode`),k?.setAttribute(`aria-pressed`,String(t.hasAttribute(`data-theater`))),k?.addEventListener(`click`,()=>A(!t.hasAttribute(`data-theater`)),{signal:i});let j,M=0;for(let e of[`loadedmetadata`,`loadeddata`,`canplay`,`play`,`pause`,`playing`,`waiting`,`stalled`,`seeking`,`seeked`,`ended`,`durationchange`,`volumechange`,`ratechange`])n.addEventListener(e,()=>v(e,D()),{signal:i});n.addEventListener(`timeupdate`,()=>{performance.now()-M<250||(M=performance.now(),v(`timeupdate`,E()))},{signal:i}),n.addEventListener(`error`,()=>v(`error`,{code:n.error?.code??null,message:`Media playback error`}),{signal:i}),t.addEventListener(`kowaii:navigate`,e=>v(`navigation.request`,e.detail),{signal:i}),t.addEventListener(`kowaii:notification`,e=>v(`notification`,e.detail),{signal:i}),e.querySelector(`.vc-settings`)?.addEventListener(`toggle`,()=>v(`settings.visibility`,{open:e.querySelector(`.vc-settings`).open}),{signal:i}),e.addEventListener(`change`,e=>{let t=e.target;t instanceof g.HTMLSelectElement&&t.dataset.control&&v(`settings.change`,{name:t.dataset.control,value:t.value})},{signal:i}),h.addEventListener(`fullscreenchange`,()=>v(`fullscreen.change`,{enabled:w()}),{signal:i});for(let e of[`enterpictureinpicture`,`leavepictureinpicture`,`webkitpresentationmodechanged`,`webkitbeginfullscreen`,`webkitendfullscreen`])t.addEventListener(e,()=>{v(`pip.change`,{enabled:T()}),v(`fullscreen.change`,{enabled:w()})},{capture:!0,signal:i});let N=``,P=t.hasAttribute(`data-theater`),F=new MutationObserver(()=>{let e=JSON.stringify(S());e!==N&&(N=e,v(`tracks.change`,S()));let n=t.hasAttribute(`data-theater`);n!==P&&(P=n,v(`theater.change`,{enabled:n}))});F.observe(t,{attributes:!0,attributeFilter:[`data-theater`]});let I=new MutationObserver(()=>v(`remote.change`,{cast:e.querySelector(`[data-control="cast"]`)?.getAttribute(`data-cast-state`)??`disconnected`,airplay:e.querySelector(`media-airplay-button`)?.getAttribute(`data-airplay-state`)??`disconnected`}));for(let t of e.querySelectorAll(`[data-control="cast"], media-airplay-button`))I.observe(t,{attributes:!0,attributeFilter:[`data-cast-state`,`data-airplay-state`]});for(let e of[`audio`,`quality`,`subtitles`]){let t=b(e);t&&F.observe(t,{childList:!0,subtree:!0})}let L=s.subscribe(()=>v(`sleep.change`,s.get())),R=a.subscribe(()=>v(`captions.change`,a.get()));return i.addEventListener(`abort`,()=>{j?.(),F.disconnect(),I.disconnect(),L(),R(),_.clear()},{once:!0}),{getState:D,subscribe(e){return _.add(e),()=>{_.delete(e)}},async execute(c,l={}){if(i.aborted)throw new o(`DESTROYED`,`Player was destroyed`);Dt(l)||Y();let _=l,v=e=>{Object.keys(_).some(t=>!e.includes(t))&&Y()};switch(c){case`getState`:return v([]),D();case`getOptions`:return v([]),Object.fromEntries(y().filter(e=>e.dataset.control!==`source`).map(e=>[e.dataset.control,x(e)]));case`getPlaybackDetails`:return v([]),f();case`play`:v([]),await r.play();break;case`pause`:v([]),r.pause();break;case`togglePlay`:v([]),n.paused?await r.play():r.pause();break;case`seek`:case`seekBy`:{if(v([c===`seek`?`time`:`seconds`]),n.readyState<1||!Number.isFinite(n.duration))throw new o(`NOT_READY`,`Timeline is not ready`);let e=c===`seek`?Ot(_.time,0,604800):n.currentTime+Ot(_.seconds,-604800,604800);r.currentTime=Math.max(0,Math.min(n.duration,e));break}case`setVolume`:v([`volume`]),n.volume=Ot(_.volume,0,1),p();break;case`setMuted`:v([`muted`]),n.muted=X(_.muted),p();break;case`setRate`:{v([`rate`]);let e=Ot(_.rate,.25,3),t=[...b(`speed`)?.options??[]].find(t=>Number(t.value)===e);t||Y(`Rate must use 0.05 steps between 0.25 and 3`),O(`speed`,t.value);break}case`setLoop`:v([`enabled`]),n.loop=X(_.enabled),p();break;case`setSetting`:v([`name`,`value`]),O(_.name,_.value);break;case`setCaptionStyle`:{v([`style`]),Dt(_.style)||Y();let e=_.style;for(let[t,n]of Object.entries(e))Object.hasOwn(ft,t)||Y(),t===`fontFamily`?pt.some(e=>e.value===n)||Y():t===`textShadow`?mt.some(e=>e.value===n)||Y():[`textColor`,`textBg`,`displayBg`].includes(t)?(typeof n!=`string`||!/^#[a-f\d]{6}$/i.test(n))&&Y():Ot(n,t===`fontWeight`?400:0,t===`fontWeight`?800:t===`fontSize`?400:100);a.update(e);break}case`resetSubtitles`:v([]),b(`subtitles`)?.dispatchEvent(new Event(`subtitle-reset`));break;case`loadSubtitles`:{v([`text`,`url`,`format`,`label`]),(![`vtt`,`srt`,`ass`,`ssa`].includes(_.format)||typeof _.text==`string`==(typeof _.url==`string`))&&Y();let e;if(typeof _.text==`string`)e=_.text;else{(typeof _.url!=`string`||_.url.length>2048)&&Y();let t=new URL(_.url,g.location.href);(![`https:`,`http:`].includes(t.protocol)||t.username||t.password)&&Y();let n=await fetch(t,{credentials:`omit`,redirect:`error`,signal:AbortSignal.any([i,AbortSignal.timeout(1e4)])});if(!n.ok||!n.body||Number(n.headers.get(`content-length`))>262144)throw new o(`SUBTITLE_LOAD_FAILED`,`Subtitle download failed or is too large`);let r=n.body.getReader(),a=new TextDecoder,s=0;e=``;try{for(;;){let t=await r.read();if(t.done)break;if(s+=t.value.byteLength,s>262144)throw new o(`SUBTITLE_LOAD_FAILED`,`Subtitle file exceeds 256 KiB`);e+=a.decode(t.value,{stream:!0})}e+=a.decode()}finally{await r.cancel().catch(()=>{})}}(!e.length||new TextEncoder().encode(e).byteLength>262144)&&Y(`Subtitle file must be between 1 byte and 256 KiB`),_.label!==void 0&&(typeof _.label!=`string`||_.label.length>80||/[\u0000-\u001f\/\\]/.test(_.label))&&Y();let t=new File([e],`${_.label||`Custom subtitles`}.${_.format}`,{type:`text/plain`});return{id:await new Promise((e,n)=>b(`subtitles`).dispatchEvent(new CustomEvent(`subtitleload`,{detail:{file:t,resolve:e,reject:n}}))),tracks:S()}}case`setSleepTimer`:v([`minutes`]),s.start(Ot(_.minutes,0,120));break;case`setTheater`:v([`enabled`]),A(X(_.enabled));break;case`setFullscreen`:{v([`enabled`]);let e=X(_.enabled);if(e!==w()){if(e&&h.fullscreenEnabled&&t.requestFullscreen)await t.requestFullscreen();else if(!e&&h.fullscreenElement)await h.exitFullscreen();else{let t=n,r=e?t.webkitEnterFullscreen:t.webkitExitFullscreen;r||kt(`Fullscreen is unavailable`),r.call(n)}}break}case`setPictureInPicture`:{v([`enabled`]);let e=X(_.enabled);await new Promise((r,i)=>{let a=new CustomEvent(`kowaii:request-pip`,{cancelable:!0,detail:{enabled:e,resolve:r,reject:i}});if(t.dispatchEvent(a),!a.defaultPrevented){if(e===T())r();else if(e&&n.requestPictureInPicture)n.requestPictureInPicture().then(()=>r(),i);else if(!e&&h.pictureInPictureElement)h.exitPictureInPicture().then(r,i);else{let t=n;t.webkitSetPresentationMode?(t.webkitSetPresentationMode(e?`picture-in-picture`:`inline`),r()):i(new o(`NOT_AVAILABLE`,`Picture-in-picture is unavailable`))}}});break}case`showSettings`:v([`open`]),e.querySelector(`.vc-settings`).open=X(_.open);break;case`showControls`:v([`visible`]),X(_.visible)?j??=m():(j?.(),j=void 0);break;case`next`:case`previous`:{v([]);let t=e.querySelector(`[data-control="${c}-episode"]`);return(!t||t.disabled)&&kt(`No neighboring episode`),t.click(),{requested:!0}}case`skipIntro`:case`skipOutro`:{v([]);let t=Be(ze(u),n.currentTime,n.duration);(!t||t.title.toLowerCase()!==(c===`skipIntro`?`opening`:`ending`))&&kt(`Not in the requested intro/outro range`),e.querySelector(`[data-skip-chapter]`).click();break}case`capture`:return v([]),{captured:await d()};case`requestAirPlay`:{v([]);let e=n;return e.webkitShowPlaybackTargetPicker||kt(`AirPlay is unavailable`),e.webkitShowPlaybackTargetPicker(),{requested:!0}}case`requestCast`:{v([]);let t=e.querySelector(`[data-control="cast"]`);return(!t||t.hidden)&&kt(`Cast is unavailable`),t.click(),{requested:!0}}default:throw new o(`UNKNOWN_COMMAND`,`Unknown player command`)}return D()}}}function jt(e,t){let n=e.querySelector(`[data-control="time-display"]`),r=n.querySelector(`media-time`),i=!1;function a(){r.type=i?`remaining`:`current`;let e=i?`Show elapsed time`:`Show remaining time`;n.setAttribute(`aria-label`,e),n.title=e}n.addEventListener(`click`,()=>{i=!i,a()},{signal:t}),a()}var Mt=0;function Nt(e){let t=[],n=[];for(let r of e.querySelectorAll(`.media-button, .media-autoplay, .media-auto-next, [data-control="time-display"]`)){if([`next-episode`,`previous-episode`].includes(r.dataset.control??``)){r.removeAttribute(`title`);continue}let e=document.createElement(`media-tooltip`);if(e.id=`vc-tooltip-${++Mt}`,e.className=`vjs-tooltip`,e.setAttribute(`side`,`top`),e.setAttribute(`align`,`center`),r.setAttribute(`commandfor`,e.id),r.localName.startsWith(`media-`))e.append(document.createElement(`media-tooltip-label`),document.createElement(`media-tooltip-shortcut`)),e.lastElementChild.className=`media-tooltip__kbd`;else{let n=document.createElement(`span`);n.className=`vjs-tooltip__label`,t.push([r,n]),e.append(n)}r.after(e),n.push(e)}function r(){for(let[e,n]of t)n.textContent=e.getAttribute(`aria-label`)??e.title}let i=new MutationObserver(r);for(let[e]of t)i.observe(e,{attributes:!0,attributeFilter:[`aria-label`,`title`]});r();for(let t of n)e.querySelector(`[commandfor="${t.id}"]`).removeAttribute(`title`);return()=>{i.disconnect();for(let e of n)e.remove()}}var Pt=`<div class="media-speed">
  <strong class="media-speed__readout"></strong>
  <div class="media-speed__range">
    <button type="button" class="media-speed__adjust" data-step="-1">−</button>
    <input type="range" class="media-speed__range-input" />
    <button type="button" class="media-speed__adjust" data-step="1">+</button>
  </div>
  <div class="media-speed__presets"></div>
  <p class="media-subtitle-file__help media-menu__help" hidden></p>
</div>
`,Ft=`<button type="button" class="media-menu__item media-menu__item--nested" aria-haspopup="menu">
  <span class="media-menu__label"></span>
  <span class="media-menu__hint">
    <span class="media-menu__hint-label"></span>
    {{chevron}}
  </span>
</button>
`,It=`<button type="button" class="media-menu__item" role="menuitemradio" aria-checked="false">
  <span class="media-menu__label"></span>
  <span class="media-menu__detail" hidden></span>
  <svg
    class="media-icon media-menu__indicator"
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    aria-hidden="true"
  >
    <path
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="2"
      d="M4 10.455 6.5 13 14 5"
    />
  </svg>
</button>
`,Lt=`<section class="media-caption-control">
  <div class="media-subtitle-delay__heading"><span></span><output></output></div>
  <input type="range" class="media-settings-range" />
</section>
`,Rt=s(v(Ft,{chevron:_})),zt=s(It),Bt=s(Lt);function Z(e,t=`media-menu__item`){let n=document.createElement(`button`);return n.type=`button`,n.className=t,n.textContent=e,n}function Q(){let e=document.createElement(`div`);return e.className=`media-menu__separator`,e.setAttribute(`role`,`separator`),e}function $(e,t,n){let r=Rt();return r.dataset.menuTarget=e,r.querySelector(`.media-menu__label`).textContent=e,r.querySelector(`.media-menu__hint-label`).textContent=t,r.addEventListener(`click`,n),r}function Vt(e,t,n,r){let i=zt();i.querySelector(`.media-menu__label`).textContent=e,i.setAttribute(`aria-checked`,String(t));let a=i.querySelector(`.media-menu__detail`);return a.hidden=!r,a.textContent=r??``,i.addEventListener(`click`,n),i}function Ht(e){let t=document.createElement(`p`);return t.className=`media-subtitle-file__help media-menu__help`,t.textContent=e,t}function Ut(e,t,n,r,i,a,o=e=>`${e}%`){let s=Bt();s.querySelector(`.media-subtitle-delay__heading span`).textContent=e;let c=s.querySelector(`output`),l=s.querySelector(`input`);l.min=String(t),l.max=String(n),l.step=String(r),l.setAttribute(`aria-label`,e);let u=()=>{let e=i();l.value=String(e),c.textContent=o(e),l.setAttribute(`aria-valuetext`,o(e)),l.style.setProperty(`--speed-progress`,`${(e-t)/(n-t)*100}%`)};return l.addEventListener(`input`,()=>{a(Number(l.value)),u()}),u(),{element:s,sync:u}}var Wt=s(Pt);function Gt(e){let{label:t,min:n,max:r,step:i,read:a,write:o,format:s}=e,c=Wt(),l=c.querySelector(`input`),u=c.querySelector(`strong`),d=c.querySelector(`.media-speed__presets`);l.min=String(n),l.max=String(r),l.step=String(i),l.setAttribute(`aria-label`,t),d.classList.toggle(`media-speed__presets--boost`,e.compact??!1);let f=e=>o(Math.max(n,Math.min(r,Math.round(e*100)/100)));l.addEventListener(`input`,()=>f(Number(l.value)));for(let e of c.querySelectorAll(`[data-step]`)){let n=Number(e.dataset.step);e.setAttribute(`aria-label`,`${n<0?`Decrease`:`Increase`} ${t.toLowerCase()}`),e.addEventListener(`click`,()=>f(a()+n*i))}let p=e.presets.map(e=>{let t=Z(e.label,`media-speed__preset`);t.dataset.value=String(e.value),t.setAttribute(`aria-label`,e.accessibleLabel??e.label),t.addEventListener(`click`,()=>f(e.value));let n=document.createElement(`div`);return n.className=`media-speed__preset-item`,n.append(t),d.append(n),t}),m=c.querySelector(`p`);m.textContent=e.help??``,m.hidden=!e.help;let h=()=>{let e=a();l.value=String(e),l.style.setProperty(`--speed-progress`,`${(e-n)/(r-n)*100}%`),l.setAttribute(`aria-valuetext`,s(e)),u.textContent=s(e);for(let t of p)t.setAttribute(`aria-pressed`,String(Number(t.dataset.value)===e))};return h(),{element:c,sync:h}}function Kt(e){let t=e.dataset.control===`audio-boost`,n=t?`Audio boost`:`Speed`,r=()=>{};return{title:n,sync:()=>r(),render(i){let a=Gt({label:n,min:t?1:.25,max:t?2:3,step:.05,compact:t,read:()=>Number(e.value)||1,write(t){e.value=String(t),e.dispatchEvent(new Event(`change`,{bubbles:!0}))},format:e=>t?`${Math.round(e*100)}%`:`${e.toFixed(2)}×`,presets:(t?[1,1.5,2]:[1,1.25,1.5,2,3]).map(e=>({value:e,label:t?e===1?`Off`:`${Math.round(e*100)}%`:String(e),accessibleLabel:t?`${Math.round(e*100)} percent`:`${e} times`}))});r=a.sync,i.append(a.element)}}}var qt=`<section class="media-subtitle-file">
  <div class="media-subtitle-file__title">Your subtitle file</div>
  <button type="button" class="media-subtitle-file__button">Load from device…</button>
  <input type="file" aria-label="Load subtitle file from device" hidden />
  <p class="media-subtitle-file__help media-menu__help"></p>
</section>
`,Jt=[{title:`Font`,fields:[{key:`fontFamily`,label:`Font family`},{key:`fontWeight`,label:`Weight`},{key:`fontSize`,label:`Size`},{key:`textBorder`,label:`Border`}]},{title:`Text`,fields:[{key:`textColor`,label:`Color`},{key:`textOpacity`,label:`Opacity`},{key:`textShadow`,label:`Shadow`}]},{title:`Text background`,fields:[{key:`textBg`,label:`Color`},{key:`textBgOpacity`,label:`Opacity`}]},{title:`Display background`,fields:[{key:`displayBg`,label:`Color`},{key:`displayBgOpacity`,label:`Opacity`}]}];function Yt(e){return e===`fontFamily`?pt:e===`fontWeight`?ht:e===`textShadow`?mt:gt}function Xt(e,t){let n=t=>{let n=e.get()[t];return typeof n==`number`&&t!==`fontWeight`?`${n}%`:Yt(t).find(e=>e.value===n)?.label??String(n)};function r(n){let r=()=>{};return{title:n.label,sync:()=>r(),render(i){if([`fontFamily`,`fontWeight`,`textShadow`,`textColor`,`textBg`,`displayBg`].includes(n.key)){let a=n.key,o=document.createElement(`div`);o.setAttribute(`role`,`group`),o.setAttribute(`aria-label`,n.label);for(let n of Yt(a)){let r=Vt(n.label,e.get()[a]===n.value,()=>{e.update({[a]:n.value}),t.back()});if(r.dataset.captionValue=String(n.value),[`textColor`,`textBg`,`displayBg`].includes(a)){let e=document.createElement(`span`);e.className=`media-caption-swatch`,e.style.backgroundColor=String(n.value),e.setAttribute(`aria-hidden`,`true`),r.prepend(e)}o.append(r)}i.append(o),r=()=>{for(let t of o.querySelectorAll(`[data-caption-value]`))t.setAttribute(`aria-checked`,String(t.dataset.captionValue===String(e.get()[a])))}}else{let t=n.key,a=Ut(n.label,0,t===`fontSize`?400:100,5,()=>e.get()[t],n=>e.update({[t]:n}));i.append(a.element),r=a.sync}}}}return{title:`Caption appearance`,captionPreview:!0,render(i){i.append(Ht(`Previewing on the video. These settings apply to VTT; ASS keeps its original styling.`),Q());for(let e of Jt)i.append($(e.title,``,()=>t.open({title:e.title,render(i){for(let a of e.fields)i.append($(a.label,n(a.key),()=>t.open(r(a))))}})));i.append(Q());let a=Z(`Reset appearance`,`media-menu__item media-subtitle-reset`);a.addEventListener(`click`,()=>e.reset()),i.append(a,Ht(`Native fullscreen, Picture in Picture and casting may use device caption settings.`))}}}var Zt=s(qt);function Qt({selector:e,quality:t,delay:n,styles:r,surface:i,navigation:a,selectionPage:o,onReset:s}){let{open:c,back:l}=a,u=e=>e.selectedOptions[0]?.textContent??``;function d(){return{title:`Subtitles / CC`,rebuildOn:[e],render(t){let n=new Map;for(let t of e.options){let e=t.dataset.subtitleGroup??t.value,r=n.get(e)??[];r.push(t),n.set(e,r)}for(let r of n.values()){let n=r.find(t=>t.dataset.subtitleFormat===e.dataset.subtitleFormat)??r[0];t.append(Vt(n.textContent??``,r.some(t=>t.value===e.value),()=>{e.value=n.value,e.dispatchEvent(new Event(`change`,{bubbles:!0})),l()}))}}}}function f(){let t=e.selectedOptions[0];return t?.dataset.subtitleGroup?[...e.options].filter(e=>e.dataset.subtitleGroup===t.dataset.subtitleGroup):[]}function m(){return{title:`Subtitle format`,rebuildOn:[e],render(t){for(let n of f()){let r=n.dataset.subtitleFormat===`ass`;t.append(Vt(r?`Original (ASS)`:`Customizable (VTT)`,n.value===e.value,()=>{e.value=n.value,e.dispatchEvent(new Event(`change`,{bubbles:!0})),l()}))}t.append(Ht(`Original keeps the authored fonts and effects. Customizable lets you change the caption appearance.`))}}}function h(){let l=()=>{};return{title:`Subtitles`,sync:()=>l(),rebuildOn:[e,t.closest(`label`)],render(h){if(h.append($(`Subtitles / CC`,u(e),()=>c(d()))),!p()&&f().length>1&&h.append($(`Subtitle format`,e.dataset.subtitleFormat===`ass`?`Original (ASS)`:`Customizable (VTT)`,()=>c(m()))),h.append(Q()),!t.closest(`label`).hidden){let e=$(`Subtitle quality`,u(t),()=>c(o(t)));e.disabled=t.disabled,h.append(e)}if(e.dataset.subtitleFormat!==`ass`){h.append($(`Caption appearance`,``,()=>c(Xt(r,a))));let e=Z(`Reset subtitle position`,`media-menu__item media-subtitle-reset`);e.addEventListener(`click`,()=>i.dispatchEvent(new Event(`caption-position-reset`))),h.append(e)}h.append(Q());let g=Ut(`Subtitle delay`,-10,10,.25,()=>Number(n.value)||0,e=>{n.value=String(e),n.dispatchEvent(new Event(`change`,{bubbles:!0}))},e=>`${e>0?`+`:``}${e}s`);l=g.sync,h.append(g.element,Q());let _=Zt(),v=_.querySelector(`input`);v.accept=p()?`.srt,.vtt,text/vtt,application/x-subrip`:`.srt,.vtt,.ass,.ssa,text/vtt,application/x-subrip`,_.querySelector(`button`).addEventListener(`click`,()=>v.click()),v.addEventListener(`change`,()=>{let t=v.files?.[0];t&&e.dispatchEvent(new CustomEvent(`subtitlefile`,{bubbles:!0,detail:t})),v.value=``}),_.querySelector(`p`).textContent=`${p()?`SRT or VTT`:`SRT, VTT, ASS or SSA`}. Stays on this device. You can also drop it on the player.`;let y=Z(`Reset subtitle settings`,`media-menu__item media-subtitle-reset`);y.addEventListener(`click`,()=>{r.reset(),e.dispatchEvent(new Event(`subtitle-reset`,{bubbles:!0})),s()}),h.append(_,Q(),y)}}}return h()}function $t({details:e,menu:t,surface:n,signal:r}){let i=t.querySelector(`[data-settings-back]`),a=t.querySelector(`[data-settings-drawer-handle]`),o=e.querySelector(`[data-settings-backdrop]`),s=e.querySelector(`summary`),c=!1,l=!1,u,d,f=()=>n.hasAttribute(`data-mobile-layout`),p=()=>{e.open=!1,n.removeAttribute(`data-settings-drawer-open`),s.focus({preventScroll:!0})},m=()=>{if(u)return;if(!c||typeof t.animate!=`function`||n.ownerDocument.defaultView?.matchMedia(`(prefers-reduced-motion: reduce)`).matches){p();return}let e=t.animate([{transform:t.style.transform||`translateY(0)`,opacity:1},{transform:`translateY(100%)`,opacity:0}],{duration:180,easing:`cubic-bezier(.4,0,1,1)`,fill:`both`});u=e,e.finished.catch(()=>{}).then(()=>{u===e&&(u=void 0,p(),e.cancel(),t.style.removeProperty(`transform`))})},h=i=>{let a=f()&&e.open;if(t.setAttribute(`aria-label`,a?i??`Settings`:`Playback settings`),a)t.setAttribute(`role`,`dialog`),t.setAttribute(`aria-modal`,`true`),t.tabIndex=-1,n.setAttribute(`data-settings-drawer-open`,``),c||queueMicrotask(()=>{e.open&&f()&&!r.aborted&&t.focus({preventScroll:!0})});else if(t.removeAttribute(`role`),t.removeAttribute(`aria-modal`),t.removeAttribute(`tabindex`),n.removeAttribute(`data-settings-drawer-open`),d=void 0,delete t.dataset.drawerDragging,t.style.removeProperty(`transform`),u){let e=u;u=void 0,e.cancel(),p()}c=a},g=()=>{if(!f())return!1;let t=e.getBoundingClientRect(),r=n.getBoundingClientRect();return e.style.setProperty(`--drawer-left`,`${r.left-t.left}px`),e.style.setProperty(`--drawer-top`,`${r.top-t.top}px`),e.style.setProperty(`--drawer-bottom`,`${t.bottom-r.bottom}px`),e.style.setProperty(`--drawer-width`,`${r.width}px`),e.style.setProperty(`--drawer-height`,`${r.height}px`),!0};a.addEventListener(`click`,e=>{l?(l=!1,e.preventDefault()):m()},{signal:r}),o.addEventListener(`click`,m,{signal:r}),s.addEventListener(`click`,t=>{f()&&e.open&&(t.preventDefault(),m())},{signal:r}),e.addEventListener(`keydown`,e=>{if(!c||e.key!==`Tab`)return;let n=[...t.querySelectorAll(`button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]`)].filter(e=>!e.closest(`[hidden], [inert]`)&&getComputedStyle(e).display!==`none`),r=n[0],i=n.at(-1),a=t.ownerDocument.activeElement;r?e.shiftKey&&(a===r||a===t||!t.contains(a))?(e.preventDefault(),i?.focus()):!e.shiftKey&&(a===i||a===t||!t.contains(a))&&(e.preventDefault(),r.focus()):(e.preventDefault(),t.focus())},{signal:r}),a.addEventListener(`pointerdown`,e=>{e.button===0&&c&&!u&&(l=!1,d={id:e.pointerId,y:e.clientY,distance:0},a.setPointerCapture(e.pointerId),t.dataset.drawerDragging=``)},{signal:r}),a.addEventListener(`pointermove`,e=>{d&&e.pointerId===d.id&&(d.distance=Math.max(0,e.clientY-d.y),d.distance>5&&(l=!0),t.style.transform=`translateY(${d.distance}px)`)},{signal:r});let _=e=>{if(!d||e.pointerId!==d.id)return;let n=d.distance>50&&e.type!==`pointercancel`;d=void 0,delete t.dataset.drawerDragging,n?m():t.style.removeProperty(`transform`)};return a.addEventListener(`pointerup`,_,{signal:r}),a.addEventListener(`pointercancel`,_,{signal:r}),a.addEventListener(`lostpointercapture`,e=>{d&&_(e)},{signal:r}),{get active(){return c},backButton:i,update:h,position:g,close:m,destroy(){let r=u;u=void 0,r?.cancel(),t.style.removeProperty(`transform`),n.removeAttribute(`data-settings-drawer-open`),t.removeAttribute(`role`),t.removeAttribute(`aria-modal`),t.removeAttribute(`tabindex`);for(let t of[`left`,`top`,`bottom`,`width`,`height`])e.style.removeProperty(`--drawer-${t}`)}}}var en={now:()=>Date.now(),setTimeout:(e,t)=>setTimeout(e,t),clearTimeout:e=>clearTimeout(e)};function tn({pause:e,onExpire:t,document:n,clock:r=en}){let i=new AbortController,a=new Set,o=0,s=null,c,l=!1,u=()=>({durationMinutes:o,deadline:s,remainingSeconds:s===null?0:Math.max(0,Math.ceil((s-r.now())/1e3))}),d=()=>{for(let e of a)e()};function f(){c!==void 0&&r.clearTimeout(c),c=void 0}function p(){if(f(),l||s===null)return;let n=s-r.now();n<=0?(s=null,o=0,e(),d(),t?.()):(d(),c=r.setTimeout(p,Math.min(n,1e3)))}for(let e of[`visibilitychange`,`resume`])n.addEventListener(e,p,{signal:i.signal});for(let e of[`pageshow`,`focus`])n.defaultView?.addEventListener(e,p,{signal:i.signal});return{get:u,start(e){l||(f(),o=Number.isFinite(e)?Math.max(0,Math.min(120,e)):0,s=o>0?r.now()+o*6e4:null,s===null?d():p())},subscribe(e){return a.add(e),()=>{a.delete(e)}},destroy(){l||(l=!0,f(),i.abort(),a.clear(),s=null,o=0)}}}function nn(e){if(e.deadline===null)return`Off`;let t=e.remainingSeconds%60,n=Math.floor(e.remainingSeconds/60)%60,r=Math.floor(e.remainingSeconds/3600);return r?`${r}:${String(n).padStart(2,`0`)}:${String(t).padStart(2,`0`)}`:`${n}:${String(t).padStart(2,`0`)}`}function rn(e){let t=()=>{};return{title:`Sleep timer`,sync:()=>t(),render(n){let r=Gt({label:`Sleep timer duration`,min:0,max:120,step:5,read:()=>e.get().durationMinutes,write:t=>e.start(t),format:()=>nn(e.get()),presets:[0,15,30,60,120].map(e=>({value:e,label:e===0?`Off`:e<60?`${e}m`:`${e/60}h`,accessibleLabel:e?`${e} minutes`:`No sleep timer`})),help:`Pauses this player when the timer ends.`});t=r.sync,n.append(r.element)}}}function an({speed:e,autoplay:t,autoSkip:n,timer:r,navigation:i,speedPage:a}){let o,s,c=[],l=()=>{o.querySelector(`.media-menu__hint-label`).textContent=[...e.options].find(t=>t.value===e.value)?.textContent??`1.00×`,s&&r&&(s.querySelector(`.media-menu__hint-label`).textContent=nn(r.get()));for(let{select:e,button:t}of c){let n=e.value===`on`;t.setAttribute(`aria-checked`,String(n)),t.querySelector(`.media-pref-switch`).classList.toggle(`media-pref-switch--on`,n),t.querySelector(`.media-menu__hint-label`).textContent=n?`On`:`Off`}};return{title:`Accessibility`,sync:l,render(e){c.length=0,o=$(`Speed`,``,()=>i.open(a())),e.append(o),r&&(s=$(`Sleep timer`,``,()=>i.open(rn(r))),e.append(s));for(let[r,i]of[[`Autoplay`,t],[`Auto-skip intro/outro`,n]]){let t=Z(``,`media-menu__item`);t.setAttribute(`role`,`menuitemcheckbox`);let n=document.createElement(`span`);n.className=`media-menu__label`,n.textContent=r;let a=document.createElement(`span`);a.className=`media-menu__hint`;let o=document.createElement(`span`);o.className=`media-menu__hint-label`;let s=document.createElement(`span`);s.className=`media-pref-switch`,s.setAttribute(`aria-hidden`,`true`);let l=document.createElement(`span`);l.className=`media-pref-switch__thumb`,s.append(l),a.append(o,s),t.append(n,a),t.addEventListener(`click`,()=>{i.value=i.value===`on`?`off`:`on`,i.dispatchEvent(new Event(`change`,{bubbles:!0}))}),c.push({select:i,button:t}),e.append(t)}l()}}}var on=new Map([[`accessibility`,s(`<svg
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="4" r="2" />
  <path d="M4 9l8 2 8-2M12 11v5m0 0-4 6m4-6 4 6" />
</svg>
`)],[`speed`,s(`<svg viewBox="0 0 24 24" fill="currentColor">
  <path
    d="M12 1c1.44 0 2.87.28 4.21.83a11 11 0 0 1 3.45 2.27l-1.81 1.05A9 9 0 0 0 3 12a9 9 0 0 0 18-.00l-.01-.44a8.99 8.99 0 0 0-.14-1.20l1.81-1.05A11.00 11.00 0 0 1 10.51 22.9 11 11 0 0 1 12 1Zm7.08 6.25-7.96 3.25a1.74 1.74 0 1 0 1.73 2.99l6.8-5.26a.57.57 0 0 0-.56-.98Z"
  />
</svg>
`)],[`quality`,s(`<svg viewBox="0 0 24 24" fill="currentColor">
  <rect x="3" y="13" width="4" height="7" rx="1.2" />
  <rect x="10" y="8.5" width="4" height="11.5" rx="1.2" />
  <rect x="17" y="4" width="4" height="16" rx="1.2" />
</svg>
`)],[`aspect-ratio`,s(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
  <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
  <path d="M7 9v6M17 9v6" opacity=".5" />
</svg>
`)],[`sleep-timer`,s(`<svg viewBox="0 0 24 24" fill="currentColor">
  <path
    d="M12.33 1.00C12.22 1.00 12.11 1.00 12 1C5.92 1 1 5.92 1 12C1 18.07 5.92 23 12 23C13.90 23.00 15.78 22.50 17.44 21.55C19.10 20.61 20.48 19.25 21.46 17.61L21.64 17.29C22.06 16.52 21.21 15.73 20.35 15.88C18.76 16.15 17.12 15.94 15.66 15.27C14.19 14.59 12.97 13.49 12.14 12.11C11.31 10.73 10.91 9.13 11.01 7.52C11.11 5.91 11.69 4.37 12.67 3.09L12.89 2.83C13.45 2.16 13.20 1.03 12.33 1.00ZM15.56 2.60C15.45 2.84 15.43 3.11 15.51 3.36C15.59 3.61 15.77 3.82 16.01 3.94C16.91 4.39 17.73 4.99 18.44 5.71L18.73 6.03L18.80 6.10C18.99 6.27 19.22 6.36 19.47 6.37C19.72 6.37 19.96 6.28 20.15 6.12C20.33 5.95 20.45 5.72 20.48 5.48C20.51 5.23 20.44 4.98 20.29 4.78L20.23 4.70L19.87 4.31C19.01 3.43 18.01 2.70 16.90 2.15C16.67 2.03 16.39 2.01 16.14 2.10C15.89 2.18 15.68 2.36 15.56 2.60M10.24 3.17C9.42 4.64 8.99 6.31 9 8C9 13.42 13.32 17.84 18.71 17.99C17.86 18.93 16.83 19.69 15.67 20.21C14.52 20.73 13.26 21.00 12 21C9.76 21.00 7.60 20.17 5.95 18.67C4.29 17.17 3.25 15.10 3.03 12.88C2.81 10.65 3.43 8.43 4.76 6.63C6.09 4.84 8.05 3.60 10.24 3.17M21.16 7.88C20.93 7.96 20.73 8.12 20.61 8.34C20.49 8.55 20.45 8.81 20.50 9.05L20.53 9.15L20.66 9.56C20.93 10.53 21.04 11.54 20.98 12.55C20.97 12.81 21.06 13.06 21.23 13.26C21.41 13.45 21.65 13.57 21.92 13.59C22.18 13.60 22.44 13.52 22.63 13.34C22.83 13.17 22.95 12.93 22.97 12.67C23.05 11.44 22.92 10.20 22.58 9.02L22.43 8.51L22.39 8.42C22.29 8.19 22.11 8.01 21.88 7.91C21.65 7.81 21.40 7.80 21.16 7.88Z"
  />
</svg>
`)],[`report-problem`,s(`<svg
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M5 21V4m0 0h12l-2.5 4.5L17 13H5" />
</svg>
`)],[`subtitles`,s(`<svg viewBox="0 0 18 18" fill="none">
  <rect width="16.5" height="12.5" x="0.75" y="2.75" stroke="currentColor" stroke-width="1.5" rx="3" />
  <rect width="3" height="1.5" x="3" y="8.5" fill="currentColor" fill-opacity="0.5" rx="0.75" />
  <rect width="2" height="1.5" x="13" y="8.5" fill="currentColor" fill-opacity="0.5" rx="0.75" />
  <rect width="4" height="1.5" x="11" y="11.5" fill="currentColor" fill-opacity="0.5" rx="0.75" />
  <rect width="5" height="1.5" x="7" y="8.5" fill="currentColor" fill-opacity="0.5" rx="0.75" />
  <rect width="7" height="1.5" x="3" y="11.5" fill="currentColor" fill-opacity="0.5" rx="0.75" />
</svg>
`)],[`source`,s(`<svg
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5" />
</svg>
`)]]);function sn(e,t){let n=on.get(t)?.(e.ownerDocument)??(t===`audio`?e.querySelector(`.media-icon--volume-high`)?.cloneNode(!0):void 0);if(n)return n.setAttribute(`class`,`media-menu__icon`),n.setAttribute(`width`,`18`),n.setAttribute(`height`,`18`),n.setAttribute(`aria-hidden`,`true`),n.setAttribute(`focusable`,`false`),n.removeAttribute(`id`),n.removeAttribute(`style`),n.removeAttribute(`hidden`),n}var cn=`<form class="media-report">
  <fieldset class="media-report__field" data-report-issue>
    <legend>What’s wrong?</legend>
    <div class="media-report__choices" role="radiogroup" aria-label="What’s wrong?"></div>
  </fieldset>
  <fieldset class="media-report__field" data-report-severity>
    <legend>How bad?</legend>
    <div class="media-report__choices" role="radiogroup" aria-label="How bad?"></div>
  </fieldset>
  <label class="media-report__description">
    <span>Describe it</span>
    <textarea
      rows="3"
      minlength="3"
      maxlength="2000"
      placeholder="What happened, and when?"
      required
    ></textarea>
  </label>
  <div class="media-report__attachments">
    <label><input type="checkbox" /> Attach playback details</label>
    <button type="button" class="media-report__link" aria-expanded="false">View details</button>
  </div>
  <dl class="media-report__details" hidden></dl>
  <button type="submit" class="media-report__send">Send report</button>
  <p class="media-subtitle-file__help media-menu__help" role="status" aria-live="polite" hidden></p>
</form>
`;async function ln(e){let t=async(e,t,n)=>{let r;try{r=await fetch(e,{method:`POST`,credentials:`same-origin`,cache:`no-store`,redirect:`error`,headers:{"Content-Type":`application/json`,...n?{"X-Report-Token":n}:{}},body:JSON.stringify(t),signal:AbortSignal.timeout(12e3)})}catch{throw Error(`Unable to confirm delivery. Please wait before trying again.`)}if(!r.ok)throw Error({400:`Check the report details and try again.`,403:`Report session expired. Try again.`,409:`This report was already submitted.`,413:`Report is too large.`,429:`Too many reports. Please try again later.`,503:`Reporting is temporarily unavailable.`}[r.status]??`Unable to deliver report. Please try again later.`);try{return await r.json()}catch{throw Error(`Unable to confirm delivery. Please wait before trying again.`)}},n=await t(`/api/reports/session`,{});if(typeof n.token!=`string`||!/^[A-Za-z0-9_-]{43}$/.test(n.token))throw Error(`Unable to start a report session.`);let r=await t(`/api/reports`,e,n.token);if(typeof r.id!=`string`||!/^[a-f0-9-]{36}$/.test(r.id))throw Error(`Unable to confirm delivery.`);return r.id}var un=s(cn),dn=new WeakMap;function fn(e,t,n,r=()=>Qe(t,e)){let i=dn.get(n);i||(i={pending:!1,sent:!1,error:``},dn.set(n,i));let a=i;return{title:`Report a problem`,preserveOnRefresh:!0,render(t){let i=un(e.ownerDocument);function o(e,t,n,r){let i=e.querySelector(`.media-report__choices`),o=t.map(e=>{let s=Z(e.label,`media-report__chip`);return s.setAttribute(`role`,`radio`),s.setAttribute(`aria-checked`,String(n===e.value)),s.addEventListener(`click`,()=>{r(e.value),a.sent=!1,a.error=``,a.update?.(),o.forEach((n,r)=>{n.setAttribute(`aria-checked`,String(t[r].value===e.value)),n.tabIndex=n===s?0:-1})}),s.addEventListener(`keydown`,e=>{if(![`ArrowRight`,`ArrowLeft`,`ArrowUp`,`ArrowDown`,`Home`,`End`].includes(e.key))return;e.preventDefault(),e.stopPropagation();let t=o.indexOf(s),n=e.key===`Home`?0:e.key===`End`?o.length-1:(t+([`ArrowRight`,`ArrowDown`].includes(e.key)?1:-1)+o.length)%o.length;o[n].click(),o[n].focus()}),s.tabIndex=n===e.value||!n&&e===t[0]?0:-1,i.append(s),s});return e}o(i.querySelector(`[data-report-issue]`),Ge,n.issue,e=>{n.issue=e}),o(i.querySelector(`[data-report-severity]`),Ke,n.severity,e=>{n.severity=e});let s=i.querySelector(`textarea`);s.value=n.description,s.addEventListener(`input`,()=>{n.description=s.value,a.sent=!1,a.error=``,a.update?.()});let c=i.querySelector(`input[type="checkbox"]`);c.checked=n.attachDetails;let l=i.querySelector(`.media-report__link`),u=i.querySelector(`.media-report__details`),d=()=>{l.disabled=!n.attachDetails;let e=n.attachDetails&&n.showDetails;if(l.setAttribute(`aria-expanded`,String(e)),l.textContent=e?`Hide details`:`View details`,u.hidden=!e,u.replaceChildren(),e)for(let[e,t]of Object.entries(r())){let n=document.createElement(`div`),r=document.createElement(`dt`);r.textContent=e;let i=document.createElement(`dd`);i.textContent=t==null?`—`:String(t),n.append(r,i),u.append(n)}};c.addEventListener(`change`,()=>{n.attachDetails=c.checked,d()}),l.addEventListener(`click`,()=>{n.showDetails=!n.showDetails,d()}),d();let f=i.querySelector(`.media-report__send`),p=i.querySelector(`[role="status"]`);a.update=()=>{let e=!!n.issue&&n.description.trim().length>=3&&n.description.trim().length<=2e3;f.disabled=!e||a.pending||a.sent,f.textContent=a.pending?`Sending…`:a.sent?`Report sent`:`Send report`,i.setAttribute(`aria-busy`,String(a.pending));for(let e of i.querySelectorAll(`fieldset button, textarea, input, .media-report__link`))e.disabled=a.pending;l.disabled=a.pending||!n.attachDetails,p.textContent=a.error||(a.sent?`Thanks. Your report was delivered.`:``),p.hidden=!p.textContent},i.addEventListener(`submit`,async e=>{if(e.preventDefault(),a.pending||a.sent)return;let t;try{t=Je(n,r)}catch{a.error=`Unable to attach playback details. Try sending without them.`,a.update?.();return}if(t){a.pending=!0,a.error=``,a.update?.();try{await ln(t),a.sent=!0}catch(e){a.error=e instanceof Error?e.message:`Unable to send report.`}finally{a.pending=!1,a.update?.()}}}),a.update(),t.append(i)}}}function pn({quality:e,anime4k:t,filters:n,navigation:r,qualityPage:i}){function a(){let e=[],n,r=()=>{for(let n of e)n.setAttribute(`aria-checked`,String(n.dataset.value===t.value));n.textContent=t.dataset.suspended===`true`?`Original video is used for casting, AirPlay and system picture-in-picture.`:t.dataset.unavailable||([`Active`,``].includes(t.dataset.status??``)?``:t.dataset.status??``),n.hidden=!n.textContent};return{title:`Anime4K`,sync:r,rebuildOn:[t],render(i){e=[...t.options].map(e=>{let n=nt(e.value)?et[e.value].hint:`Original video`,r=Vt(e.textContent??``,e.value===t.value,()=>{t.value=e.value,t.dispatchEvent(new Event(`change`,{bubbles:!0}))},n);return r.classList.add(`media-menu__item--anime4k`),r.dataset.value=e.value,r.disabled=e.disabled,i.append(r),r}),n=Ht(``),n.setAttribute(`role`,`status`),i.append(n),r()}}}function o(){let e=[];return{title:`Video filters`,sync(){e.forEach((e,t)=>{e.querySelector(`.media-menu__hint-label`).textContent=n[K[t]].selectedOptions[0]?.textContent??``})},render(t){e=K.map(e=>{let i=n[e],a=i.getAttribute(`aria-label`),o=$(a,i.selectedOptions[0]?.textContent??``,()=>{let t=()=>{};r.open({title:a,sync:()=>t(),render(n){let r=st[e],o=Ut(a,r.min,r.max,r.step,()=>Number(i.value),e=>{i.value=String(e),i.dispatchEvent(new Event(`change`,{bubbles:!0}))},t=>`${t}${e===`hue`?`°`:`%`}`);t=o.sync;let s=Z(`Reset to default`,`media-menu__item media-subtitle-reset`);s.addEventListener(`click`,()=>{i.value=String(r.default),i.dispatchEvent(new Event(`change`,{bubbles:!0}))}),n.append(o.element,Q(),s)}})});return t.append(o),o});let i=Z(`Reset video filters`,`media-menu__item media-subtitle-reset`);i.addEventListener(`click`,()=>n.brightness.dispatchEvent(new Event(`video-filters-reset`))),t.append(Q(),i)}}}let s,c,l,u=()=>{s.querySelector(`.media-menu__hint-label`).textContent=e.selectedOptions[0]?.textContent??`Auto`,s.disabled=e.disabled||e.options.length<2,c.querySelector(`.media-menu__hint-label`).textContent=t.selectedOptions[0]?.textContent??`Off`,l.querySelector(`.media-menu__hint-label`).textContent=K.some(e=>Number(n[e].value)!==st[e].default)?`Custom`:`Default`};return{title:`Quality`,sync:u,render(e){s=$(`Resolution`,``,()=>r.open(i())),c=$(`Anime4K`,``,()=>r.open(a())),l=$(`Video filters`,``,()=>r.open(o())),e.append(s,c,l),u()}}}var mn=e=>e.selectedOptions[0]?.textContent??``;function hn(e){let t=()=>{},n=[],r=t=>{e.value=String(t),e.dispatchEvent(new Event(`change`,{bubbles:!0}))};return{title:e.getAttribute(`aria-label`)??`Equalizer`,sync(){t();for(let t of n)t.setAttribute(`aria-pressed`,String(t.dataset.decibels===e.value))},render(i){let a=Ut(e.getAttribute(`aria-label`)??`Gain`,-12,12,1,()=>Number(e.value)||0,r,ce);t=a.sync;let o=document.createElement(`div`);o.className=`media-speed__presets media-speed__presets--boost`,n=[-6,0,6].map(t=>{let n=Z(t===0?`Flat`:ce(t),`media-speed__preset`);n.dataset.decibels=String(t),n.setAttribute(`aria-pressed`,String(t===Number(e.value))),n.addEventListener(`click`,()=>r(t));let i=document.createElement(`div`);return i.className=`media-speed__preset-item`,i.append(n),o.append(i),n}),i.append(a.element,o)}}}function gn({track:e,filters:t,navigation:n,trackPage:r,boostPage:i,selectionPage:a}){let o=()=>{};function s(){let e=[];return{title:`Equalizer`,sync(){for(let{select:t,row:n}of e)n.querySelector(`.media-menu__hint-label`).textContent=mn(t),n.disabled=t.disabled},render(r){e=[`audio-bass`,`audio-treble`].map(e=>{let i=t[e],a=$(i.getAttribute(`aria-label`),mn(i),()=>n.open(hn(i)));return a.disabled=i.disabled,r.append(a),{select:i,row:a}}),r.append(Q());let i=Z(`Reset equalizer`,`media-menu__item media-subtitle-reset`);i.addEventListener(`click`,()=>{for(let{select:t}of e)t.value=`0`,t.dispatchEvent(new Event(`change`,{bubbles:!0}))}),r.append(i)}}}return{title:`Audio`,sync:()=>o(),render(c){let l=[],u=(e,t,r)=>{let i=$(e,mn(t),()=>n.open(r()));return i.disabled=t.disabled,c.append(i),l.push({select:t,row:i}),i},d=u(`Audio track`,e,r);d.disabled=e.disabled||e.options.length<2,e.options.length||(d.querySelector(`.media-menu__hint-label`).textContent=`Default`);let f,p;if(!t[`audio-boost`].closest(`label`).hidden){u(`Audio boost`,t[`audio-boost`],i),u(`Dialogue clarity`,t[`audio-clarity`],()=>a(t[`audio-clarity`])),f=$(`Equalizer`,``,()=>n.open(s())),f.disabled=t[`audio-bass`].disabled,c.append(f),u(`Volume leveling`,t[`audio-leveling`],()=>a(t[`audio-leveling`])),p=Ht(``),c.append(p),c.append(Q());let e=Z(`Reset sound filters`,`media-menu__item media-subtitle-reset`);e.addEventListener(`click`,()=>t[`audio-boost`].dispatchEvent(new Event(`audio-reset`))),c.append(e)}o=()=>{for(let{select:t,row:n}of l)n.querySelector(`.media-menu__hint-label`).textContent=mn(t)||`Default`,n.disabled=t.disabled||t===e&&e.options.length<2;f&&(f.disabled=t[`audio-bass`].disabled,f.querySelector(`.media-menu__hint-label`).textContent=Number(t[`audio-bass`].value)||Number(t[`audio-treble`].value)?`Custom`:`Flat`),p&&(p.textContent=t[`audio-boost`].dataset.audioRemote===`true`?`Sound filters apply on this device and are unavailable during casting or AirPlay.`:t[`audio-boost`].dataset.audioUnavailable===`true`?`Sound filters are unavailable in this browser.`:``,p.hidden=!p.textContent)},o()}}}function _n(e,n,r,i,a,o){let s=e.querySelector(`.vc-settings`),c=s.querySelector(`[data-settings-rows]`),l=s.querySelector(`[data-settings-submenu]`),u=s.querySelector(`.media-settings-views`),d=s.querySelector(`[data-settings-options]`),f=s.querySelector(`[data-settings-back]`),p=[...s.querySelectorAll(`select`)],m=p.find(e=>e.dataset.control===`subtitles`),h=p.find(e=>e.dataset.control===`subtitle-quality`),g=p.find(e=>e.dataset.control===`subtitle-delay`),_=p.find(e=>e.dataset.control===`quality`),v=p.find(e=>e.dataset.control===`anime4k`),y=Object.fromEntries(K.map(e=>[e,p.find(t=>t.dataset.control===e)])),b=p.find(e=>e.dataset.control===`audio`),x=Object.fromEntries(G.map(e=>[e,p.find(t=>t.dataset.control===e)])),S=s.querySelector(`.media-settings-panel`),C=t(S,`.media-menu__item, .media-menu__back`,r),w=e.querySelector(`media-time-slider`),T=e.querySelector(`media-container`),E=[],D=qe(),O=new Map,k,A,j,M=$t({details:s,menu:S,surface:T,signal:r}),N=()=>E.at(-1),P=e=>e.selectedOptions[0]?.textContent??``;function F(){let e=E.length>0,t=s.open&&E.some(e=>e.captionPreview);T.hasAttribute(`data-caption-preview`)!==t&&T.toggleAttribute(`data-caption-preview`,t),u.dataset.view=e?`submenu`:`root`,c.inert=e,l.inert=!e,c.setAttribute(`aria-hidden`,String(e)),l.setAttribute(`aria-hidden`,String(!e)),u.style.height=`${(e?l:c).scrollHeight}px`,M.update(N()?.title)}function I(){if(!s.open)return;F();let e=s.getBoundingClientRect(),t=w.getBoundingClientRect(),n=T.getBoundingClientRect();M.position()||(S.style.removeProperty(`--settings-top`),S.style.setProperty(`--settings-right`,`${e.right-t.right-8}px`),S.style.setProperty(`--settings-max-width`,`${Math.max(0,t.width)}px`),S.style.setProperty(`--settings-max-height`,`${Math.max(0,t.top-n.top-16)}px`),S.style.setProperty(`--settings-bottom`,`${e.bottom-t.top+8}px`))}function L(e=!1){C.hide();let t=N();if(t){if(A===t&&(!e||t.preserveOnRefresh)){t.sync?.(),F(),I();return}A=t,d.replaceChildren(),f.querySelector(`span`).textContent=t.title,f.setAttribute(`aria-label`,`Back from ${t.title}`),t.render(d)}else A=void 0,ee();F(),I()}function R(e){E.push(e),L(),S.scrollTop=0,(M.active?M.backButton:f).focus({preventScroll:!0})}function z(){let e=E.pop()?.title;L(),([...(E.length?d:c).querySelectorAll(`button`)].find(t=>E.length?t.dataset.menuTarget===e:t.dataset.settingControl===j)??(E.length?M.active?M.backButton:f:s.querySelector(`summary`)))?.focus({preventScroll:!0})}let B={open:R,back:z};function V(e,t=e.getAttribute(`aria-label`)??``){let n=[];return{title:t,rebuildOn:[e],render(t){n=[...e.options].map(t=>{let n=e.dataset.control===`quality`,r=Vt(n?t.dataset.qualityResolution??t.textContent??``:t.textContent??``,t.value===e.value,()=>{e.value=t.value,e.dispatchEvent(new Event(`change`,{bubbles:!0})),z()},n?t.dataset.qualityBitrate:void 0);return n&&r.classList.add(`media-menu__item--quality`),r.disabled=t.disabled,r.dataset.optionValue=t.value,r}),t.append(...n)},sync(){for(let t of n)t.setAttribute(`aria-checked`,String(t.dataset.optionValue===e.value))}}}function ee(){let t=p.filter(e=>![`subtitle-quality`,`subtitle-delay`,`anime4k`,`speed`,`autoplay`,`auto-skip`,...K,...G].includes(e.dataset.control??``)&&!e.closest(`label`).hidden).map(t=>{let n=O.get(t);if(!n){n=$(t.getAttribute(`aria-label`)??``,``,()=>{j=t.dataset.control,R(t===_?pn({quality:_,anime4k:v,filters:y,navigation:B,qualityPage:()=>V(_,`Resolution`)}):t===b?gn({track:b,filters:x,navigation:B,trackPage:()=>V(b,`Audio track`),boostPage:()=>Kt(x[`audio-boost`]),selectionPage:V}):t===m?Qt({selector:m,quality:h,delay:g,styles:i,surface:T,navigation:B,selectionPage:V,onReset:()=>L(!0)}):[`speed`,`audio-boost`].includes(t.dataset.control??``)?Kt(t):V(t))}),n.dataset.settingControl=t.dataset.control;let r=sn(e,t.dataset.control??``);r&&n.prepend(r),O.set(t,n)}n.disabled!==t.disabled&&(n.disabled=t.disabled);let r=n.querySelector(`.media-menu__label`),a=t.getAttribute(`aria-label`)??``;r.textContent!==a&&(r.textContent=a);let o=n.querySelector(`.media-menu__hint-label`),s=P(t)||(t===b?`Default`:``);return o.textContent!==s&&(o.textContent=s),n});if(!k){let t=$(`Accessibility`,``,()=>{j=`accessibility`,R(an({speed:p.find(e=>e.dataset.control===`speed`),autoplay:p.find(e=>e.dataset.control===`autoplay`),autoSkip:p.find(e=>e.dataset.control===`auto-skip`),timer:a,navigation:B,speedPage:()=>Kt(p.find(e=>e.dataset.control===`speed`))}))}),r=sn(e,`accessibility`);r&&t.prepend(r),t.dataset.settingControl=`accessibility`;let i=$(`Report a problem`,``,()=>{j=`report-problem`,R(fn(e,n,D,o))}),s=sn(e,`report-problem`);s&&i.prepend(s),i.dataset.settingControl=`report-problem`,k=[t,i]}t.push(...k);for(let e of[...c.children])t.includes(e)||e.remove();t.forEach((e,t)=>{c.children[t]!==e&&c.insertBefore(e,c.children[t]??null)})}s.addEventListener(`toggle`,()=>{s.open||(E.length=0),L()},{signal:r}),s.addEventListener(`change`,e=>{if(e.target.tagName===`INPUT`)return;let t=N();e.target===m?L(!0):t?.sync?(t.sync(),I()):L()},{signal:r}),n.addEventListener(`ratechange`,()=>{[`Speed`,`Accessibility`].includes(N()?.title??``)?N()?.sync?.():N()||L()},{signal:r}),f.addEventListener(`click`,z,{signal:r}),s.addEventListener(`keydown`,t=>{if(t.key===`Escape`){t.preventDefault(),t.stopPropagation(),E.length?z():M.active?M.close():(s.open=!1,s.querySelector(`summary`)?.focus());return}if([`INPUT`,`SELECT`,`TEXTAREA`].includes(t.target.tagName)||![`ArrowDown`,`ArrowUp`,`Home`,`End`].includes(t.key))return;let n=[...(E.length?l:c).querySelectorAll(`button:not(:disabled)`)];if(!n.length)return;t.preventDefault();let r=n.indexOf(e.ownerDocument.activeElement);n[t.key===`Home`?0:t.key===`End`?n.length-1:(r+(t.key===`ArrowDown`?1:-1)+n.length)%n.length]?.focus()},{signal:r}),e.ownerDocument.addEventListener(`pointerdown`,e=>{s.open&&!e.composedPath().includes(s)&&(s.open=!1)},{signal:r});let H=new MutationObserver(e=>{if(!s.open)return;let t=e.filter(e=>e.type!==`attributes`||e.oldValue!==e.target.getAttribute(e.attributeName));if(!t.length)return;let n=t.filter(e=>e.type===`childList`||[`hidden`,`disabled`,`label`,`value`,`data-subtitle-format`,`data-subtitle-group`].includes(e.attributeName??``));L(N()?.rebuildOn?.some(e=>n.some(t=>e.contains(t.target)))??!1)});for(let e of p)H.observe(e.closest(`label`),{childList:!0,subtree:!0,attributes:!0,attributeOldValue:!0});let U=new MutationObserver(()=>{s.open&&(F(),I())});U.observe(T,{attributes:!0,attributeFilter:[`data-mobile-layout`,`data-mobile-portrait`]});let W=new ResizeObserver(I);for(let e of[T,w,l,s,s.closest(`.media-controls`)])W.observe(e);e.ownerDocument.defaultView?.addEventListener(`resize`,I,{signal:r});let te=i.subscribe(()=>{N()?.sync?.(),I()}),ne=a?.subscribe(()=>{[`Sleep timer`,`Accessibility`].includes(N()?.title??``)&&(N()?.sync?.(),I())});return L(),()=>{M.destroy(),U.disconnect(),H.disconnect(),W.disconnect(),te(),ne?.(),T.removeAttribute(`data-caption-preview`)}}function vn(e){if(!e||typeof e!=`object`)return null;let{x:t,y:n}=e;return typeof t!=`number`||typeof n!=`number`||!Number.isFinite(t)||!Number.isFinite(n)?null:{x:Math.max(0,Math.min(1,t)),y:Math.max(0,Math.min(1,n))}}function yn(e,t,n,r,i){if(t<=0||n<=0)return e;let a=Math.min(.5,(r/2+8)/t),o=Math.min(.5,8/n),s=Math.min(1-o,(i+8)/n);return{x:Math.max(a,Math.min(1-a,e.x)),y:Math.max(s,Math.min(1-o,e.y))}}function bn(e,t,n,r,i,a){let o=vn(i.position),s,c=()=>n.hasAttribute(`data-caption-preview`),l=()=>!e.hidden&&!c();e.dataset.interactive=``,t.setAttribute(`role`,`group`),t.setAttribute(`aria-label`,`Subtitle position. Drag or use arrow keys to move. Home resets position.`),t.setAttribute(`aria-keyshortcuts`,`ArrowLeft ArrowRight ArrowUp ArrowDown Home`),t.title=`Drag subtitles to move · Double-click to reset`;function u(){let n=o!==null&&!c();if(e.toggleAttribute(`data-positioned`,n),t.tabIndex=l()&&t.childElementCount>0?0:-1,!n||!o)return;let r=e.getBoundingClientRect(),i=t.getBoundingClientRect(),a=yn(o,r.width,r.height,i.width,i.height);t.style.setProperty(`--caption-x`,`${a.x*100}%`),t.style.setProperty(`--caption-y`,`${a.y*100}%`)}function d(t){let n=s;n&&(s=void 0,e.removeAttribute(`data-dragging`),e.hasPointerCapture?.(n.id)&&e.releasePointerCapture(n.id),t?n.moved&&i.onPositionChange?.(o):(o=n.previous,a()))}function f(){d(!1),o=null,a(),i.onPositionChange?.(null)}function p(){let n=e.getBoundingClientRect(),r=t.getBoundingClientRect();return{x:n.width?(r.left+r.width/2-n.left)/n.width:.5,y:n.height?(r.bottom-n.top)/n.height:.96}}e.addEventListener(`pointerdown`,n=>{if(!l()||n.button!==0||n.isPrimary===!1||s)return;let r=n.target.closest(`.vc-caption`);if(!r)return;let i=e.getBoundingClientRect(),a=(o?t:r).getBoundingClientRect();i.width&&i.height&&(n.preventDefault(),n.stopPropagation(),s={id:n.pointerId,x:n.clientX,y:n.clientY,previous:o,moved:!1,anchor:{x:(a.left+a.width/2-i.left)/i.width,y:(a.bottom-i.top)/i.height}},e.setPointerCapture(n.pointerId),t.focus({preventScroll:!0}))},{signal:r}),e.addEventListener(`pointermove`,n=>{if(!s||n.pointerId!==s.id)return;n.preventDefault(),n.stopPropagation();let r=n.clientX-s.x,i=n.clientY-s.y;if(!s.moved&&Math.hypot(r,i)<4)return;let c=e.getBoundingClientRect();if(!c.width||!c.height)return;let l=!s.moved;s.moved=!0,o={x:s.anchor.x+r/c.width,y:s.anchor.y+i/c.height},e.setAttribute(`data-dragging`,``),l&&a();let d=t.getBoundingClientRect();o=yn(o,c.width,c.height,d.width,d.height),u()},{signal:r});for(let t of[`pointerup`,`pointercancel`,`lostpointercapture`])e.addEventListener(t,e=>{e.pointerId===s?.id&&(e.stopPropagation(),d(t===`pointerup`))},{signal:r});return e.addEventListener(`click`,e=>{e.stopPropagation()},{signal:r}),e.addEventListener(`dblclick`,e=>{l()&&(e.preventDefault(),e.stopPropagation(),f())},{signal:r}),t.addEventListener(`keydown`,n=>{if(!l())return;if(n.key===`Escape`&&s){n.preventDefault(),n.stopPropagation(),d(!1);return}if(![`Home`,`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`].includes(n.key))return;if(n.preventDefault(),n.stopPropagation(),n.key===`Home`){f();return}let r=e.getBoundingClientRect();if(!r.width||!r.height)return;let c=n.shiftKey?24:8,m=o??p();o={x:m.x+(n.key===`ArrowLeft`?-c:n.key===`ArrowRight`?c:0)/r.width,y:m.y+(n.key===`ArrowUp`?-c:n.key===`ArrowDown`?c:0)/r.height},a();let h=t.getBoundingClientRect();o=yn(o,r.width,r.height,h.width,h.height),u(),i.onPositionChange?.(o)},{signal:r}),n.addEventListener(`caption-position-reset`,f,{signal:r}),r.addEventListener(`abort`,()=>d(!1),{once:!0}),{layout:u,reset:f,cancel:()=>d(!1),get custom(){return o!==null&&!c()}}}var xn=0;function Sn(e,t,n,r={}){let i=t.ownerDocument,a=new AbortController,o=i.createElement(`div`);o.className=`vc-captions`,o.hidden=!0;let s=i.createElement(`div`);s.className=`vc-captions__stack`,o.append(s);let c=i.createElement(`style`),l=`captions-${++xn}`;e.dataset.captionId=l,t.append(o,c);let u=null,d=!1,f=!!e.webkitDisplayingFullscreen||e.webkitPresentationMode===`fullscreen`,p=!1,m=24,h=[],g=bn(o,s,t,a.signal,r,y);function _(){for(let e of h)t.style.removeProperty(e);let e=Tt(n.get());for(let[n,r]of Object.entries(e))t.style.setProperty(n,r);h=Object.keys(e);let r=n.get();c.textContent=`video[data-caption-id="${l}"]::cue {
      font-family: ${Ct(r.fontFamily)};
      font-weight: ${r.fontWeight};
      font-variant: ${r.fontFamily===`capitals`?`small-caps`:`normal`};
      font-size: ${m*r.fontSize/100}px;
      color: ${J(r.textColor,r.textOpacity)};
      background-color: ${J(r.textBg,r.textOpacity>0?r.textBgOpacity:0)};
      text-shadow: ${r.textOpacity>0&&wt(r.textShadow)||`none`};
    }`}function v(){let n=e.getBoundingClientRect(),r=t.getBoundingClientRect(),i=n.width,a=n.height;if(getComputedStyle(e).objectFit===`contain`&&e.videoWidth>0&&e.videoHeight>0){let t=Math.min(i/e.videoWidth,a/e.videoHeight);i=e.videoWidth*t,a=e.videoHeight*t}o.style.left=`${n.left-r.left+(n.width-i)/2}px`,o.style.top=`${n.top-r.top+(n.height-a)/2}px`,o.style.width=`${i}px`,o.style.height=`${a}px`,m=a*.045,t.style.setProperty(`--caption-base-font-size`,`${m}px`),_(),g.layout()}function y(){b(),g.layout()}function b(){s.replaceChildren();for(let e of[...o.querySelectorAll(`:scope > .vc-caption`)])e.remove();if(d)return;if(t.hasAttribute(`data-caption-preview`)){let e=i.createElement(`div`);e.className=`vc-caption`;let t=i.createElement(`span`);t.className=`vc-caption-text`,t.textContent=`Preview subtitles`,e.append(t),s.append(e);return}if(!u)return;let e=u.track.activeCues;if(e)for(let t=0;t<e.length;t++){let r=e[t];if(typeof r.getCueAsHTML!=`function`)continue;let a=i.createElement(`div`);a.className=`vc-caption`,a.style.textAlign=r.align||`center`;let c=i.createElement(`span`);c.className=`vc-caption-text`,c.append(r.getCueAsHTML()),a.append(c),r.line===`auto`&&r.position===`auto`&&!r.vertical&&!r.region||g.custom?(a.style.maxWidth=`${r.size}%`,(r.align===`start`||r.align===`left`)&&(a.style.alignSelf=`flex-start`),(r.align===`end`||r.align===`right`)&&(a.style.alignSelf=`flex-end`),s.append(a)):(Cn(a,r,m*n.get().fontSize/100),o.append(a))}}function x(){for(let t of e.textTracks){if(![`subtitles`,`captions`].includes(t.kind))continue;let e=t===u?.track?d?`showing`:`hidden`:`disabled`;t.mode!==e&&(t.mode=e)}}function S(n){n?.type===`webkitbeginfullscreen`?f=!0:n?.type===`webkitendfullscreen`?f=!1:n?.type===`webkitpresentationmodechanged`&&(f=e.webkitPresentationMode===`fullscreen`),d=p||f||e.webkitPresentationMode===`picture-in-picture`||i.pictureInPictureElement===e,u&&(u.default=d),x();let r=!!u||t.hasAttribute(`data-caption-preview`);o.hidden=!r||d,o.hidden&&g.cancel(),t.toggleAttribute(`data-custom-cues`,r&&!d),y()}function C(e,t=!1){p=t,u&&u!==e&&(u.default=!1,u.track.mode=`disabled`),u?.track.removeEventListener(`cuechange`,y),u?.removeEventListener(`load`,y),u=e,u?.track.addEventListener(`cuechange`,y),u?.addEventListener(`load`,y),S()}for(let t of[`webkitbeginfullscreen`,`webkitendfullscreen`,`webkitpresentationmodechanged`,`enterpictureinpicture`,`leavepictureinpicture`])e.addEventListener(t,S,{signal:a.signal});let w=()=>{d||x()};e.textTracks.addEventListener(`change`,w,{signal:a.signal}),e.textTracks.addEventListener(`addtrack`,w,{signal:a.signal});for(let t of[`loadedmetadata`,`resize`])e.addEventListener(t,v,{signal:a.signal});for(let t of[`seeked`,`timeupdate`,`emptied`])e.addEventListener(t,y,{signal:a.signal});let T=new ResizeObserver(v);T.observe(e),T.observe(t);let E=new MutationObserver(v);E.observe(e,{attributes:!0,attributeFilter:[`style`]});let D=new MutationObserver(()=>S());D.observe(t,{attributes:!0,attributeFilter:[`data-caption-preview`]});let O=n.subscribe(()=>{_(),y()});return v(),S(),{setTrack:C,resetPosition:g.reset,refresh:y,destroy(){C(null),a.abort(),T.disconnect(),E.disconnect(),D.disconnect(),O(),o.remove(),c.remove(),delete e.dataset.captionId,t.removeAttribute(`data-custom-cues`);for(let e of h)t.style.removeProperty(e);t.style.removeProperty(`--caption-base-font-size`)}}}function Cn(e,t,n){e.style.position=`absolute`;let r=t.align===`end`||t.align===`right`,i=t.align===`start`||t.align===`left`,a=t.positionAlign===`line-left`?0:t.positionAlign===`line-right`?100:t.positionAlign===`center`?50:i?0:r?100:50,o=t.position===`auto`?i?0:r?100:50:t.position;if(e.style.width=`${t.size}%`,e.style.left=`${o}%`,e.style.transform=`translateX(-${a}%)`,t.region)e.style.width=`${t.region.width}%`,e.style.left=`${t.region.viewportAnchorX}%`,e.style.top=`${t.region.viewportAnchorY}%`,e.style.transform=`translate(-${t.region.regionAnchorX}%, -${t.region.regionAnchorY}%)`;else if(typeof t.line==`number`){if(t.snapToLines)t.line<0?e.style.bottom=`${(-t.line-1)*n*1.3}px`:e.style.top=`${t.line*n*1.3}px`;else{e.style.top=`${t.line}%`;let n=t.lineAlign===`center`?50:t.lineAlign===`end`?100:0;e.style.transform+=` translateY(-${n}%)`}}else e.style.bottom=`4%`;t.vertical&&(e.style.writingMode=t.vertical===`rl`?`vertical-rl`:`vertical-lr`)}function wn(e,t){let n=navigator.mediaSession;if(!n)return()=>{};let r=[],i=n.playbackState,a=()=>{if(n.playbackState=e.paused||e.ended?`paused`:`playing`,typeof n.setPositionState==`function`)try{Number.isFinite(e.duration)&&e.duration>0?n.setPositionState({duration:e.duration,position:Math.max(0,Math.min(e.duration,e.currentTime)),playbackRate:e.playbackRate>0?e.playbackRate:1}):n.setPositionState()}catch{}},o=(t,n=!1)=>{if(!Number.isFinite(t))return;let r=Number.isFinite(e.duration)?e.duration:1/0,i=Math.max(0,Math.min(r,t));n&&typeof e.fastSeek==`function`?e.fastSeek(i):e.currentTime=i,a()},s={play:()=>{e.play().catch(()=>{})},pause:()=>e.pause(),seekbackward:t=>o(e.currentTime-(t.seekOffset??10)),seekforward:t=>o(e.currentTime+(t.seekOffset??10)),seekto:e=>{e.seekTime!==void 0&&o(e.seekTime,e.fastSeek)}};for(let[e,t]of Object.entries(s))try{n.setActionHandler(e,t),r.push(e)}catch{}let c=[`loadedmetadata`,`durationchange`,`ratechange`,`timeupdate`,`seeked`,`play`,`pause`,`ended`];for(let n of c)e.addEventListener(n,a,{signal:t});let l=!1,u=()=>{if(!l){l=!0;for(let t of c)e.removeEventListener(t,a);for(let e of r)try{n.setActionHandler(e,null)}catch{}n.playbackState=i;try{n.setPositionState?.()}catch{}}};return t.addEventListener(`abort`,u,{once:!0}),a(),u}function Tn({video:e,surface:t,styles:n,signal:r,setPresentation:i,getTrack:a,notify:o}){let s=t.querySelector(`media-pip-button`),c=e.ownerDocument,l=c.createElement(`canvas`);if(!s||`WebKitPlaybackTargetAvailabilityEvent`in globalThis||!c.pictureInPictureEnabled||typeof e.requestPictureInPicture!=`function`||typeof l.captureStream!=`function`)return()=>{};let u,d,f,p=!1,m=!1,h=0,g=s.getAttribute(`label`),_=()=>{h++,m=!1,p=!1,s.removeAttribute(`data-captioned-pip`),g===null?s.removeAttribute(`label`):s.setAttribute(`label`,g),d!==void 0&&e.cancelVideoFrameCallback(d),d=void 0,f!==void 0&&clearInterval(f),f=void 0;let t=u;u=void 0,t?.events.abort(),t?.video.pause(),t&&(t.video.srcObject=null,t.stream.getTracks().forEach(e=>e.stop()),t.video.remove()),i(!1)};async function v(){if(m&&c.pictureInPictureElement===u?.video){await c.exitPictureInPicture();return}if(p||r.aborted||e.readyState<2)throw new DOMException(`Picture-in-picture is not ready`,`InvalidStateError`);p=!0;let g=++h;try{let v=l.getContext(`2d`,{alpha:!1});if(!v)throw Error(`Canvas rendering is unavailable.`);let y=c.createElement(`video`);y.muted=!0,y.playsInline=!0,y.setAttribute(`aria-hidden`,`true`),y.dataset.captionedPipVideo=``,y.style.cssText=`position:absolute;width:1px;height:1px;opacity:0;pointer-events:none`,i(!0);let b=()=>{if(r.aborted||g!==h)return;let t=Math.min(1280,e.videoWidth||1280),i=Math.round(t*(e.videoHeight||720)/(e.videoWidth||1280));(l.width!==t||l.height!==i)&&(l.width=t,l.height=i),v.drawImage(e,0,0,t,i),En(v,a(),n)};b();let x=l.captureStream(30),S=new AbortController;u={video:y,stream:x,events:S};let C=new Promise((e,t)=>{let n=setTimeout(()=>t(Error(`PiP video did not become ready.`)),4e3);y.addEventListener(`loadedmetadata`,()=>{clearTimeout(n),e()},{once:!0,signal:S.signal}),S.signal.addEventListener(`abort`,()=>{clearTimeout(n),t(new DOMException(`PiP closed`,`AbortError`))},{once:!0}),y.addEventListener(`error`,()=>{clearTimeout(n),t(Error(`PiP video could not load.`))},{once:!0,signal:S.signal})});y.srcObject=x,t.append(y);let w=()=>{if(!(r.aborted||g!==h)){try{b()}catch(e){_(),o(`Unable to render picture-in-picture captions`),console.error(e);return}typeof e.requestVideoFrameCallback==`function`&&(d=e.requestVideoFrameCallback(w))}};if(w(),f=setInterval(()=>{try{b()}catch(e){_(),o(`Unable to render picture-in-picture captions`),console.error(e)}},typeof e.requestVideoFrameCallback==`function`?250:33),await C,r.aborted||g!==h||(await y.play(),r.aborted||g!==h)||(await y.requestPictureInPicture(),r.aborted||g!==h))return;m=!0,p=!1,s?.setAttribute(`data-captioned-pip`,``),s?.setAttribute(`label`,`Exit picture-in-picture`),y.addEventListener(`leavepictureinpicture`,_,{once:!0,signal:S.signal}),wn(e,S.signal),e.addEventListener(`seeked`,b,{signal:S.signal});let T=()=>{e.paused?y.pause():y.play().catch(()=>{})};e.addEventListener(`play`,T,{signal:S.signal}),e.addEventListener(`pause`,T,{signal:S.signal}),e.addEventListener(`ended`,T,{signal:S.signal}),y.addEventListener(`pause`,()=>{m&&!e.paused&&e.pause()},{signal:S.signal}),y.addEventListener(`play`,()=>{m&&e.paused&&e.play().catch(()=>{})},{signal:S.signal}),T()}catch(e){if(g!==h||r.aborted)return;throw _(),console.error(`Captioned PiP failed`,e),o(`Unable to open captioned picture-in-picture. Try again.`),e}}s.addEventListener(`click`,e=>{e.preventDefault(),e.stopImmediatePropagation(),v().catch(()=>{})},{capture:!0,signal:r});for(let e of[`keydown`,`keyup`])s.addEventListener(e,t=>{[`Enter`,` `].includes(t.key)&&(t.preventDefault(),t.stopImmediatePropagation(),e===`keydown`&&!t.repeat&&v().catch(()=>{}))},{capture:!0,signal:r});return e.addEventListener(`emptied`,_,{signal:r}),t.addEventListener(`kowaii:request-pip`,e=>{e.preventDefault();let{enabled:t,resolve:n,reject:r}=e.detail;t&&m||!t&&!c.pictureInPictureElement?n():(!t&&!m?c.exitPictureInPicture():v()).then(n,r)},{signal:r}),_}function En(e,t,n){if(!t||![`subtitles`,`captions`].includes(t.kind)||t.mode===`disabled`||!t.activeCues)return;let r=n.get(),{width:i,height:a}=e.canvas,o=a*.045*r.fontSize/100;if(o<=0||r.textOpacity<=0)return;e.save(),e.font=`${r.fontWeight} ${o}px ${Ct(r.fontFamily)}`,e.textAlign=`center`,e.textBaseline=`bottom`,e.lineJoin=`round`,e.strokeStyle=`#000`,e.lineWidth=o*xt(r.textBorder)*2,e.fillStyle=J(r.textColor,r.textOpacity);let s=[];for(let n of Array.from(t.activeCues)){if(typeof n.getCueAsHTML!=`function`)continue;let t=n.getCueAsHTML();for(let e of t.querySelectorAll(`br`))e.replaceWith(`
`);for(let n of(t.textContent??``).split(`
`)){let t=``;for(let r of n.split(/\s+/)){let n=t?`${t} ${r}`:r;t&&e.measureText(n).width>i*.9?(s.push(t),t=r):t=n}t&&s.push(t)}}s.forEach((t,n)=>{let c=a*.96-(s.length-n-1)*o*1.3,l=Math.min(i*.94,e.measureText(t).width+o*.32);for(let[t,n]of[[r.displayBg,r.displayBgOpacity],[r.textBg,r.textBgOpacity]])n<=0||(e.fillStyle=J(t,n),e.fillRect((i-l)/2,c-o*1.1,l,o*1.3));e.fillStyle=J(r.textColor,r.textOpacity),e.lineWidth>0&&e.strokeText(t,i/2,c,i*.94),e.fillText(t,i/2,c,i*.94)}),e.restore()}function Dn(e){let{video:t,surface:r,captionStyles:i,tracks:a,fonts:o,selector:s,qualitySelector:c,delaySelector:l,toggleButton:u,signal:d,notify:m}=e,h=p(),g=o,_=Ae(a,h),v=je(_),y=je(_,e.savedSelection),b=new Map,x=null,S=new WeakMap,C=[],w=r&&i?Sn(t,r,i,e.captionPlacement):void 0,T=Number(l?.value)||0,E=0,D=e=>{let t=new Option(e.label,e.id);t.dataset.subtitleLanguage=e.label,t.dataset.subtitleFormat=e.format,t.dataset.subtitleGroup=e.id.replace(/^(ass|vtt):/,``),s.add(t)};s.closest(`label`).hidden=!1,c.replaceChildren(...Object.keys(f).map(e=>new Option(e,e))),c.value=`High`;let O,k,A=0,j=`-1`,M=`-1`,N=`High`,P=()=>t.ownerDocument.pictureInPictureElement===t||t.webkitPresentationMode===`picture-in-picture`,F=P();function I(){k?.abort(),k=void 0,O&&=(O.destroy(),void 0)}async function L(e){let t=Me(_,e);t?(m(`Using compatible subtitles`),await R(t.id)):m(`Unable to load subtitles. Try another subtitle track`)}async function R(e){let r=_.find(t=>t.id===e);j=r?.id??`-1`,s.value=j;let i=r?.format??`off`;s.dataset.subtitleFormat!==i&&(s.dataset.subtitleFormat=i),r&&(M=r.id);let a=!!r;u.toggleAttribute(`data-active`,a),u.setAttribute(`aria-pressed`,String(a)),u.setAttribute(`aria-label`,a?`Disable captions`:`Enable captions`);let o=++A;I(),w?.setTrack(null),x=null;for(let e of b.values())e.track.mode=`disabled`;let l=r?.format===`ass`;c.disabled!==!l&&(c.disabled=!l);let f=c.closest(`label`);if(f.hidden!==!l&&(f.hidden=!l),!(d.aborted||!r||t.readyState<1))try{let e=F&&r.format===`ass`?Me(_,r):r;if(!e){m(`This subtitle has no VTT version for picture-in-picture`);return}if(e.format===`ass`){let{createAssRenderer:e}=await n(async()=>{let{createAssRenderer:e}=await import(`./ass-renderer.js`);return{createAssRenderer:e}},__vite__mapDeps([9,10,11]));if(d.aborted||o!==A)return;k=new AbortController;let i=await e({video:t,track:{url:r.url,fonts:g},quality:N,signal:AbortSignal.any([d,k.signal]),timeOffset:T,onError:()=>{!d.aborted&&o===A&&L(r)}});if(d.aborted||o!==A){i.destroy();return}if(O=i,await i.ready,d.aborted||o!==A)return;i.setQuality(N)}else{let n=e.id,r=b.get(n);if(!r){let i=await ke(e.url,t.ownerDocument.baseURI,t.crossOrigin,d);if(d.aborted||o!==A)return;r=document.createElement(`track`),r.kind=`subtitles`,r.label=`${e.label} · VTT`,r.src=i,r.default=!1,r.addEventListener(`error`,()=>{r.track.mode!==`disabled`&&!d.aborted&&m(`Unable to load subtitles`)},{signal:d}),r.addEventListener(`load`,()=>{B(r),w?.refresh()},{signal:d}),t.appendChild(r),b.set(n,r)}r.track.mode=F||!w?`showing`:`hidden`,B(r),x=r,w?.setTrack(r,F)}}catch(e){if(d.aborted||o!==A)return;I(),console.error(`Subtitle loading failed`,e),r.format===`ass`?await L(r):m(`Unable to load subtitles`)}}t.addEventListener(`emptied`,()=>{A++,I(),w?.setTrack(null),x=null;for(let e of b.values())e.remove();b.clear()},{signal:d}),t.addEventListener(`loadedmetadata`,()=>void R(j),{signal:d});let z=e=>{let t=e.type===`enterpictureinpicture`||e.type!==`leavepictureinpicture`&&P();F!==t&&(F=t,R(j))};for(let e of[`enterpictureinpicture`,`leavepictureinpicture`,`webkitpresentationmodechanged`])t.addEventListener(e,z,{signal:d});u.addEventListener(`click`,()=>{_.length&&(s.value=j===`-1`?M:`-1`,s.dispatchEvent(new Event(`change`,{bubbles:!0})))},{signal:d}),s.addEventListener(`change`,()=>void R(s.value),{signal:d}),s.addEventListener(`subtitle-reset`,()=>{w?.resetPosition(),i?.reset(),s.value=v,s.dispatchEvent(new Event(`change`,{bubbles:!0})),c.value=`High`,c.dispatchEvent(new Event(`change`,{bubbles:!0})),l&&(l.value=`0`,l.dispatchEvent(new Event(`change`,{bubbles:!0})))},{signal:d});function B(e){let t=e.track.cues;if(t)for(let e=0;e<t.length;e++){let n=t[e],r=S.get(n);r||(r=[n.startTime,n.endTime],S.set(n,r));try{n.startTime=Math.max(0,r[0]+T),n.endTime=Math.max(n.startTime,r[1]+T)}catch{}}}l?.addEventListener(`change`,()=>{if(T=Number(l.value)||0,_.find(e=>e.id===j)?.format===`ass`)R(j);else{for(let e of b.values())B(e);w?.refresh()}},{signal:d});async function V(e){let t=e.name.split(`.`).pop()?.toLowerCase();if(![`srt`,`vtt`,`ass`,`ssa`].includes(t??``))return m(`Unsupported subtitle file`),!1;let n=t===`ass`||t===`ssa`;if(n&&h)return m(`Choose SRT or VTT subtitles on iOS`),!1;let r=e;if(t===`srt`){let t=(await e.text()).replace(/^\uFEFF/,``).replace(/^(\d+)\s*\r?\n/gm,``).replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,`$1.$2`);r=new Blob([`WEBVTT\n\n${t}`],{type:`text/vtt`})}d.throwIfAborted();let i=URL.createObjectURL(r);C.push(i);let a={id:`local:${++E}`,format:n?`ass`:`vtt`,url:i,label:e.name,default:!1,local:!0,trackIndex:-1};return _.push(a),u.disabled=!1,D(a),s.value=a.id,s.dispatchEvent(new Event(`change`,{bubbles:!0})),!0}let ee=e=>{d.aborted||(console.error(`Local subtitle load failed`,e),m(`Unable to load subtitle file`))};s.addEventListener(`subtitlefile`,e=>{let t=e.detail;t&&V(t).catch(ee)},{signal:d}),s.addEventListener(`subtitleload`,e=>{let{file:t,resolve:n,reject:r}=e.detail;V(t).then(e=>e?n(s.value):r(Error(`Unsupported subtitle format`)),r)},{signal:d});let H=r??t.parentElement;H?.addEventListener(`dragover`,e=>{e.dataTransfer?.types.includes(`Files`)&&e.preventDefault()},{signal:d}),H?.addEventListener(`drop`,e=>{let t=e.dataTransfer?.files[0];t&&/\.(srt|vtt|ass|ssa)$/i.test(t.name)&&(e.preventDefault(),V(t).catch(ee))},{signal:d}),c.addEventListener(`change`,()=>{let e=c.value;if(!Object.hasOwn(f,e))return;let t=e,n=N===`Minimal`!=(t===`Minimal`);if(N=t,n&&_.find(e=>e.id===j)?.format===`ass`){R(j);return}let r=O;r&&r.setQuality(N)},{signal:d});let U=r&&i?Tn({video:t,surface:r,styles:i,signal:d,notify:m,getTrack:()=>x?.track??null,setPresentation(e){F!==e&&(F=e,R(j))}}):void 0;function W(t,n){g=n,_=Ae(t,h),v=je(_),y=je(_,e.savedSelection),j=y,M=y===`-1`?_[0]?.id??`-1`:y,A++,I(),w?.setTrack(null),x=null;for(let e of b.values())e.remove();b.clear(),s.replaceChildren(new Option(`Off`,`-1`)),_.forEach(D),s.value=y,u.disabled=_.length===0,R(y)}return W(a,o),{setTracks:W,destroy(){U?.(),A++,I(),w?.destroy();for(let e of b.values())e.remove();for(let e of C)URL.revokeObjectURL(e)}}}function On({video:e,surface:t,selectors:n,signal:r,notify:i}){let a=ue(),o=G.map(e=>n[e]),s,c,l=!1,u=!1,d=typeof navigator<`u`&&!!navigator.userActivation?.hasBeenActive,f=!1;for(let e of G){let t=n[e];t.replaceChildren(...le(e).map(e=>new Option(e.label,e.value))),t.value=ae[e],t.closest(`label`).hidden=!a}function p(){let t=new a,n,r=[];try{let i=t.createGain();r.push(i);let a=t.createBiquadFilter();a.type=`highpass`,r.push(a);let o=t.createBiquadFilter();o.type=`peaking`,r.push(o);let s=t.createBiquadFilter();s.type=`lowshelf`,r.push(s);let c=t.createBiquadFilter();c.type=`highshelf`,r.push(c);let l=t.createGain();r.push(l);let u=t.createDynamicsCompressor();return r.push(u),a.frequency.value=0,a.Q.value=.707,o.frequency.value=2500,o.Q.value=.8,o.gain.value=0,s.frequency.value=150,s.gain.value=0,c.frequency.value=5e3,c.gain.value=0,i.connect(a),a.connect(o),o.connect(s),s.connect(c),c.connect(l),l.connect(t.destination),u.connect(t.destination),n=t.createMediaElementSource(e),n.connect(i),r.push(n),{context:t,source:n,preamp:i,rumble:a,presence:o,bass:s,treble:c,boost:l,compressor:u,leveling:!1,nodes:r}}catch(e){for(let e of r)e.disconnect();throw n?(n.disconnect(),n.connect(t.destination),c={context:t,source:n},t.resume().catch(console.error)):t.close().catch(console.error),e}}function m(){let e=s?.context??c?.context;!e||f||u||r.aborted||e.state===`running`||e.resume().catch(e=>{!r.aborted&&!u&&(console.error(`Audio processing could not resume`,e),i(`Tap play to enable sound filters`))})}function h(){for(let e of G)n[e].value=ae[e]}function g(){if(!a||l||f||u||r.aborted)return;let e=Math.max(1,Math.min(2,Number(n[`audio-boost`].value)||1)),t=oe[n[`audio-clarity`].value]??oe.off,c=Math.max(-12,Math.min(12,Number(n[`audio-bass`].value)||0)),g=Math.max(-12,Math.min(12,Number(n[`audio-treble`].value)||0)),_=se[n[`audio-leveling`].value]??se.off;if(d&&(s||e!==1||t!==oe.off||c!==0||g!==0||_!==se.off))try{s??=p();let{context:n}=s,r=(e,t)=>e.setTargetAtTime(t,n.currentTime,.02);r(s.preamp.gain,10**(-Math.max(0,c,g,t.presence)/20)),r(s.rumble.frequency,t.cutoff),r(s.presence.gain,t.presence),r(s.bass.gain,c),r(s.treble.gain,g),r(s.boost.gain,e);let i=_!==se.off;s.leveling!==i&&(s.boost.disconnect(),s.boost.connect(i?s.compressor:n.destination),s.leveling=i);for(let e of[`threshold`,`knee`,`ratio`,`attack`,`release`])r(s.compressor[e],_[e]);m()}catch(e){l=!0,h(),s&&(s.source.disconnect(),s.source.connect(s.context.destination),m());for(let e of o)e.disabled=!0;n[`audio-boost`].dataset.audioUnavailable=`true`,console.error(`Audio processing initialization failed`,e),i(`Sound filters are unavailable in this browser`),n[`audio-boost`].dispatchEvent(new Event(`change`,{bubbles:!0}))}}function _(){f=!!t.querySelector(`[data-control="cast"][data-cast-state="connected"], media-airplay-button[data-airplay-state="connected"]`)||!!e.webkitCurrentPlaybackTargetIsWireless;for(let e of o)e.disabled!==(f||l||!a)&&(e.disabled=f||l||!a);n[`audio-boost`].dataset.audioRemote=String(f),f||g()}for(let e of o)e.addEventListener(`change`,g,{signal:r});n[`audio-boost`].addEventListener(`audio-reset`,()=>{h(),n[`audio-boost`].dispatchEvent(new Event(`change`,{bubbles:!0}))},{signal:r});let v=()=>{d=!0,g(),m()};t.addEventListener(`pointerdown`,v,{signal:r}),t.addEventListener(`keydown`,v,{signal:r}),e.addEventListener(`play`,()=>{g(),m()},{signal:r}),e.addEventListener(`webkitcurrentplaybacktargetiswirelesschanged`,_,{signal:r});let y=new MutationObserver(_);return y.observe(t,{subtree:!0,attributes:!0,attributeFilter:[`data-cast-state`,`data-airplay-state`]}),_(),()=>{if(u=!0,y.disconnect(),s){for(let e of s.nodes)e.disconnect();s.context.close().catch(console.error)}c&&(c.source.disconnect(),c.context.close().catch(console.error))}}async function kn(e,{fileName:t=`Episode-shot`,onError:n}={}){if(!e?.videoWidth||!e.videoHeight||e.readyState<2)return!1;try{let n=document.createElement(`canvas`);n.width=e.videoWidth,n.height=e.videoHeight;let r=n.getContext(`2d`);if(!r)throw Error(`Canvas rendering is unavailable`);r.drawImage(e,0,0,n.width,n.height);let i=await new Promise((e,t)=>{n.toBlob(n=>{n?e(n):t(Error(`Screenshot encoding failed`))},`image/png`)}),a=URL.createObjectURL(i),o=document.createElement(`a`);try{o.href=a,o.download=`${t.replace(/\.png$/i,``).trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g,`_`).replace(/\s+/g,`_`)||`Episode-shot`}.png`,document.body.appendChild(o),o.click()}finally{o.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e3)}return!0}catch(e){return console.warn(`Screenshot unavailable for this stream`,e),n?.(`Couldn't capture a screenshot from this server.`),!1}}var An=e=>`kowaii:player-preferences:${encodeURIComponent(e)}`;function jn(e){try{let t=localStorage.getItem(An(e)),n=t?JSON.parse(t):null;return n&&typeof n==`object`&&!Array.isArray(n)?n:{}}catch{return{}}}function Mn(e,t){try{localStorage.setItem(An(e),JSON.stringify(t))}catch{}}function Nn(e,{sources:t=[],autoplay:n=!1,thumbnailVtt:r=null,tracks:i=[],fonts:a=[],poster:o=null,preferenceId:s=`default`,language:c=`sub`,navigation:l,chapters:u=[]}){let d=new AbortController,{signal:f}=d,p=[...u],{element:m,media:g,video:_,surface:v,ios:y,control:b,feedback:x,captureButton:S,autoplaySelector:C,castButton:w}=te(e,f),T=jn(s),E=Et(T.captionStyles),D=vn(T.captionPosition),O=T.controls??{},k=()=>Mn(s,{autoplay:C.value===`on`,volume:_.volume,muted:_.muted,playbackRate:_.playbackRate,loop:_.loop,theater:v.hasAttribute(`data-theater`),captionStyles:E.get(),captionPosition:D,controls:Object.fromEntries([...e.querySelectorAll(`select[data-control]`)].filter(e=>e.dataset.control!==`source`).map(e=>[e.dataset.control,e.value]))}),A=[x.destroy,E.subscribe(k)];function j(e){x.show(e),v.dispatchEvent(new CustomEvent(`kowaii:notification`,{detail:{message:e}}))}try{o&&(m.setAttribute(`poster`,o),y||(_.poster=o));let s=new URL(window.location.href).searchParams.has(`autostart`)?n:T.autoplay??n;g.autoplay=s,g.toggleAttribute(`autoplay`,s),g.muted=T.muted??!1,_.defaultMuted=g.muted,T.volume!==void 0&&Number.isFinite(T.volume)&&(_.volume=Math.max(0,Math.min(1,T.volume))),T.playbackRate!==void 0&&Number.isFinite(T.playbackRate)&&T.playbackRate>=.25&&T.playbackRate<=3&&(_.playbackRate=T.playbackRate),_.loop=T.loop??!1,T.theater&&v.setAttribute(`data-theater`,``),C.value=s?`on`:`off`,C.addEventListener(`change`,()=>{let e=C.value===`on`;g.autoplay=e,g.toggleAttribute(`autoplay`,e),k(),e&&g.source&&g.play().catch(e=>{f.aborted||j(e instanceof DOMException&&e.name===`NotAllowedError`?`Playback was blocked. Press play to start.`:`Unable to start playback`)})},{signal:f});let u=Te({player:m,button:w,supported:h(),signal:f,state:()=>m.store.state,subscribe:e=>m.store.subscribe(e),notify:j});A.push(u.destroy),A.push(be(e,_,v,l,f)),A.push(Re(_,e.querySelector(`media-time-slider`),p,f));let d=!1,P=t=>{if(e.querySelector(`.vc-preview .vc-preview__frame`).hidden=!t,!t||d)return;d=!0;let n=document.createElement(`track`);n.kind=`metadata`,n.label=`thumbnails`,n.dataset.sourceUrl=new URL(t,_.ownerDocument.baseURI).href,n.default=!0,n.addEventListener(`error`,()=>console.warn(`Storyboard thumbnails failed to load`),{signal:f}),_.appendChild(n),n.track.mode=`hidden`,A.push(Ie({video:_,surface:v,storyboard:n,signal:f})),ke(t,_.ownerDocument.baseURI,_.crossOrigin,f).then(e=>{f.aborted||(n.src=e)}).catch(()=>{f.aborted||console.warn(`Storyboard thumbnails failed to load`)})};P(r);let F=ie({media:g,video:_,sources:t,selector:b(`source`),language:c,ios:y,signal:f,notify:j,setCastSource:u.setSource});_e(_,v,b(`aspect-ratio`),f),A.push(pe({root:e,element:m,media:g,video:_,ios:y,language:c,preferredQuality:O.quality,signal:f,onEngineChange:F.syncEngine}));let I=b(`speed`);I.replaceChildren(...Array.from({length:56},(e,t)=>Number((.25+t*.05).toFixed(2))).map(e=>new Option(`${e.toFixed(2)}×`,String(e)))),I.value=String(_.playbackRate),O.speed&&[...I.options].some(e=>e.value===O.speed)&&(I.value=O.speed),I.addEventListener(`change`,()=>{g.playbackRate=Number(I.value)},{signal:f}),_.addEventListener(`ratechange`,()=>{I.value=String(_.playbackRate),k()},{signal:f});let L=b(`subtitles`),R=b(`subtitle-quality`),z=b(`subtitle-delay`);z.replaceChildren(...Array.from({length:81},(e,t)=>Number((-10+t*.25).toFixed(2))).map(e=>new Option(`${e}s`,String(e)))),z.value=O[`subtitle-delay`]??`0`;let B=Dn({video:_,surface:v,captionStyles:E,captionPlacement:{position:D,onPositionChange(e){D=e,k()}},tracks:i,fonts:a,selector:L,savedSelection:O.subtitles,toggleButton:e.querySelector(`[data-control="captions"]`),qualitySelector:R,delaySelector:z,signal:f,notify:j});A.push(B.destroy);let V=Object.fromEntries(G.map(e=>[e,b(e)]));A.push(On({video:_,surface:v,selectors:V,signal:f,notify:j}));let ee=Object.fromEntries(K.map(e=>[e,b(e)]));A.push(ct({video:_,surface:v,anime4k:b(`anime4k`),filters:ee,signal:f,notify:j}));for(let t of e.querySelectorAll(`select[data-control]`)){if(t.dataset.control===`source`)continue;if([`audio`,`autoplay`].includes(t.dataset.control??``)){t.addEventListener(`change`,k,{signal:f});continue}let e=O[t.dataset.control??``];e!==void 0&&[...t.options].some(n=>n.value===e&&(t.dataset.control!==`anime4k`||!n.disabled))&&(t.value=e,t.dispatchEvent(new Event(`change`,{bubbles:!0}))),t.addEventListener(`change`,k,{signal:f})}v.addEventListener(`volumechange`,k,{signal:f}),_.addEventListener(`volumechange`,k,{signal:f}),Ve({video:_,selector:b(`auto-skip`),chapters:p,signal:f,seek:e=>{g.currentTime=e},notify:j}),He({video:_,button:e.querySelector(`[data-skip-chapter]`),chapters:p,signal:f,seek:e=>{g.currentTime=e},notify:j});let H=tn({pause:()=>g.pause(),onExpire:()=>j(`Sleep timer finished`),document:e.ownerDocument});A.push(H.destroy);let U=$e(_,e,f,{episode:l?.current?{...l.current,number:l.route.episode,externalId:l.route.id,server:l.route.server,language:l.route.language}:void 0,stream:()=>({engine:g.engine?`hls.js`:`Native HLS`,bitrate:g.engine?.levels[g.engine.currentLevel]?.bitrate??null})});A.push(_n(e,_,f,E,H,U)),jt(e,f),Ne(e,f),ut(e,f,x),A.push(Nt(e)),A.push(De(e,f)),A.push(Oe(e,f));let W=()=>{S.disabled=_.readyState<2||!_.videoWidth};for(let e of[`loadeddata`,`loadedmetadata`,`emptied`])_.addEventListener(e,W,{signal:f});W(),S.addEventListener(`click`,()=>{M()},{signal:f}),g.addEventListener(`error`,()=>{console.error(`Video playback failed`,g.error),j(`Unable to play this stream`)},{signal:f});let te=At({root:e,surface:v,video:_,media:g,signal:f,captionStyles:E,sleepTimer:H,episode:l,chapters:p,capture:M,collectDetails:U,persist:k,lockControls:()=>m.store.state.requestControlsLock()});dt(_,l?.route.timestamp,e=>{g.currentTime=e},f);let ne=e=>{f.aborted||(p.splice(0,p.length,...e.chapters),B.setTracks(e.tracks,e.fonts),P(e.thumbnailVtt),F.setSources(e.sources))};return t.length>0&&ne({sources:t,tracks:i,fonts:a,thumbnailVtt:r,chapters:p}),{element:m,media:g,video:_,api:te,capture:M,setEntry:ne,destroy:N}}catch(e){throw N(),e}function M(e){return f.aborted?Promise.resolve(!1):kn(_,{fileName:e,onError:j})}function N(){if(!f.aborted){d.abort();for(let e of A.reverse())e();g.pause(),g.source=null,m.remove(),m.destroy()}}}export{Nn as createPlayer};