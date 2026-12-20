const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/mount.js","assets/embed-route.js","assets/preload-helper.js","assets/protocol.js","assets/mount.css","assets/base.css"])))=>i.map(i=>d[i]);
import"./modulepreload-polyfill.js";import{t as e}from"./preload-helper.js";var t=`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="robots" content="noindex" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <title>File not found — Kowaii</title>
    <style>
      :root {
        color-scheme: light;
        font-family: Arial, sans-serif;
        background: #f7f7f7;
        color: #161616;
        -webkit-font-smoothing: antialiased;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        min-height: 100svh;
        display: grid;
        place-items: center;
        text-align: center;
      }
      main {
        width: 100%;
        max-width: 588px;
        padding: 24px;
        transform: translateY(-20px);
      }
      svg {
        display: block;
        width: 150px;
        height: 150px;
        margin: 0 auto;
      }
      h1 {
        font-size: 34px;
        font-weight: 700;
        margin: 34px 0 20px;
        line-height: 1.2;
      }
      p {
        font-size: 15px;
        color: #333;
        line-height: 24px;
        margin: 0;
      }
      @media (max-height: 360px) {
        main {
          padding: 20px;
          transform: none;
        }
        svg {
          width: 90px;
          height: 90px;
        }
        h1 {
          font-size: 28px;
          margin: 16px 0 12px;
        }
      }
    </style>
  </head>
  <body>
    <main>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="150"
        height="150"
        viewBox="0 0 32 32"
        fill-rule="evenodd"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="a"
            x1="0"
            x2="1"
            y1="0"
            y2="0"
            gradientTransform="matrix(32 32 -32 32 0 0)"
            gradientUnits="userSpaceOnUse"
          >
            <stop stop-color="#008da7" offset="0" />
            <stop stop-color="#008da7" offset="1" />
          </linearGradient>
        </defs>
        <path
          fill="url(#a)"
          d="M31 6.2c0-.583-.232-1.143-.644-1.556A2.205 2.205 0 0 0 28.8 4H3.2c-.583 0-1.143.232-1.556.644A2.205 2.205 0 0 0 1 6.2v19.6c0 .583.232 1.143.644 1.556.413.412.973.644 1.556.644h25.6c.583 0 1.143-.232 1.556-.644.412-.413.644-.973.644-1.556zM3 8v17.8c0 .053.021.104.059.141A.197.197 0 0 0 3.2 26h25.6a.197.197 0 0 0 .141-.059A.197.197 0 0 0 29 25.8V9h-6.717c-.341 0-.678-.08-.984-.232l-1.493-.747A.197.197 0 0 0 19.717 8zm8.553 14.894 1.463.732c.619.31 1.349.31 1.968 0l.927-.463a.2.2 0 0 1 .178 0l.927.463c.619.31 1.349.31 1.968 0l1.463-.732a1 1 0 1 0-.894-1.788l-1.464.731a.2.2 0 0 1-.178 0l-.927-.463a2.199 2.199 0 0 0-1.968 0l-.927.463a.2.2 0 0 1-.178 0l-1.464-.731a1 1 0 1 0-.894 1.788zm8.533-6.394-.793.793a1 1 0 0 0 1.414 1.414l.793-.793.793.793a1 1 0 0 0 1.414-1.414l-.793-.793.793-.793a1 1 0 0 0-1.414-1.414l-.793.793-.793-.793a1 1 0 0 0-1.414 1.414zm-11 0-.793.793a1 1 0 0 0 1.414 1.414l.793-.793.793.793a1 1 0 0 0 1.414-1.414l-.793-.793.793-.793a1 1 0 0 0-1.414-1.414l-.793.793-.793-.793a1 1 0 0 0-1.414 1.414z"
        />
      </svg>
      <h1>We're Sorry!</h1>
      <p>
        We can't find the file you are looking for. It maybe got deleted by the owner or was removed due a
        copyright violation.
      </p>
    </main>
  </body>
</html>
`;if(window.self===window.top){let e=new DOMParser().parseFromString(t,`text/html`);document.title=e.title,document.head.replaceChildren(...e.head.childNodes),document.body.replaceChildren(...e.body.childNodes)}else{if(!window.__vct_e__?.error){let e=document.createElement(`script`);e.src=`/runtime.js`,e.async=!0,document.head.append(e)}let[{mountApp:t}]=await Promise.all([e(()=>import(`./mount.js`),__vite__mapDeps([0,1,2,3,4])),e(()=>Promise.resolve({}),__vite__mapDeps([5]))]),n=document.querySelector(`#app`);if(!n)throw Error(`Missing app container`);t(n)}