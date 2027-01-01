import{j as e}from"./motion-D1HJpS_V.js";import{L as h}from"./vendor-BgFSYsos.js";import{c}from"./index-k8v_mpRO.js";/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u=[["path",{d:"m7 7 10 10",key:"1fmybs"}],["path",{d:"M17 7v10H7",key:"6fjiku"}]],f=c("ArrowDownRight",u);/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const E=[["path",{d:"M7 7h10v10",key:"1tivn9"}],["path",{d:"M7 17 17 7",key:"1vkiza"}]],D=c("ArrowUpRight",E);function g({title:x,value:l,unit:s,subtitle:n,trend:r,trendDirection:d="up",comparison:o,status:t="info",to:a}){const m=d==="down"?f:D,p=t==="success"?"text-[#4CC38A]":t==="critical"?"text-[#E5484D]":t==="warning"?"text-[#E5A93C]":"text-[#A1A1A6]",i=e.jsxs("div",{className:"rounded-xl bg-[#19191B] border border-[#EDEDED]/[0.08] p-5 hover:border-[#EDEDED]/20 transition-colors duration-150",children:[e.jsx("p",{className:"text-xs text-[#85858B] truncate",children:x}),e.jsxs("div",{className:"flex items-baseline gap-1.5 mt-2",children:[e.jsx("span",{className:"text-[28px] leading-none font-medium text-[#EDEDED] tabular-nums",children:l}),s&&e.jsx("span",{className:"text-xs text-[#85858B]",children:s})]}),n&&e.jsx("p",{className:"text-xs text-[#85858B] mt-2 truncate",children:n}),(r||o)&&e.jsxs("div",{className:"flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#EDEDED]/[0.06] text-xs",children:[e.jsxs("span",{className:`inline-flex items-center gap-0.5 font-mono tabular-nums ${p}`,children:[e.jsx(m,{className:"w-3.5 h-3.5",strokeWidth:1.5}),r]}),e.jsx("span",{className:"text-[#85858B] truncate",children:o})]})]});return a?e.jsx(h,{to:a,className:"block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]/50 rounded-xl",children:i}):i}export{g as S};
