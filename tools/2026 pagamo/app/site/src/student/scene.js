// 標題畫面的 2D 背景（立刻出現；電腦夠快時再換成慢慢移動的 3D 地圖）
import ken from "./img/ken.webp";
import zunbo from "./img/zunbo.webp";
import shuiling from "./img/shuiling.webp";
import station from "./img/station.webp";
import tree from "./img/tree.webp";

export const PORTRAIT = { ken, zunbo, shuiling };

const car = (x, front) => `<g transform="translate(${x} 0)">
  <rect x="0" y="0" width="150" height="46" rx="${front ? 14 : 6}" fill="#f4f1e4"/>
  <rect x="0" y="26" width="150" height="20" rx="6" fill="#2f8f6b"/><rect x="0" y="24" width="150" height="5" fill="#f2903d"/>
  ${[12, 38, 64, 90, 116].map((w) => `<rect x="${w}" y="8" width="20" height="13" rx="3" fill="#24525c"/>`).join("")}
  ${[24, 46, 104, 126].map((w) => `<circle cx="${w}" cy="48" r="7" fill="#1d3237"/><circle cx="${w}" cy="48" r="3" fill="#8aa3a3"/>`).join("")}</g>`;

const petals = Array.from({ length: 14 }, (_, i) =>
  `<i style="left:${(i * 37) % 100}%;animation-delay:${-((i * 2.3) % 16)}s;animation-duration:${12 + (i % 5) * 2}s;--s:${0.7 + (i % 4) * 0.2}"></i>`).join("");

export function mountScene(box) {
  box.innerHTML = `
  <svg class="far" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb9d6"/><stop offset=".62" stop-color="#c9ecea"/><stop offset="1" stop-color="#f3f4d9"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <circle cx="1210" cy="150" r="64" fill="#fff3bf"/>
    <g class="cloud c1" fill="#fff"><ellipse cx="260" cy="150" rx="90" ry="26"/><ellipse cx="220" cy="130" rx="46" ry="30"/><ellipse cx="290" cy="122" rx="54" ry="36"/></g>
    <g class="cloud c2" fill="#fff" opacity=".85"><ellipse cx="880" cy="96" rx="80" ry="20"/><ellipse cx="900" cy="78" rx="44" ry="27"/></g>
    <path d="M0 470Q140 380 300 430T620 380T940 400T1260 350T1600 420V900H0z" fill="#8cc5b4"/>
    <path d="M0 540Q180 450 380 510T780 460T1180 500T1600 440V900H0z" fill="#64aa83"/>
    <path d="M0 610Q240 560 520 590T1100 570T1600 590V900H0z" fill="#8fc25f"/>
    <path d="M0 640H1600V652H0z" fill="#b9a98b"/><path d="M0 652H1600V658H0z" fill="#7d6d57"/>
    <g class="train"><g transform="translate(0 587)">${car(0)}${car(156)}${car(312, 1)}</g></g>
    <path d="M0 658H1600V900H0z" fill="#a9d06a"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 190 - 60} 760L${i * 190 + 60} 664" stroke="#8dba50" stroke-width="10"/>`).join("")}
    <path d="M0 756Q400 726 800 752T1600 742V816Q1200 828 800 812T0 826z" fill="#3fa3c4"/>
    <g class="wave" stroke="#bfe8f1" stroke-width="5" stroke-linecap="round" fill="none"><path d="M60 784h70M330 776h90M640 790h60M930 782h90M1260 776h70M1480 788h60"/></g>
    <path d="M0 822Q400 806 800 812T1600 814V900H0z" fill="#7db64c"/>
  </svg>
  <img class="st" src="${station}" alt=""><img class="t1" src="${tree}" alt=""><img class="t2" src="${tree}" alt="">
  <img class="p-ken" src="${ken}" alt=""><img class="p-zunbo" src="${zunbo}" alt=""><img class="p-shui" src="${shuiling}" alt="">
  <div class="petals">${petals}</div>`;
}
