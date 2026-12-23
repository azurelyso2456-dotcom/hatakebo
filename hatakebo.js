
    const { useState, Fragment, useEffect, useRef, useMemo } = React;

/* ══════════════════════════════════════
   ハタケボ — 畑の帳簿
   デザイン: 和紙 × インク × 罫線帳
══════════════════════════════════════ */

const C = {
  paper:    "#faf9f2",   /* B1ラベルの生成り */
  paper2:   "#f0f1e8",   /* 補助面 */
  ink:      "#25483b",   /* B1ラベルの深緑 */
  inkFaint: "#4b6256",   /* 補助文字も十分な濃さに */
  inkLine:  "#a6b3a8",   /* 緑がかった罫線 */
  inkBorder:"#647e70",   /* 操作枠を背景から区別 */
  indigo:   "#25483b",   /* 操作用の深緑（既存トークン名を維持） */
  indigoPale:"#e9eee4",  /* 選択面 */
  red:      "#8a2020",   /* 朱印 */
  redPale:  "#f4e8e8",   /* 薄朱 */
  orange:   "#8a5010",   /* 注意朱 */
  orangePale:"#f4edd8",
  green:    "#2a5428",   /* 緑インク */
  greenPale:"#e4f0e0",
  stamp:    "#c83030",   /* 朱印 */
};
// Use the same locally installed ledger typeface in setup, records and controls.
const UI_FONT = document.documentElement.lang === "ja"
  ? "'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', Georgia, serif"
  : "Cambria, 'Times New Roman', serif";
const SERIF = UI_FONT;
const SANS = UI_FONT;
const HAND = UI_FONT;
// One continuous background; opaque reading panels keep the ink unobstructed.
const PAPER_LINES = "var(--notebook-lines, repeating-linear-gradient(to bottom,transparent 0,transparent 31px,rgba(100,126,112,.18) 31px,rgba(100,126,112,.18) 32px))";

function BrandMark(){
  const japanese=document.documentElement.lang==="ja";
  return <img className="brand-mark" src={japanese?"brand-b1-ja.webp":"brand-b1-latin.webp"} alt={japanese?"ハタケボ":"Hatakebo"} width="168" height="54" decoding="async"/>;
}

// A quiet ornament, derived only from this garden's existing history.
// Repeated entries on one date do not accelerate growth; elapsed time never reduces it.
function gardenProgressStage(entries){
  const dates=new Set();
  (entries||[]).forEach(e=>{if(Number.isFinite(Number(e.year))&&Number(e.year)>0)dates.add([e.year,e.month||0,e.day||0].join('-'));});
  return dates.size>=20?3:dates.size>=8?2:dates.size>=3?1:0;
}
function GardenProgress({entries,layoutKey,scale}){
  const ref=useRef(null),[fits,setFits]=useState(false);
  const stage=gardenProgressStage(entries);
  useEffect(()=>{
    const el=ref.current,bar=el&&el.parentElement;if(!bar)return;
    let disposed=false;
    const buttons=Array.from(bar.children).filter(n=>n.tagName==='BUTTON');
    const measure=()=>{
      if(disposed)return;
      const box=bar.getBoundingClientRect(),zoom=box.width/(bar.offsetWidth||1);
      const rects=buttons.map(b=>b.getBoundingClientRect()).filter(r=>r.width&&r.height);
      const oneLine=rects.length>0&&rects.every(r=>Math.abs(r.top-rects[0].top)<1&&Math.abs(r.bottom-rects[0].bottom)<1);
      const right=Math.max(box.left,...rects.map(r=>r.right));
      const enough=oneLine&&box.right-right>=(260+24)*zoom&&Math.abs(box.bottom-rects[0].bottom)<1;
      setFits(enough);
    };
    measure();
    const observer=new ResizeObserver(measure);observer.observe(bar);buttons.forEach(b=>observer.observe(b));
    window.addEventListener('resize',measure);
    if(document.fonts)document.fonts.ready.then(measure);
    return()=>{disposed=true;observer.disconnect();window.removeEventListener('resize',measure);};
  },[layoutKey,scale]);
  return <span ref={ref} className="garden-progress" aria-hidden="true" data-stage={stage} data-visible={fits?"true":"false"} style={{visibility:fits?"visible":"hidden",backgroundImage:fits?'url("garden-progress.webp")':"none",backgroundPosition:"0 "+(-stage*40)+"px"}}/>;
}

function LanguageSwitch(){
  const lang=document.documentElement.lang;
  return <nav className="language-nav" aria-label="表示言語"><details className="language-picker"><summary>その他の言語</summary><div>{[{lang:"ja",href:"index.html",name:"日本語"},{lang:"en",href:"en.html",name:"English"},{lang:"id",href:"id.html",name:"Bahasa Indonesia"},{lang:"pl",href:"pl.html",name:"Polski"},{lang:"sw",href:"sw.html",name:"Kiswahili"}].filter(item=>item.lang!==lang).map(item=><a key={item.lang} href={item.href} lang={item.lang} hrefLang={item.lang} data-language-switch>{item.name}</a>)}</div></details></nav>;
}
function LedgerStyle(){return <style>{`
  body{font-family:${UI_FONT};background-color:${C.paper};background-image:${PAPER_LINES};background-position:0 0}
  button,input,select,textarea{font-family:${UI_FONT}}
  body>footer{font-family:${UI_FONT}!important}
  #root .language-nav{font-family:${UI_FONT}}
  html:not([lang=ja]) #root{font-variant-numeric:lining-nums}
  html:not([lang=ja]) #root *{letter-spacing:normal!important}
  html:not([lang=ja]) #root .year-number,html:not([lang=ja]) #root .event-date,html:not([lang=ja]) #root .history-months{font-variant-numeric:lining-nums tabular-nums}
  html:not([lang=ja]) #root .history-bed-number{font-family:${UI_FONT};font-style:normal;font-variant-numeric:lining-nums}
  .landmark-heading{margin:0 0 20px;padding-bottom:16px;border-bottom:1px solid ${C.inkLine}}
  .landmark-heading .landmark-step{font-size:14px;color:${C.inkFaint};margin:0 0 8px;line-height:1.5}
  .landmark-heading h2{font-size:24px;font-weight:600;margin:0 0 8px;line-height:1.3;overflow-wrap:break-word}
  .landmark-heading p{font-size:15px;color:${C.inkFaint};line-height:1.6;margin:0}
  .landmark-editor{font-size:16px;line-height:1.5;text-align:left}
  .landmark-help{margin:0 0 20px;font-size:15px;line-height:1.6;color:${C.inkFaint};max-width:48ch}
  .landmark-fields{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
  .landmark-fields label{display:flex;flex-direction:column;gap:6px;min-width:0;margin:0}
  .landmark-fields input,.landmark-fields select{display:block;min-width:0;color:${C.ink};border-radius:2px;line-height:1.4}
  .landmark-add{margin:20px 0 0;cursor:pointer}
  .landmark-editor + button{margin-top:16px}
  .ridge-picker{color:${C.ink};font-family:${UI_FONT}}
  .ridge-picker button,.ridge-picker input,.ridge-picker select{font-family:inherit;border-radius:2px;box-sizing:border-box;min-height:44px}
  .ridge-picker input,.ridge-picker select,.ridge-batch button:not([disabled]){background:${C.paper};color:${C.ink};border:1px solid ${C.inkBorder}}
  .ridge-picker input,.ridge-picker select{padding:8px;line-height:1.5;max-width:100%}
  .ridge-picker button{border:1px solid ${C.inkBorder};box-shadow:none!important;cursor:pointer}
  .ridge-picker button:disabled{background:${C.paper2};color:${C.inkFaint};border-color:${C.inkLine};cursor:default}
  .ridge-picker :is(button,input,select):focus-visible{outline:3px solid ${C.orange};outline-offset:3px}
  .landmark-saved{display:grid;gap:12px;margin-top:20px}
  .landmark-saved:empty{display:none}
  .landmark-item{display:grid;grid-template-columns:36px minmax(0,1fr) auto;align-items:center;gap:8px 12px;padding-top:12px;border-top:1px solid ${C.inkLine}}
  .landmark-item-side{font-size:14px;color:${C.inkFaint};line-height:1.4;overflow-wrap:break-word}
  .landmark-item input{grid-column:1/3;grid-row:2;min-width:0}
  .landmark-item button{grid-column:3;grid-row:2;min-height:48px;padding:8px 10px;border:1px solid ${C.inkBorder};background:${C.paper};color:${C.ink};font-size:16px;cursor:pointer}
  /* A single unscaled paper surface prevents seams at container edges and at large text sizes. */
  .notebook-page{background:transparent!important;font-family:${UI_FONT};color:${C.ink}}
  .ledger-app{max-width:920px;min-height:0!important;margin:auto;padding:0 24px!important;font-family:${SANS}!important}
  .ledger-app button{min-height:44px;box-shadow:none!important;border-radius:2px;letter-spacing:normal!important;font-family:${SANS}!important;line-height:1.5}
  .ledger-app button:focus-visible{outline:3px solid ${C.orange};outline-offset:3px}
  .ledger-app button{min-width:44px;font-size:16px}.ledger-app input,.ledger-app select,.ledger-app textarea{font:16px/1.5 ${SANS};min-height:44px;max-width:100%;color:${C.ink}}
  .ledger-app{font-size:16px;line-height:1.7}.ledger-list>button div{font-size:16px!important;color:${C.ink}!important;min-width:0;overflow-wrap:anywhere}.journal-form p{overflow-wrap:anywhere}
  .journal-form{display:grid;gap:16px}.journal-form label{display:grid;gap:6px;font-size:16px}.journal-form input,.journal-form select,.journal-form textarea{width:100%;padding:10px;border:1px solid ${C.inkBorder};background:${C.paper};border-radius:3px}
  .journal-form .journal-check{display:flex;align-items:center;gap:8px}.journal-check input{width:24px;min-height:24px;height:24px}.journal-form summary{cursor:pointer;padding:10px 0;min-height:44px}.journal-form details label{margin-top:12px}
  .journal-help,.work-date{display:block;font-size:14px;color:${C.inkFaint}}.journal-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}.journal-actions button,.work-timeline>button{padding:10px 16px;background:${C.paper};border:1px solid ${C.inkBorder};color:${C.ink}}
  button.journal-primary{background:${C.indigo};color:white;border-color:${C.indigo}}.work-timeline article{padding:16px 0;border-bottom:1px solid ${C.inkLine};overflow-wrap:anywhere}.work-timeline p{margin:8px 0}.work-timeline strong{font-weight:600;font-size:16px}.journal-empty{padding:20px 0;line-height:1.8;color:${C.inkFaint}}
  .journal-toolbar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0}.journal-toolbar button{padding:10px 16px;border:1px solid ${C.inkBorder};background:${C.paper};color:${C.ink}}.journal-toolbar .journal-primary{background:${C.indigo};color:white}.journal-mode{padding:12px;background:${C.paper2};border:1px solid ${C.inkLine};margin-bottom:16px}
  .ledger-app .ledger-spread{grid-template-columns:minmax(0,1fr)}.ledger-app .ledger-aside{display:none}.ledger-app .ledger-map{padding-right:0}.ledger-app .ledger-content{user-select:text}.ledger-app .ledger-bottom{position:sticky!important;bottom:0!important;z-index:30;padding:10px 0!important;background:${C.paper};border-top:1px solid ${C.inkLine}!important}
  .ledger-app .ledger-fieldbox{overscroll-behavior:contain}.ledger-app .work-overview{padding:12px 0}.ledger-app .work-overview>h3{font-size:18px;margin:8px 0}
  .ledger-header{position:relative!important;background:${C.paper}!important;border:1px solid ${C.inkLine}!important;padding:0 16px 8px;margin:12px 0}
  .ledger-brand{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid ${C.inkLine}}
  .ledger-brand-copy{display:flex;align-items:center;flex-wrap:wrap;gap:4px 18px;min-width:0;flex:1}
  .ledger-seal{display:none}
  .ledger-logo{font:700 24px/1.25 ${SANS};letter-spacing:1px}.ledger-tagline{font:14px/1.5 ${SANS};color:${C.inkFaint};margin:0}
  .ledger-farms{flex-wrap:wrap;overflow:visible!important}.ledger-farms button{font-family:${SANS}!important;overflow-wrap:anywhere;flex-shrink:1!important}
  .ledger-navrow{display:grid!important;grid-template-columns:minmax(0,1fr) auto auto;align-items:start!important;gap:16px!important;padding:12px 0 8px!important}
  .ledger-navtabs{border:0!important;gap:16px;min-width:0}.ledger-navtabs button{height:44px;background:transparent!important;color:${C.ink}!important;border-bottom:2px solid transparent!important;padding:8px 0!important;font-size:16px!important;white-space:nowrap}
  .ledger-navtabs button[aria-current=page]{border-bottom-color:${C.indigo}!important;font-weight:700}
  .ledger-yearnav{display:grid;grid-template-columns:44px minmax(80px,1fr) 44px;gap:8px;align-items:start}
  .ledger-yearnav>div{text-align:center;min-width:0}
  .ledger-yearnav .year-arrow,.ledger-menu-button{height:44px!important;min-height:44px;box-sizing:border-box;padding:0!important;border:1px solid ${C.inkBorder};background:transparent;color:${C.ink};display:flex;align-items:center;justify-content:center;cursor:pointer}
  .ledger-yearnav .year-arrow{width:44px;font-size:24px!important;line-height:1}.ledger-yearnav .year-number{height:44px;min-height:44px;width:100%;padding:0;border:1px solid ${C.inkBorder};background:${C.paper};color:${C.ink};display:flex;align-items:center;justify-content:center;font-family:inherit;font-size:17px;font-weight:700;font-variant-numeric:tabular-nums;cursor:pointer}
  .ledger-yearnav .year-arrow{background:${C.paper}!important}
  .ledger-menu-wrap{position:relative;grid-column:3;align-self:start;justify-self:end}
  .ledger-app .ledger-menu-button{width:44px!important;min-width:44px!important;border:0!important;background:transparent!important;color:${C.ink};border-radius:4px}
    .ledger-app .ledger-menu-button:hover,.ledger-app .ledger-menu-button[aria-expanded=true]{background:${C.indigoPale}!important}
  .ledger-menu-button svg{display:block;width:26px;height:26px;pointer-events:none}
  .ledger-title{padding:0;border-bottom:1px solid ${C.inkBorder}}.ledger-title h1{font:600 28px/1.2 ${SANS};overflow-wrap:anywhere;margin:4px 0 0}.ledger-title small{display:block;font:14px/1.5 ${SANS};color:${C.inkFaint}}
  .ledger-content{padding:0 0 12px!important;overflow:visible!important}
  .ledger-spread{display:grid!important;grid-template-columns:minmax(0,1fr) 240px;min-width:0!important;width:100%;align-items:start}
  .ledger-map{min-width:0;padding:12px 0}.ledger-maphead{flex-wrap:wrap!important;font-family:${SANS}}
  .ledger-maphead span{color:${C.inkFaint}!important;font-size:14px!important}
  .ledger-fieldbox{width:100%;max-width:624px!important;border:0!important;box-shadow:none!important;margin:10px auto;max-height:520px!important}
  .ledger-fieldbox>div{display:block!important;width:max-content;min-width:0;margin:auto}.ledger-aside{min-width:0;border-left:1px solid ${C.inkLine};padding:22px;font-size:16px;align-self:stretch}
  .ledger-aside h2{font:500 24px/1.5 ${SERIF};margin:12px 0;overflow-wrap:anywhere}.ledger-aside small{font-size:14px;color:${C.inkFaint}}
  .ledger-aside dl{margin:16px 0}.ledger-aside dl>div{display:flex;justify-content:space-between;gap:10px;padding:12px 0;border-top:1px solid ${C.inkLine};flex-wrap:wrap}
  .ledger-aside dt{color:${C.inkFaint};font-size:14px}.ledger-aside dd{margin:0}.ledger-aside button{width:100%;padding:12px;background:${C.indigo};color:${C.paper};border:1px solid ${C.indigo};font:16px ${SANS}}
  .ledger-aside p{font-size:14px;line-height:1.8;margin-top:16px;color:${C.inkFaint}}
  .ledger-list{max-width:none!important}.ledger-list>button{width:100%;text-align:left;font-family:${SANS};border-width:0 0 1px!important;margin:0!important;background:transparent!important;border-radius:0!important}
  .ledger-bottom{position:relative!important;left:auto!important;right:auto!important;bottom:auto!important;border-top:0!important;box-shadow:none!important}
  .ledger-bottom>div{padding-left:0!important;padding-right:0!important}.ledger-bottom button{font-family:${SANS}!important;font-size:16px!important}
  .ledger-status{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap;border-top:1px solid ${C.inkLine};padding:8px 0!important;font:14px/1.6 ${SANS}}
  .ledger-status .faq-link{margin:0;padding:8px 0;border:0;background:transparent;color:${C.ink};font-size:14px;text-decoration:underline;text-underline-offset:4px}
  .setup-offline{box-sizing:border-box;max-width:520px;width:calc(100% - 24px);margin:0 auto 24px;padding:0 20px;text-align:center;background:${C.paper};font-family:${SERIF};line-height:1.7}
  .ledger-bottom .journal-toolbar{margin:0;gap:12px;position:relative}.ledger-bottom .journal-toolbar button{min-height:48px;padding:10px 16px;max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere}.ledger-app input::placeholder,.ledger-app textarea::placeholder{color:${C.inkFaint};opacity:1}
  .garden-progress{position:absolute;right:0;bottom:-2.5px;width:260px;height:40px;background-size:260px 160px;background-repeat:no-repeat;pointer-events:none;user-select:none}
  @media print{.garden-progress{display:none!important}}
  .action-notice{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-bottom:8px;padding:8px 12px;background:${C.indigoPale};border-left:3px solid ${C.indigo};font-size:14px;line-height:1.5}
  .action-notice>span{flex:1 1 180px;overflow-wrap:anywhere}.action-notice button{padding:4px 8px;background:${C.paper};color:${C.ink};border:1px solid ${C.inkBorder}}
  .ledger-app input:focus-visible,.ledger-app select:focus-visible,.ledger-app textarea:focus-visible{outline:3px solid ${C.orange};outline-offset:2px}
  .ledger-app button[aria-pressed=true]{font-weight:700}.ledger-app button:disabled{cursor:not-allowed}
  .ledger-backup{background:transparent!important;border:0!important;border-bottom:1px solid ${C.inkLine}!important;padding:12px 0!important;flex-wrap:wrap}
  .ledger-toast{position:static!important;transform:none!important;margin:12px 0;white-space:normal!important;flex-wrap:wrap;max-width:100%!important}
  .ledger-compact .ledger-spread{grid-template-columns:minmax(0,1fr)}.ledger-compact .ledger-aside{display:none}.ledger-compact .ledger-map{padding-right:0}
  .ledger-compact .ledger-navrow{grid-template-columns:minmax(0,1fr) 44px;gap:16px!important}.ledger-compact .ledger-navtabs{grid-column:1 / -1;width:100%}.ledger-compact .ledger-menu-wrap{grid-column:2}.ledger-compact .ledger-yearnav{gap:4px;grid-template-columns:44px minmax(64px,1fr) 44px}
  .ledger-tight .ledger-navrow{grid-template-columns:minmax(0,1fr) 44px;gap:12px 8px!important}.ledger-tight .ledger-yearnav{grid-template-columns:44px minmax(0,1fr) 44px;gap:0}.ledger-tight .year-number{font-size:16px}.ledger-tight .ledger-navtabs{gap:12px}.ledger-tight .ledger-navtabs button{font-size:15px!important}
  .ledger-narrow .ledger-navrow{grid-template-columns:minmax(0,1fr)}.ledger-narrow .ledger-menu-wrap{grid-column:1}.ledger-narrow .ledger-menu-button{width:100%}.ledger-narrow .ledger-yearnav{grid-column:1}.ledger-narrow .ledger-navtabs{flex-wrap:wrap}
  @media(max-width:800px){.ledger-app{padding:0 16px!important}.ledger-spread{grid-template-columns:minmax(0,1fr)}.ledger-aside{display:none}.ledger-map{padding-right:0}.ledger-title h1{font-size:24px}.ledger-fieldbox{max-height:440px!important}}
  .faq-screen{background-color:${C.paper}!important;background-image:${PAPER_LINES}!important;background-position:0 0;position:fixed;inset:0;height:calc(100dvh / var(--ui-scale,1));z-index:200;overflow-y:auto;overscroll-behavior:contain;user-select:text}
  .faq-header{position:sticky;top:0;z-index:10;background:${C.paper};border-bottom:1px solid ${C.inkLine}}
  .faq-header-inner{max-width:760px;margin:auto;padding:12px 16px;display:flex;align-items:center;gap:12px}.faq-header h1{font:600 22px/1.4 ${SANS}}
  .faq-back{min-width:44px;height:44px;border:1px solid ${C.inkBorder};background:${C.paper};color:${C.ink};font-size:24px;cursor:pointer}
  .faq-content{max-width:760px;margin:auto;padding:16px 16px 24px}.faq-intro{font-size:16px;line-height:1.7;margin-bottom:16px}
  .faq-search{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;margin-bottom:12px}
  .faq-search label{display:grid;gap:4px;font-size:14px}.faq-search input,.faq-search select{width:100%;min-width:0;height:48px;padding:8px 12px;border:1px solid ${C.inkBorder};background:${C.paper};color:${C.ink};font:16px/1.5 ${SANS};border-radius:2px}
  .faq-count{font-size:14px;line-height:1.6;color:${C.inkFaint};margin-bottom:16px}.faq-group{margin-bottom:24px}.faq-group h2{font:600 18px/1.5 ${SANS};margin-bottom:8px}
  .faq-item{background:${C.paper};border-bottom:1px solid ${C.inkLine}}.faq-item:first-of-type{border-top:1px solid ${C.inkLine}}
  .faq-question{width:100%;min-height:56px;display:flex;align-items:center;gap:12px;padding:12px;border:0;background:transparent;text-align:left;color:${C.ink};font:16px/1.6 ${SANS};cursor:pointer}.faq-question[aria-expanded=true]{background:${C.indigoPale}}
  .faq-question-text{flex:1}.faq-indicator{width:24px;flex-shrink:0;text-align:center;font-size:22px}.faq-answer{padding:12px 16px 16px;font:16px/1.8 ${SANS};color:${C.ink}}.faq-answer>:last-child{margin-bottom:0!important}
  .faq-screen button:focus-visible,.faq-screen input:focus-visible,.faq-screen select:focus-visible{outline:3px solid ${C.orange};outline-offset:2px}
  .faq-footer{max-width:760px;margin:auto;padding:24px 16px;border-top:1px solid ${C.inkLine};text-align:left;background:${C.paper}}
  .faq-footer a{box-shadow:none!important;font-family:${SANS}!important;letter-spacing:0!important;min-height:44px;align-items:center}.faq-footer a[href*="google.com"]{font-size:16px!important;border-width:1px!important;padding:10px 20px!important}
  /* The ruling belongs to the gutters, never beneath reading surfaces. */
  .ledger-paper-section{background:${C.paper};border:1px solid ${C.inkLine};padding:16px;margin-bottom:12px;min-width:0}
  .ledger-status{background:${C.paper};padding:12px 16px!important;border:1px solid ${C.inkLine};margin:12px 0}
  .ledger-app .ledger-bottom{padding:10px 16px!important;border:1px solid ${C.inkLine}!important}
  .ledger-backup{background:${C.paper}!important;padding:12px 16px!important}
  .faq-content,.faq-footer{background:${C.paper};border:1px solid ${C.inkLine};width:calc(100% - 24px);margin:12px auto;padding:16px}
  .setup-paper{background:${C.paper};border:1px solid ${C.inkLine};max-width:520px;width:calc(100% - 24px);margin:16px auto;padding:24px 20px}
  @media(max-width:800px){.ledger-app{padding:0 8px!important}.ledger-header{padding:0 12px 4px}.ledger-paper-section{padding:12px}.ledger-status{padding:8px 12px!important}.ledger-app .ledger-bottom{padding:10px 12px!important}.setup-paper{padding:20px 16px}}
  .ux-word{display:inline-block;max-width:100%;overflow-wrap:anywhere}
  .ledger-compact .ledger-backup>span{display:none}
  html .ledger-app.ledger-compact .ledger-backup{padding:6px 0!important}
  .ledger-compact .ledger-backup button{width:100%;min-height:44px;letter-spacing:0!important}
  .ledger-tight .ledger-brand{padding:6px 0;gap:3px;flex-wrap:wrap}
  .ledger-tight .ledger-farms button{padding-inline:6px!important;letter-spacing:0!important}
  .ledger-tight .ledger-navrow{row-gap:4px!important;padding-block:5px!important}
  html .ledger-app.ledger-tight .ledger-bottom{padding:7px 8px!important}
  html .ledger-tight .ledger-bottom .journal-toolbar{gap:5px}
  html .ledger-tight .ledger-bottom .journal-toolbar button{padding:8px 4px;letter-spacing:0;flex:1 1 0;line-height:1.4}
  html .ledger-tight .ledger-bottom .journal-toolbar button:first-child:nth-last-of-type(2){flex:1.4}
  html .ledger-tight .ledger-bottom .journal-toolbar button:nth-of-type(3){flex:1}
  .ledger-tight .ledger-maphead{gap:4px 8px!important;flex-wrap:wrap}
  .ledger-compact .ledger-maphead{flex-wrap:wrap}
  .journal-form label textarea{min-height:100px}
  button:disabled{cursor:default}
  .ledger-tight .ledger-mapzoom>span:first-child{max-width:calc(100% - 153px);line-height:1.3;letter-spacing:0!important;overflow-wrap:anywhere}
  .ux-cells button:focus-visible{outline:3px solid #dd892e!important;box-shadow:inset 0 0 0 1px #fff}
  .ledger-tight .ledger-bottom .action-notice span{overflow-wrap:anywhere}
`}</style>}

/* ══════════════════════════════════════
   野菜データ
══════════════════════════════════════ */
/* plantMonths: 植え付け適期の月（日本の一般的な目安） */
const VEGGIES = [
  /* ── ナス科 ── */
  { id:"tomato",       name:"トマト",       kana:"とまと",       family:"ナス科",     mark:"🍅", plantMonths:[3,4,5] },
  { id:"cherry_tomato",name:"ミニトマト",   kana:"みにとまと",   family:"ナス科",     mark:"🍅", plantMonths:[3,4,5] },
  { id:"eggplant",     name:"ナス",         kana:"なす",         family:"ナス科",     mark:"🍆", plantMonths:[4,5] },
  { id:"pepper",       name:"ピーマン",     kana:"ぴーまん",     family:"ナス科",     mark:"🫑", plantMonths:[4,5] },
  { id:"paprika",      name:"パプリカ",     kana:"ぱぷりか",     family:"ナス科",     mark:"🌶", plantMonths:[4,5] },
  { id:"chili",        name:"トウガラシ",   kana:"とうがらし",   family:"ナス科",     mark:"🌶", plantMonths:[4,5] },
  { id:"potato",       name:"ジャガイモ",   kana:"じゃがいも",   family:"ナス科",     mark:"🥔", plantMonths:[2,3,4,8,9] },
  /* ── ウリ科 ── */
  { id:"cucumber",     name:"キュウリ",     kana:"きゅうり",     family:"ウリ科",     mark:"🥒", plantMonths:[4,5,6] },
  { id:"pumpkin",      name:"カボチャ",     kana:"かぼちゃ",     family:"ウリ科",     mark:"🎃", plantMonths:[4,5] },
  { id:"watermelon",   name:"スイカ",       kana:"すいか",       family:"ウリ科",     mark:"🍉", plantMonths:[4,5] },
  { id:"zucchini",     name:"ズッキーニ",   kana:"ずっきーに",   family:"ウリ科",     mark:"🥒", plantMonths:[4,5] },
  { id:"bitter_melon", name:"ゴーヤ",       kana:"ごーや",       family:"ウリ科",     mark:"🥬", plantMonths:[4,5,6] },
  /* ── アブラナ科 ── */
  { id:"cabbage",      name:"キャベツ",     kana:"きゃべつ",     family:"アブラナ科", mark:"🥬", plantMonths:[3,4,8,9] },
  { id:"hakusai",      name:"ハクサイ",     kana:"はくさい",     family:"アブラナ科", mark:"🥬", plantMonths:[8,9] },
  { id:"broccoli",     name:"ブロッコリー", kana:"ぶろっこりー", family:"アブラナ科", mark:"🥦", plantMonths:[3,4,7,8] },
  { id:"cauliflower",  name:"カリフラワー", kana:"かりふらわー", family:"アブラナ科", mark:"🌸", plantMonths:[3,4,7,8] },
  { id:"komatsuna",    name:"コマツナ",     kana:"こまつな",     family:"アブラナ科", mark:"🌿", plantMonths:[3,4,5,9,10] },
  { id:"chingensai",   name:"チンゲンサイ", kana:"ちんげんさい", family:"アブラナ科", mark:"🥬", plantMonths:[4,5,8,9,10] },
  { id:"daikon",       name:"ダイコン",     kana:"だいこん",     family:"アブラナ科", mark:"🌿", plantMonths:[3,4,8,9,10] },
  { id:"turnip",       name:"カブ",         kana:"かぶ",         family:"アブラナ科", mark:"🌿", plantMonths:[3,4,5,8,9,10] },
  { id:"rocket",       name:"ルッコラ",     kana:"るっこら",     family:"アブラナ科", mark:"🌿", plantMonths:[3,4,5,8,9,10] },
  /* ── セリ科 ── */
  { id:"carrot",       name:"ニンジン",     kana:"にんじん",     family:"セリ科",     mark:"🥕", plantMonths:[3,4,7,8,9] },
  { id:"parsley",      name:"パセリ",       kana:"ぱせり",       family:"セリ科",     mark:"🌿", plantMonths:[3,4,5,8,9] },
  { id:"mitsuba",      name:"ミツバ",       kana:"みつば",       family:"セリ科",     mark:"🌿", plantMonths:[3,4,8,9] },
  /* ── ユリ科 ── */
  { id:"onion",        name:"タマネギ",     kana:"たまねぎ",     family:"ユリ科",     mark:"🧅", plantMonths:[9,10,11] },
  { id:"garlic",       name:"ニンニク",     kana:"にんにく",     family:"ユリ科",     mark:"🧄", plantMonths:[10,11] },
  { id:"negi",         name:"ネギ",         kana:"ねぎ",         family:"ユリ科",     mark:"🌿", plantMonths:[3,4,5,8,9] },
  { id:"nira",         name:"ニラ",         kana:"にら",         family:"ユリ科",     mark:"🌿", plantMonths:[3,4] },
  { id:"asparagus",    name:"アスパラガス", kana:"あすぱらがす", family:"ユリ科",     mark:"🌿", plantMonths:[3,4] },
  /* ── マメ科 ── */
  { id:"edamame",      name:"エダマメ",     kana:"えだまめ",     family:"マメ科",     mark:"🫘", plantMonths:[4,5,6] },
  { id:"green_bean",   name:"インゲン",     kana:"いんげん",     family:"マメ科",     mark:"🫘", plantMonths:[4,5,6] },
  { id:"broad_bean",   name:"ソラマメ",     kana:"そらまめ",     family:"マメ科",     mark:"🫘", plantMonths:[10,11] },
  { id:"snap_pea",     name:"スナップエンドウ",kana:"すなっぷえんどう",family:"マメ科",mark:"🫘",plantMonths:[10,11] },
  /* ── その他 ── */
  { id:"corn",         name:"トウモロコシ", kana:"とうもろこし", family:"イネ科",     mark:"🌽", plantMonths:[4,5,6] },
  { id:"lettuce",      name:"レタス",       kana:"れたす",       family:"キク科",     mark:"🥗", plantMonths:[3,4,5,8,9,10] },
  { id:"shungiku",     name:"シュンギク",   kana:"しゅんぎく",   family:"キク科",     mark:"🌿", plantMonths:[3,4,5,8,9,10] },
  { id:"sweetpotato",  name:"サツマイモ",   kana:"さつまいも",   family:"ヒルガオ科", mark:"🍠", plantMonths:[4,5,6] },
  { id:"strawberry",   name:"イチゴ",       kana:"いちご",       family:"バラ科",     mark:"🍓", plantMonths:[9,10,11] },
  { id:"basil",        name:"バジル",       kana:"ばじる",       family:"シソ科",     mark:"🌿", plantMonths:[4,5,6] },
  { id:"shiso",        name:"シソ",         kana:"しそ",         family:"シソ科",     mark:"🌿", plantMonths:[4,5] },
  { id:"taro",         name:"サトイモ",     kana:"さといも",     family:"サトイモ科", mark:"🥔", plantMonths:[4,5] },
  { id:"spinach",      name:"ホウレンソウ", kana:"ほうれんそう", family:"ヒユ科",     mark:"🌿", plantMonths:[3,4,9,10] },
  { id:"kangkung", name:"クウシンサイ", kana:"くうしんさい えんさい 空心菜", family:"ヒルガオ科", mark:"🌿", plantMonths:[] },
  { id:"amaranth", name:"ヒユ（バヤム）", kana:"ひゆ ばやむ あまらんさす", family:"ヒユ科", mark:"🌿", plantMonths:[] },
  { id:"yardlong_bean", name:"ジュウロクササゲ", kana:"じゅうろくささげ ささげ", family:"マメ科", mark:"🫘", plantMonths:[] },
  // Japan-only spring/autumn ordering hints, not a location-specific sowing calendar.
  { id:"beetroot", name:"ビーツ", kana:"びーつ びーと ビート てーぶるびーと テーブルビート かえんさい 火焔菜", family:"ヒユ科", mark:"", plantMonths:[3,4,9,10] },
  { id:"dill", name:"ディル", kana:"でぃる いのんど イノンド", family:"セリ科", mark:"", plantMonths:[4,5,9,10] },
  { id:"radish", name:"ラディッシュ", kana:"らでぃっしゅ はつかだいこん ハツカダイコン 二十日大根 二十日ダイコン", family:"アブラナ科", mark:"", plantMonths:[3,4,5,9,10] },
  // Regional crops: keep existing IDs intact. Okra months are a broad Japan-only guide; no inferred calendar for kale/cowpea.
  { id:"kale", name:"ケール（スクマウィキ）", kana:"けーる すくまうぃき スクマウィキ コラード こらーど", family:"アブラナ科", mark:"", plantMonths:[] },
  { id:"okra", name:"オクラ", kana:"おくら ばみあ バミア", family:"アオイ科", mark:"", plantMonths:[5,6] },
  { id:"cowpea", name:"ササゲ", kana:"ささげ くんで クンデ", family:"マメ科", mark:"", plantMonths:[] },
];
// Self-contained IDs preserve names in history, snapshots and JSON backups.
// Built-in crop IDs remain unchanged; custom crops have no inferred family.
function customCrop(id){
  if(typeof id!=="string"||!id.startsWith("custom:"))return null;
  try {var name=decodeURIComponent(id.slice(7));return name.length<=80?{id,name,family:"",kana:"",plantMonths:[],custom:true}:null;}catch(e){return null;}
}
const VM = new Proxy(Object.fromEntries(VEGGIES.map(function(v){ return [v.id, v]; })),{
  get(target,id){return Object.hasOwn(target,id)?target[id]:customCrop(id)||undefined;}
});
function escapePrint(value){return String(value==null?"":value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function mapCropName(name,width,fontSize){var chars=Array.from(name||""),limit=Math.max(2,Math.floor(width/fontSize));return chars.length>limit?chars.slice(0,limit-1).join("")+"…":name;}
function CustomCropInput({value,onChange}){
  const crop=customCrop(value);
  return <label style={{display:"grid",gap:6,margin:"12px 0",fontSize:16}}>一覧にない野菜を名前で記録
    <input aria-label="自由入力の野菜名" maxLength={80} value={crop?crop.name:""} placeholder="例：スイスチャード、セロリ" onChange={e=>onChange(e.target.value?"custom:"+encodeURIComponent(e.target.value):"")} style={{width:"100%",minWidth:0,minHeight:44,padding:10,fontSize:16,border:"1px solid "+C.inkBorder,background:C.paper}}/>
    <span className="journal-help">名前だけで残せます。自由入力の野菜は連作判定の対象外です。</span>
  </label>;
}
function seasonalVegetables(list, month) {
  // Language is not a climate setting: do not suggest Japan's seasons abroad.
  var lang=typeof document!=="undefined"?document.documentElement.lang:"ja";
  // Editorial shortcuts, not popularity measurements or planting advice.
  var preferred={sw:["tomato","kale","amaranth","cowpea","okra","cabbage","onion","carrot","eggplant","pepper","sweetpotato"],id:["kangkung","amaranth","yardlong_bean","chili","chingensai","eggplant","tomato","cucumber","okra"],en:["tomato","carrot","lettuce","kale","radish","beetroot","potato","green_bean","cucumber","zucchini","onion"],pl:["tomato","cucumber","carrot","beetroot","radish","dill","lettuce","onion","green_bean","cabbage","kale","potato"]};
  if(lang!=="ja"){
    var first=preferred[lang]||[];
    function position(v){var i=first.indexOf(v.id);return i<0?first.length:i;}
    return list.slice().sort((a,b)=>position(a)-position(b)||a.name.localeCompare(b.name,lang));
  }
  var m=month||new Date().getMonth()+1;
  var season=m>=3&&m<=5?[3,4,5]:m>=6&&m<=8?[6,7,8]:m>=9&&m<=11?[9,10,11]:[12,1,2];
  function rank(v){var ms=v.plantMonths||[];return ms.includes(m)?0:ms.some(function(n){return season.includes(n);})?1:2;}
  return list.map(function(v,i){return {v:v,i:i};}).sort(function(a,b){return rank(a.v)-rank(b.v)||a.i-b.i;}).map(function(e){return e.v;});
}

/* ══════════════════════════════════════
   野菜スタンプ SVG（インク画風）
══════════════════════════════════════ */
const VEGETABLE_ORDER = VEGGIES.slice(0,42).map(function(v){return v.id;});
function vegetableBox(index) {
  var xs=[0,200,390,580,775,968,1160], ys=[15,205,378,570,768,939,1120,1340];
  var c=index%6,r=Math.floor(index/6);
  return [xs[c],ys[r],xs[c+1]-xs[c],ys[r+1]-ys[r]].join(" ");
}
function subscribeArt(update){
  window.addEventListener('hatakebo-art',update);
  return ()=>window.removeEventListener('hatakebo-art',update);
}
function useArtwork(key){
  return React.useSyncExternalStore(subscribeArt,()=>window[key]);
}
function VegetableImage({id,size,x,y}) {
  useArtwork('HATAKEBO_VEGETABLE_ATLAS');useArtwork('HATAKEBO_EXTRA_VEGETABLES');
  var index=VEGETABLE_ORDER.indexOf(id), s=size||32;
  var extra=(window.HATAKEBO_EXTRA_VEGETABLES||{})[id];
  if(extra)return <svg x={x} y={y} width={s} height={s} viewBox="0 0 192 192" role="img" aria-label={VM[id].name} style={{display:"inline-block",verticalAlign:"middle",flexShrink:0,pointerEvents:"none"}}><image href={extra} width="192" height="192"/></svg>;
  if(index<0&&!VM[id])return null;
  if(index<0||!window.HATAKEBO_VEGETABLE_ATLAS)return <svg x={x} y={y} width={s} height={s} aria-label={VM[id]?.name} style={{flexShrink:0}}/>;
  var box=vegetableBox(index).split(" ").map(Number);
  return <svg x={x} y={y} width={s} height={s} viewBox={vegetableBox(index)} preserveAspectRatio="xMidYMid meet" role="img" aria-label={VM[id].name} style={{display:"inline-block",verticalAlign:"middle",flexShrink:0,pointerEvents:"none",overflow:"hidden"}}>
    <svg x={box[0]} y={box[1]} width={box[2]} height={box[3]} viewBox={vegetableBox(index)} overflow="hidden">
    <image href={window.HATAKEBO_VEGETABLE_ATLAS} width="1160" height="1355"/>
    </svg>
  </svg>;
}
function VeggieStamp({id,size}) {return <VegetableImage id={id} size={size||48}/>;}
function vegetableMarkup(id,size,x,y) {
  var extra=(window.HATAKEBO_EXTRA_VEGETABLES||{})[id];
  if(extra)return '<svg xmlns="http://www.w3.org/2000/svg" x="'+(x||0)+'" y="'+(y||0)+'" width="'+size+'" height="'+size+'" viewBox="0 0 192 192" style="vertical-align:middle"><image href="'+extra+'" width="192" height="192"/></svg>';
  var index=VEGETABLE_ORDER.indexOf(id);if(index<0)return "";
  var b=vegetableBox(index).split(" ");
  return '<svg xmlns="http://www.w3.org/2000/svg" x="'+(x||0)+'" y="'+(y||0)+'" width="'+size+'" height="'+size+'" viewBox="'+vegetableBox(index)+'" style="overflow:hidden;vertical-align:middle"><svg x="'+b[0]+'" y="'+b[1]+'" width="'+b[2]+'" height="'+b[3]+'" viewBox="'+vegetableBox(index)+'" overflow="hidden"><image href="'+window.HATAKEBO_VEGETABLE_ATLAS+'" width="1160" height="1355"/></svg></svg>';
}

/* ══════════════════════════════════════
   帳簿スタンプ（朱印スタイル）
══════════════════════════════════════ */
function Hanko({ text, sub, color }) {
  const clr = color || C.stamp;
  return (
    <div style={{ display:"inline-flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      width:52, height:52, borderRadius:"50%",
      border:"2.5px solid " + clr, color:clr,
      fontFamily:SERIF, lineHeight:1.1, textAlign:"center",
      padding:4, flexShrink:0,
      boxShadow:"inset 0 0 0 1px " + clr + "40",
    }}>
      <div style={{ fontSize:14, fontWeight:"bold", letterSpacing:1 }}>{text}</div>
      {sub && <div style={{ fontSize:14, marginTop:1, opacity:.8 }}>{sub}</div>}
    </div>
  );
}

/* ══════════════════════════════════════
   ヘルパー
══════════════════════════════════════ */
function makeGrid(rows, cols, fn) {
  const f = fn || function(){ return true; };
  return Array.from({length:rows}, function(_,r){
    return Array.from({length:cols}, function(_,c){ return f(r,c); });
  });
}
/* rec は文字列 or {vid,month,day} の両方に対応 */
function extractVid(rec) {
  if (!rec) return null;
  return typeof rec === "object" ? rec.vid : rec;
}
/* ridgeIdをキーとして連作チェック（新方式：ridges[farmId][ridgeId]） */
function ridgeBBox(r){var RW=r.ridgeW||RWIDTH;return r.orientation==="H"?{xa:r.gx-r.gl/2,xb:r.gx+r.gl/2,ya:r.gy-RW/2,yb:r.gy+RW/2}:{xa:r.gx-RW/2,xb:r.gx+RW/2,ya:r.gy-r.gl/2,yb:r.gy+r.gl/2};}
function ridgesOverlap(a,b){var A=ridgeBBox(a),B=ridgeBBox(b);return A.xa<B.xb&&A.xb>B.xa&&A.ya<B.yb&&A.yb>B.ya;}
function ridgeIntersect(a,b){var A=ridgeBBox(a),B=ridgeBBox(b);var xa=Math.max(A.xa,B.xa),xb=Math.min(A.xb,B.xb),ya=Math.max(A.ya,B.ya),yb=Math.min(A.yb,B.yb);return(xa<xb&&ya<yb)?{xa,xb,ya,yb}:null;}
function getSoilVid(fid,ridgeId,year,pls,soil,fRidges){
  var direct=extractVid(pls[fid]&&pls[fid][year]&&pls[fid][year][ridgeId]);
  if(direct) return direct;
  var ridge=fRidges&&fRidges[ridgeId];
  if(!ridge||!soil||!soil[fid]) return null;
  var rec=(soil[fid]||[]).find(function(s){return s.year===year&&ridgesOverlap(ridge,s);});
  return rec?rec.vid:null;
}
function recordedFamily(fid,rid,yr,family,pls,soil,beds){
  var bed=beds&&beds[rid];if(!bed)return false;
  var recorded=Object.entries(pls[fid]&&pls[fid][yr]||{}).some(function([id,raw]){
    var rec=typeof raw==="string"?{vid:raw}:raw;if(!rec)return false;
    return [rec].concat(rec.past||[]).some(function(p){var where=p.geometry||(beds[id]&&geometryAt(beds[id],yr));return where&&ridgesOverlap(bed,where)&&VM[p.vid]&&VM[p.vid].family===family;});
  });
  return recorded||(soil&&soil[fid]||[]).some(r=>r.year===yr&&ridgesOverlap(bed,r)&&VM[r.vid]&&VM[r.vid].family===family);
}
// Positions in cm, snapped only to remove floating-point noise from the grid.
function landBox(r,cell){
  if(!r||!['V','H'].includes(r.orientation)||!(r.gl>0)||!Number.isFinite(r.gx)||!Number.isFinite(r.gy))return null;
  const {xa,xb,ya,yb}=ridgeBBox(r),cm=v=>Math.round(v*cell*1e6)/1e6;
  const box={l:cm(xa),r:cm(xb),t:cm(ya),b:cm(yb)};
  return box.r>box.l&&box.b>box.t?box:null;
}
function landClip(a,b){
  if(!a||!b)return null;
  const l=Math.max(a.l,b.l),r=Math.min(a.r,b.r),t=Math.max(a.t,b.t),bottom=Math.min(a.b,b.b);
  return l<r&&t<bottom?{l,r,t,b:bottom}:null;
}
function landSize(a){return (a.r-a.l)*(a.b-a.t);}
function landKey(a){return [a.l,a.t,a.r,a.b].join('/');}
// Area of a union of rectangles: shared strips, split beds and successive crops
// on the same soil count only once per family and year.
function landArea(rects){
  if(!rects.length)return 0;
  if(rects.length===1)return landSize(rects[0]);
  const unique=Array.from(new Map(rects.map(r=>[landKey(r),r])).values());
  const edges=Array.from(new Set(unique.flatMap(a=>[a.l,a.r]))).sort((a,b)=>a-b);
  const sorted=unique.sort((a,b)=>a.t-b.t);
  let area=0;
  for(let i=1;i<edges.length;i++){
    const x=edges[i-1],dx=edges[i]-x;
    let bottom=-Infinity;
    for(const a of sorted){
      if(a.l>x||a.r<=x||a.b<=bottom)continue;
      area+=dx*(a.b-Math.max(a.t,bottom));
      bottom=a.b;
    }
  }
  return area;
}
function landIndex(farm,beds,entries,legacy,year){
  const events=[],unknown=[],sourceKeys=new Set(),copies=new Set(),units=new Map();
  const unit=y=>{
    if(!units.has(y))units.set(y,geometryAt(farm,y).cellCm||100);
    return units.get(y);
  };
  function add(e,fromSoil){
    const y=Number(e.year);
    if(!y||y>year)return;
    const crop=e.source==='crop'||e.kind==='plant';
    if(!crop&&!['fertilizer','green','greenSow','greenCut','greenMix'].includes(e.kind))return;
    const shared=!crop&&!e.rid&&!e.geometry&&historyWholePlace(e.place);
    const old=e.rid&&beds[e.rid];
    const at=old&&(!old.addedFrom||old.addedFrom<=y)&&(!old.deletedFrom||old.deletedFrom>=y)?geometryAt(old,y):null;
    // Legacy plantings tied to a bed can use its archived yearly layout.
    // A name alone is not a coordinate. Never infer a place from the name.
    const box=shared?null:landBox(e.geometry||(!fromSoil&&crop&&at),unit(y));
    const item={...e,year:y,box,shared,crop,estimated:!!(box&&!e.geometry),family:crop?VM[e.vid]?.family:null};
    if(!box&&!shared){unknown.push(item);return;}
    if(crop){
      const key=[y,e.vid,landKey(box)].join('|');
      if(fromSoil&&sourceKeys.has(key))return;
      sourceKeys.add(key);
      if(!fromSoil){
        let root=old,seen=new Set();
        while(root?.parentRid&&beds[root.parentRid]&&!seen.has(root.id)){
          seen.add(root.id);root=beds[root.parentRid];
        }
        const token=JSON.stringify([key,root?.id||e.rid,e.plantingIndex,e.month,e.day,e.note]);
        if(copies.has(token))return;
        copies.add(token);
      }
    }
    events.push(item);
  }
  entries.forEach(e=>add(e,false));
  (legacy||[]).forEach((e,i)=>add({source:'crop',kind:'plant',geometry:e,year:e.year,id:'soil-'+i,vid:e.vid,name:VM[e.vid]?.name||e.vid},true));
  events.sort((a,b)=>b.year-a.year||(b.month||0)-(a.month||0)||(b.day||0)-(a.day||0));
  const recent=new Map();
  for(const e of events){
    if(!e.family||e.year<year-2)continue;
    if(!recent.has(e.family))recent.set(e.family,[[],[],[]]);
    recent.get(e.family)[year-e.year].push(e);
  }
  const previous=new Map(),finished=new Set(),used=new Set();
  for(const e of entries){
    if(e.year===year&&e.rid&&(e.source==="crop"||e.kind==="end"))used.add(e.rid);
    if(e.year===year-1&&e.shownOnMap)previous.set(e.rid,e);
    if(e.year===year&&e.rid&&e.kind==="end")finished.add(e.rid);
  }
  for(const id of used)previous.delete(id);
  return {events,unknown,recent,year,cell:unit(year),previous,finished};
}
function landOverlap(index,bed,vid,record){
  const now=landBox(bed,index.cell);
  const box=record?.geometry?landClip(now,landBox(record.geometry,index.cell)):now;
  const byYear=index.recent.get(VM[vid]?.family)||[[],[],[]];
  const hits=byYear.map(events=>events.map(e=>({e,clip:landClip(e.box,box)})).filter(h=>h.clip));
  const areas=hits.map(records=>landArea(records.map(h=>h.clip)));
  // All three years must share the very same patch, not just a bed identifier.
  const common=hits[1].some(a=>hits[2].some(b=>landClip(a.clip,b.clip)));
  return {hits,areas,level:common?'danger':areas[1]>0?'caution':null};
}
// Rectangular minimum-cost matching. Each selected crop gets its own free bed.
// Cost is the sum of same-family areas (cm²) in each year, including earlier
// crops this year. Stable input order breaks ties. No speculative yield scores.
function matchLand(cost){
  const n=cost.length;if(!n)return [];
  const m=cost[0].length;if(m<n)throw new RangeError('Not enough beds');
  const u=Array(n+1).fill(0),v=Array(m+1).fill(0),p=Array(m+1).fill(0),way=Array(m+1).fill(0);
  for(let i=1;i<=n;i++){
    p[0]=i;
    const min=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
    let j=0;
    do{
      used[j]=true;
      const k=p[j];let delta=Infinity,next=0;
      for(let q=1;q<=m;q++)if(!used[q]){
        const z=cost[k-1][q-1]-u[k]-v[q];
        if(z<min[q]){min[q]=z;way[q]=j;}
        if(min[q]<delta){delta=min[q];next=q;}
      }
      if(!Number.isFinite(delta))throw new RangeError('Invalid area');
      for(let q=0;q<=m;q++){
        if(used[q]){u[p[q]]+=delta;v[q]-=delta;}else min[q]-=delta;
      }
      j=next;
    }while(p[j]);
    do{const prev=way[j];p[j]=p[prev];j=prev;}while(j);
  }
  const result=Array(n);
  for(let j=1;j<=m;j++)if(p[j])result[p[j]-1]=j-1;
  return result;
}
function winterLabel(index,id){
  const last=index.previous?.get(id);
  return last?[cropDate(last.year,last.month),last.name,UX.noEnd].join(" · "):"";
}
function candidateCosts(index,free){
  return free.map(b=>{
    const box=landBox(b,index.cell);
    return {prior:index.previous?.has(b.id),known:index.events.some(e=>e.family&&e.year>=index.year-2&&landClip(e.box,box))};
  });
}
function landPlan(index,free,selected){
  const cache=new Map();
  const matrix=selected.map(vid=>{
    const family=VM[vid].family;
    if(!cache.has(family))cache.set(family,free.map(bed=>landOverlap(index,bed,vid)));
    return cache.get(family);
  });
  // Prefer an unoccupied bed. Within that set minimise overlap, then prefer known history.
  const flags=candidateCosts(index,free);
  const cost=matrix.map(row=>row.map(a=>Math.round(a.areas.reduce((s,n)=>s+n,0)*1e6)));
  const peak=cost.reduce((m,row)=>row.reduce((a,b)=>Math.max(a,b),m),0);
  const n=selected.length+1;
  const picks=matchLand(cost.map(row=>row.map((v,i)=>v+(flags[i].known?0:1/n)+(flags[i].prior?(peak+1)*n:0))));
  return picks.map((j,i)=>({vid:selected[i],rid:free[j].id,overlap:matrix[i][j]}));
}

function checkRot(fid,rid,year,pls,soil,beds,index){
  const vid=extractVid(pls?.[fid]?.[year]?.[rid]);
  if(!beds[rid]||!VM[vid]?.family)return null;
  if(!index){
    const field={id:fid,cellCm:100};
    index=landIndex(field,beds,landTimeline(field,beds,pls?.[fid]||{}),soil?.[fid],year);
  }
  return landOverlap(index,beds[rid],vid,pls?.[fid]?.[year]?.[rid]).level;
}
function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }

/* ══════════════════════════════════════
   共通UI
══════════════════════════════════════ */
function RuledLine({ mb }) {
  return <div style={{ height:1, background:C.inkLine, marginBottom:mb||16, opacity:.6 }}/>;
}
function SectionTitle({ children }) {
  return (
    <div className="section-title" style={{ display:"flex", alignItems:"baseline", gap:10, marginBottom:14 }}>
      <span style={{ fontSize:14, color:C.inkFaint, letterSpacing:3, fontFamily:HAND }}>◇</span>
      <span style={{ fontSize:14, color:C.ink, letterSpacing:2, fontFamily:HAND }}>{children}</span>
      <div style={{ flex:1, height:1, background:C.inkLine, opacity:.5 }}/>
    </div>
  );
}
function InkBtn({ children, onClick, primary,disabled=false }) {
  return (
    <button disabled={disabled} onClick={onClick} style={{
      background: primary ? C.ink : "transparent",
      color: primary ? C.paper : C.ink,
      border: "1.5px solid " + C.ink,
      borderRadius:2, padding:"12px 20px",
      fontSize:14, letterSpacing:2, cursor:"pointer",
      fontFamily:SERIF, width:"100%",
      boxShadow: primary ? "2px 2px 0 " + C.inkFaint : "none",
    }}>{children}</button>
  );
}
function OutlineBtn({ children, onClick }) {
  return (
    <button onClick={onClick} style={{
      background:"transparent", color:C.inkFaint,
      border:"1px solid " + C.inkLine, borderRadius:2,
      padding:"11px 20px", fontSize:14, letterSpacing:1,
      cursor:"pointer", fontFamily:SERIF, width:"100%",
    }}>{children}</button>
  );
}
function LedgerRow({ label, value }) {
  return (
    <div style={{ display:"flex", gap:16, padding:"9px 0", borderBottom:"1px solid " + C.inkLine }}>
      <span style={{ fontSize:14, color:C.inkFaint, width:72, flexShrink:0, fontFamily:HAND, letterSpacing:1 }}>{label}</span>
      <span style={{ fontSize:14, color:C.ink, fontFamily:SERIF }}>{value}</span>
    </div>
  );
}
function NumControl({ label, value, min, max, onChange }) {
  return (
    <div style={{ marginBottom:18 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
        <span style={{ fontSize:14, color:C.inkFaint, letterSpacing:2, fontFamily:HAND }}>{label}</span>
        <span style={{ fontSize:14, color:C.ink, fontFamily:SERIF, minWidth:24, textAlign:"right" }}>{value}</span>
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        <button onClick={function(){ if(value>min) onChange(value-1); }}
          style={{ width:34, height:34, border:"1px solid " + C.inkBorder, borderRadius:2, background:C.paper2,
            fontSize:16, color:value>min?C.ink:C.inkLine, cursor:value>min?"pointer":"default",
            display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontFamily:SERIF }}>－</button>
        <div style={{ flex:1, height:6, background:C.paper2, border:"1px solid " + C.inkLine, borderRadius:1, position:"relative" }}>
          <div style={{ position:"absolute", left:0, top:0, bottom:0, borderRadius:1,
            width:((value-min)/(max-min)*100)+"%", background:C.inkFaint }}/>
        </div>
        <button onClick={function(){ if(value<max) onChange(value+1); }}
          style={{ width:34, height:34, border:"1px solid " + C.inkBorder, borderRadius:2, background:C.paper2,
            fontSize:16, color:value<max?C.ink:C.inkLine, cursor:value<max?"pointer":"default",
            display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontFamily:SERIF }}>＋</button>
      </div>
    </div>
  );
}

/* ミニプレビュー */
function GridPreview({ rows, cols, grid, size, gap }) {
  const sz = size || 20;
  const gp = gap  || 2;
  return (
    <div style={{ display:"inline-flex", flexDirection:"column", gap:gp,
      border:"1px solid " + C.inkBorder, padding:gp, background:C.paper2 }}>
      {Array.from({length:rows}, function(_,r){
        return (
          <div key={r} style={{ display:"flex", gap:gp }}>
            {Array.from({length:cols}, function(_,c){
              const a = grid[r] && grid[r][c];
              return (
                <div key={c} style={{ width:sz, height:sz, flexShrink:0,
                  background: a ? C.inkFaint : "transparent",
                  border:"1px solid " + C.inkLine, opacity: a ? 1 : .5 }}/>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════
   ルート
══════════════════════════════════════ */
function saveWithRecovery(current,history) {
  var kept=history.slice(-5);
  for(;;){
    try {const raw=JSON.stringify({_write:writeTag(),...current,recovery:kept});localStorage.setItem("hatakebo_data",raw);return {saved:true,history:kept,raw};}
    catch(e){if(!kept.length)return {saved:false,history:history};kept.shift();}
  }
}
function OfflineNotice() {
  const [status,setStatus]=useState(window.hatakeboOfflineStatus||"preparing");
  useEffect(function(){function update(){setStatus(window.hatakeboOfflineStatus||"preparing");}window.addEventListener("hatakebo-offline-status",update);update();return function(){window.removeEventListener("hatakebo-offline-status",update);};},[]);
  return <div role="status" style={{fontSize:14,color:C.inkFaint,padding:"6px 0"}}>{status==="ready"?"電波のない場所でも使えます":status==="offline"?"電波がなくても記録できます":status==="preparing"?"畑で使えるよう準備しています…":"電波のある場所で一度開くと、畑で使う準備ができます"}</div>;
}
/* Geometry versions keep historical years intact; journal entries live with the farm
   so existing backup, restore and persistent undo include them atomically. */
function geometryAt(value, year) {
  var versions=value.versions||{};
  var key=Object.keys(versions).map(Number).filter(y=>y<=year).sort((a,b)=>b-a)[0];
  return key===undefined?value:Object.assign({},value,versions[key]);
}
function geometryVersion(value, next, year, keys) {
  function pick(v){return Object.fromEntries(keys.map(k=>[k,v[k]]));}
  var versions=Object.assign({0:pick(value)},value.versions||{});
  versions[year]=pick(next);
  return Object.assign({},value,pick(next),{versions});
}
const BED_GEOMETRY=["gx","gy","gl","ridgeW","orientation","name"];
const FARM_GEOMETRY=["rows","cols","grid","cellCm","widthM","heightM","landmarks"];
function normalizeRidges(raw){
  return Object.fromEntries(Object.entries(raw||{}).map(function([fid,group]){
    var merged={};
    Object.entries(group||{}).sort((a,b)=>Number(a[0])-Number(b[0])).forEach(function([key,value]){
      if(value&&Number.isFinite(value.gx)&&Number.isFinite(value.gl)){merged[key]={...value,id:key};return;}
      if(!/^\d{4}$/.test(key))return;
      Object.entries(value||{}).forEach(function([id,r]){if(!r||!Number.isFinite(r.gx)||!Number.isFinite(r.gl))return;var old=merged[id];merged[id]=old?geometryVersion(old,r,Number(key),BED_GEOMETRY):{...r,id,addedFrom:r.addedFrom||Number(key)};});
    });return [fid,merged];
  }));
}
function bedsAt(beds,year){return Object.fromEntries(Object.entries(beds||{}).filter(([id,r])=>(!r.addedFrom||r.addedFrom<=year)&&(!r.deletedFrom||r.deletedFrom>year)).map(([id,r])=>[id,geometryAt(r,year)]));}
function localDate(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
const WORK_TYPES={plant:"野菜を植えた",fertilizer:"肥料・堆肥を入れた",green:"緑肥の記録",greenSow:"緑肥をまいた",greenCut:"緑肥を刈った",greenMix:"緑肥を土に混ぜた",harvest:"収穫した",end:"栽培を終えた",weed:"草抜き",note:"メモを残す"};
function landTimeline(farm,beds,plantings) {
  var entries=(farm.journal||[]).map(entry=>{
    const work={...entry,source:"journal"};
    // Keep weeding readable by older versions that only accept known journal kinds.
    return entry.kind==="note"&&entry.activity==="weed"?{...work,kind:"weed",name:""}:work;
  });
  Object.entries(plantings||{}).forEach(([yr,ps])=>Object.entries(ps||{}).forEach(([rid,raw])=>{
    var rec=typeof raw==="string"?{vid:raw}:raw;
    if(!rec)return;
    const past=rec.past||[];
    const bed=beds[rid];
    const hasMapBed=bed&&(!bed.addedFrom||bed.addedFrom<=Number(yr))&&(!bed.deletedFrom||bed.deletedFrom>Number(yr));
    past.concat(rec.vid?[rec]:[]).forEach((p,i)=>{
      if(!p.vid)return;
      entries.push({id:"crop-"+yr+"-"+rid+"-"+i,source:"crop",continued:!!p.continued,kind:"plant",vid:p.vid,rid,year:Number(yr),plantingSource:raw,plantingIndex:i,shownOnMap:!!hasMapBed&&i===past.length,month:p.month||null,day:p.day||null,name:(VM[p.vid]||{}).name||p.vid,note:p.note||"",place:p.place||(beds[rid]?geometryAt(beds[rid],Number(yr)).name:"以前の畝"),geometry:p.geometry||null});
    });
  }));
  return entries.sort((a,b)=>(b.year||0)-(a.year||0)||(b.month||0)-(a.month||0)||(b.day||0)-(a.day||0)||(b.createdAt||0)-(a.createdAt||0));
}
function cropDate(year,month,day){
  if(document.documentElement.lang==="sw"){if(!month)return year?String(year):"未記入";return (day?day+" ":"")+["Jan","Feb","Mac","Apr","Mei","Jun","Jul","Ago","Sep","Okt","Nov","Des"][month-1]+(year?" "+year:"");} if(document.documentElement.lang==="pl"){
    if(!month)return year?String(year):"Nie zapisano";
    const m=["sty","lut","mar","kwi","maj","cze","lip","sie","wrz","paź","lis","gru"][month-1];
    return (day?day+" ":"")+m+(year?" "+year:"");
  }
  if(document.documentElement.lang==="id"){
    if(!month)return year?String(year):"未記入";
    const m=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"][month-1];
    return (day?day+" ":"")+m+(year?" "+year:"");
  }
  if(document.documentElement.lang==="en"){
    if(!month)return year?String(year):"Not recorded";
    const m=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][month-1];
    return (day?day+" ":"")+m+(year?" "+year:"");
  }
  return (year?year+"年":"")+(month?month+"月"+(day?day+"日":""):"");
}
function entryDate(e){return e.year?(cropDate(e.year,e.month,e.day)+(e.month?(e.day?"":"（詳細な日付不明）"):"（月日不明）")):"日付不明";}
function searchText(value){
  const text=String(value).toLocaleLowerCase();
  return document.documentElement.lang==="pl"?text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l"):text;
}
function cropMatches(v,query){
  const aliases={kale:"kale collard collards sukuma wiki sukumawiki",okra:"okra okro lady finger ladies fingers bhindi bamia",cowpea:"cowpea cowpeas black eyed pea black-eyed pea kunde",eggplant:"eggplant aubergine",zucchini:"zucchini courgette",rocket:"arugula rocket",chingensai:"bok choy pak choi",corn:"corn sweetcorn",broad_bean:"fava bean",negi:"spring onion scallion",hakusai:"napa cabbage",beetroot:"beetroot beet beets table beet",dill:"dill",radish:"radish salad radish"};
  const localAliases=document.documentElement.lang==="sw"?{kale:"sukuma wiki sukumawiki",okra:"bamia",cowpea:"kunde majani ya kunde",eggplant:"bilinganya biringanya biringani",amaranth:"mchicha",spinach:"spinachi spinashi spinach",onion:"kitunguu vitunguu maji",garlic:"kitunguu saumu vitunguu saumu",tomato:"nyanya",carrot:"karoti",pepper:"pilipili hoho",chili:"pilipili kali",cucumber:"tango matango",sweetpotato:"kiazi kitamu viazi vitamu",potato:"viazi mviringo viazi ulaya",beetroot:"biti bitiruti beetroot",dill:"dill dili",radish:"figili radish"}:document.documentElement.lang==="id"?{kale:"kale kubis daun",okra:"okra bendi",cowpea:"kacang tunggak kacang tolo kacang otok",eggplant:"terong terung",chili:"cabe cabai",cucumber:"timun ketimun mentimun",chingensai:"pakcoy pakcoi pak choi bok choy",cabbage:"kol kubis",bitter_melon:"peria pare",spinach:"spinach bayam eropa",sweetpotato:"ubi jalar ketela rambat",onion:"bawang bombay bombai",lettuce:"selada slada",zucchini:"zucchini zukini",beetroot:"bit beet bit merah",dill:"dill adas sowa",radish:"lobak merah radis"}:document.documentElement.lang==="pl"?{kale:"jarmuż jarmuz kapusta liściowa",okra:"okra ketmia jadalna",cowpea:"wspięga wężowata fasola czarne oczko",beetroot:"burak buraki buraczki burak czerwony",dill:"koper koperek",radish:"rzodkiewka rzodkiewki",parsley:"pietruszka naciowa natka pietruszki"}:{};
  return searchText(v.name+" "+v.kana+" "+(aliases[v.id]||"")+" "+(localAliases[v.id]||"")).includes(searchText(query.trim()));
}
function entryAtBed(entry,rid,beds){
  if(!entry.rid||entry.rid===rid)return true;
  var child=beds[rid],seen=new Set();
  while(child&&child.parentRid&&!seen.has(child.id)){
    seen.add(child.id);
    if(entry.rid===child.parentRid)return entry.source!=="crop"||entry.year<child.addedFrom;
    child=beds[child.parentRid];
  }
  return false;
}
function appendPlanting(old,incoming,historyOnly=false){
  var rec=typeof old==="string"?{vid:old}:old;
  var past=rec&&rec.past?rec.past.slice():[];
  if(historyOnly)return {...(rec||{vid:null}),past:past.concat(incoming)};
  if(rec&&rec.vid&&rec.month&&incoming.month&&rec.month*32+(rec.day||0)>incoming.month*32+(incoming.day||0))return {...rec,past:past.concat(incoming)};
  if(rec&&rec.vid){var prior={...rec};delete prior.past;past.push(prior);}
  return {...incoming,past};
}
function removePlantingEntry(plantings, farmId, entry) {
  const farmRecords=plantings[farmId];
  const yearRecords=farmRecords?.[entry.year];
  const raw=yearRecords?.[entry.rid];
  if(!raw||raw!==entry.plantingSource)return plantings;

  const record=typeof raw==="string"?{vid:raw}:raw;
  const past=record.past||[];
  const index=entry.plantingIndex;
  if(!Number.isInteger(index)||index<0||index>past.length)return plantings;

  const nextYear={...yearRecords};
  if(index<past.length){
    if(!past[index]?.vid)return plantings;
    const nextPast=past.filter((_,i)=>i!==index);
    if(record.vid||nextPast.length)nextYear[entry.rid]={...record,past:nextPast};
    else delete nextYear[entry.rid];
  }else{
    if(!record.vid)return plantings;
    // Removing the current planting clears the map without reviving an older crop.
    if(past.length)nextYear[entry.rid]={vid:null,past};
    else delete nextYear[entry.rid];
  }
  return {...plantings,[farmId]:{...farmRecords,[entry.year]:nextYear}};
}
function WorkTimeline({entries,onEdit,onRemove,limit}) {
  const [count,setCount]=useState(20);
  const [removing,setRemoving]=useState(null);
  if(!entries.length)return <p className="journal-empty">まだ記録はありません。覚えている作業から、少しずつ残せます。</p>;
  return <div className="work-timeline">{entries.slice(0,limit||count).map(e=><article key={e.id}>
    <div className="work-date">{entryDate(e)} · {e.place||"畑全体"}</div>
    <strong>{e.continued?UX.continued:WORK_TYPES[e.kind]||"作業"}{e.name?"："+e.name:""}</strong>
    {e.amount&&<div>量：{e.amount}</div>}{e.note&&<p style={{whiteSpace:"pre-wrap"}}>{e.note}</p>}
    {onRemove&&<div className="journal-actions">{removing===e.id?
      <><span>{HISTORY_LABELS.deleteRecord}{e.shownOnMap?" "+HISTORY_LABELS.deleteCurrentPlanting:""}</span>
        <button onClick={()=>setRemoving(null)}>{HISTORY_LABELS.cancel}</button>
        <button onClick={()=>{setRemoving(null);onRemove(e);}}>{HISTORY_LABELS.remove}</button></>:
      <>{e.source==="journal"&&onEdit&&<button onClick={()=>onEdit(e)}>訂正</button>}
        <button onClick={()=>setRemoving(e.id)}>削除</button></>}</div>}
  </article>)}{!limit&&entries.length>count&&<button onClick={()=>setCount(count+20)}>さらに前の記録を見る</button>}</div>;
}
const HISTORY_LABELS = {
  "records": "畝ごとの記録",
  "layouts": "以前の畑の図",
  "navigation": "記録の見方",
  "empty": "この年の記録はまだありません",
  "emptyBed": "この畝の記録はまだありません",
  "shared": "全体に行ったこと",
  "former": "以前の畝",
  "edit": "内容を直す",
  "remove": "削除する",
  "cancel": "やめる",
  "deleteRecord": "この記録を削除しますか？",
  "deleteShared": "畑全体への記録です。削除すると、すべての畝の表示からなくなります。",
  "sharedEdit": "畑全体への記録です。内容を直すと、各畝の表示にも反映されます。",
  "deleteCurrentPlanting": "畑の図からもこの野菜が消えます。以前の作付けは履歴に残ります。",
  "details": "記録の内容",
  "more": "残りの記録も表示",
  "less": "表示を少なくする",
  "chartHelp": "点は記録した時期を示します。詳しくは下の記録を押してください。",
  "unknown": "日付が不明な記録は、下の一覧に表示しています。",
  "save": "配置図を保存",
  "savedNotice": "配置図を保存しました。",
  "pastSave": "{year}年の配置図を保存",
  "layoutEmpty": "この年に取っておいた畑の図はありません",
  "layoutHelp": "「作業を記録」を開き、画面下の「配置図を保存」を押すと、ここで見返せます。配置の変更前に自動で残した図も表示します。",
  "openLayout": "図を見る",
  "layoutYear": "{year}年の配置",
  "savedOn": "保存した日時",
  "automatic": "変更前に自動で保存",
  "manual": "自分で取っておいた図",
  "print": "印刷する",
  "deleteLayout": "この図だけを削除しますか？ 畑や作付けの記録は消えません。",
  "deletedLayout": "取っておいた図を削除しました",
  "legacyLayout": "この図には当時の畑の形が含まれないため、その年の形で表示しています。",
  "entries": "件",
  "month": "月"
};

/* History is a read-only projection of existing records; shared entries keep one ID. */
function historyWholePlace(p){return !p||[String.fromCharCode(30033,20840,20307),'Whole garden','Seluruh kebun','Cały ogród','Bustani nzima'].includes(p);}
function historyGroups(allBeds, entries, year) {
  const active=Object.values(bedsAt(allBeds,year)), groups=active.map((b,i)=>({key:'bed:'+b.id,rid:b.id,name:b.name,number:i+1,entries:[]}));

  const shared=[];
  entries.filter(e=>Number(e.year)===Number(year)).forEach(e=>{
    if(!e.rid&&historyWholePlace(e.place)){shared.push(e);return;}
    let group=e.rid?groups.find(g=>g.rid===e.rid):null;
    if(!e.rid){const matches=groups.filter(g=>g.name===e.place);if(matches.length===1)group=matches[0];}
    if(!group){
      const key=e.rid?'bed:'+e.rid:'place:'+e.place;
      group=groups.find(g=>g.key===key);
      if(!group){const old=e.rid&&allBeds[e.rid];group={key,rid:e.rid,name:old?geometryAt(old,year).name:e.place||DIARY_LABELS.missingPlace,former:!!e.rid,entries:[]};groups.push(group);}
    }
    group.entries.push(e);
  });
  if(!groups.length&&shared.length)groups.push({key:'unassigned',name:DIARY_LABELS.whole,entries:[]});
  groups.forEach(g=>{
    if(g.rid)entries.filter(e=>Number(e.year)===Number(year)&&e.source==='journal'&&e.rid&&e.rid!==g.rid&&entryAtBed(e,g.rid,allBeds)).forEach(e=>g.entries.push({...e,inherited:true}));
    g.entries=g.entries.concat(shared.map(e=>({...e,shared:true}))).sort((a,b)=>(a.month||13)-(b.month||13)||(a.day||32)-(b.day||32)||(a.createdAt||0)-(b.createdAt||0)||a.id.localeCompare(b.id));
  });
  return groups;
}
function historyEventTitle(e){return (e.continued?UX.continued:WORK_TYPES[e.kind]||DIARY_LABELS.note)+(e.name?' · '+e.name:'');}
function historyEventColor(e){return e.kind==='plant'?'#438063':e.kind==='harvest'?'#b66649':/^(fertilizer|green)/.test(e.kind)?'#aa812c':e.kind==='end'?'#73766c':'#547c9b';}
function HistoryStyle(){return <style>{`
  .history-view{font-family:${SANS};font-size:18px;line-height:1.7;color:#263e32;min-width:0;padding-top:16px;overflow-wrap:anywhere;user-select:text}
  .history-view *{box-sizing:border-box}.history-view button{font:inherit;line-height:1.5;min-height:48px;padding:10px 16px;border:1px solid #81978a;border-radius:5px;background:#fff;color:#263e32;cursor:pointer;white-space:normal;overflow-wrap:anywhere;max-width:100%}
  .history-view button:focus-visible,.history-view summary:focus-visible{outline:3px solid #257350;outline-offset:3px}.history-view button:disabled{color:#52685b;background:#edf1ec;cursor:default}.history-view .history-danger{border-color:#a04435;color:#91382c}
  .history-nav{display:flex;gap:8px;margin:0 0 20px;flex-wrap:wrap;padding:8px;background:#fff;border:1px solid #c7d1c6;border-radius:8px}.history-nav button{flex:1 1 180px}.history-nav button[aria-pressed=true]{background:#294b3b;color:white;border-color:#294b3b;font-weight:700}
  .history-intro,.history-empty{padding:16px 20px;background:#fff;border:1px solid #d0d8ce;border-radius:7px;margin:0 0 20px}.history-intro p,.history-empty p{margin:0}.history-help{font-size:16px;color:#4e6254;line-height:1.7}
  .history-intro .history-help{font-size:14px;line-height:1.7}
  .history-bed{background:white;border:1px solid #bdcbbb;border-radius:8px;padding:24px;margin-bottom:24px;min-width:0}.history-bed h2{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;font-size:22px;margin:0 0 18px;line-height:1.5}.history-bed-number{font:italic 28px Georgia,serif;color:#4e6e54}.history-bed h2 small{font:16px ${SANS};font-weight:400;color:#526653}
  .history-calendar{margin-bottom:20px}.history-months{display:grid;grid-template-columns:repeat(var(--months),minmax(0,1fr));border-bottom:1px solid #91aa8e;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;background:#f5f7f1}.history-months span{text-align:center;padding:6px 0;border-left:1px solid #dce5d7}.history-chart-row{--mark-x:clamp(4px,var(--point),calc(100% - 4px));--label-left:max(8px,min(calc(var(--point) + 8px),calc(100% - var(--label-width) - 8px)));padding:9px 0 13px;position:relative;background:repeating-linear-gradient(to right,#e1e8dd 0,#e1e8dd 1px,transparent 1px,transparent calc(100% / var(--months)));border-bottom:1px solid #e7eddf}
  .history-chart-row .event-label{position:relative;display:block;width:max-content;max-width:calc(100% - 16px);margin-left:var(--label-left,8px);font-size:16px;line-height:1.65;white-space:normal;overflow-wrap:anywhere;background:white;padding:0 3px 5px;color:#294334}.history-chart-row .event-label strong{font-weight:600}.history-chart-row .event-date{font-variant-numeric:tabular-nums;white-space:nowrap}
  /* A label may shift left to fit. Its line starts only after the date dot. */
  .history-chart-row .event-line{position:absolute;bottom:13px;height:5px;left:calc(var(--mark-x) + 4px);width:max(0px,calc(var(--label-left) + var(--label-width) - var(--mark-x) - 4px));background:var(--underline);pointer-events:none}
  .history-chart-row .event-mark{position:absolute;left:var(--mark-x);bottom:11.5px;transform:translateX(-50%);height:8px;width:8px;border-radius:50%;background:#294334;border:1px solid white;box-sizing:border-box;pointer-events:none}
  .history-record{border-top:1px solid #d1dacc}.history-record summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:135px minmax(0,1fr) 20px;gap:12px;padding:16px 0;min-height:56px;align-items:start}.history-record summary::-webkit-details-marker{display:none}.history-record summary:after{content:'＋';color:#516c57}.history-record[open] summary:after{content:'−'}.history-record summary strong{font-weight:600}.history-record time{font-size:16px;color:#526653}.history-record .history-shared{display:block;width:fit-content;font-size:15px;background:#eef2e9;padding:2px 8px;margin-top:5px;border-radius:3px;color:#435e42}.history-record .record-snippet{display:block;font-size:16px;font-weight:400;margin-top:3px;white-space:pre-wrap}.history-record-body{padding:0 0 18px 147px}.history-record-body p{margin:0 0 14px;white-space:pre-wrap}.history-actions{display:flex;gap:10px;flex-wrap:wrap}.history-confirm{background:#fff7ef;padding:16px;border:1px solid #d5ad94;border-radius:5px;margin-top:12px}.history-confirm p{margin:0 0 12px}.history-view .history-more{display:block;margin:16px auto 0}
  .history-layout{background:#fff;border:1px solid #bdcbbb;border-radius:8px;margin-bottom:20px;padding:20px}.history-layout>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:20px;min-height:72px}.history-layout>summary::-webkit-details-marker{display:none}.history-layout>summary strong,.history-layout>summary span{display:block}.history-layout>summary .layout-link{margin-top:6px;text-decoration:underline;text-underline-offset:4px}.history-thumb{flex:0 0 100px;max-width:30%}.history-thumb svg{width:100%!important;height:auto!important;max-height:110px}.history-layout-map{max-width:620px;margin:22px auto;background:#faf8f1;padding:12px}.history-layout-map svg{width:100%!important;height:auto!important;max-height:600px}.history-layout dl{margin:16px 0}.history-layout dt{font-size:16px;color:#526653}.history-layout dd{margin:0 0 12px;white-space:pre-wrap}.history-layout-beds{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;padding:0;list-style:none;margin:16px 0}.history-layout-beds li{padding:8px 12px;background:#f2f5ed}.history-layout-beds strong{display:block}
  .history-view.is-small .history-bed{padding:16px}.history-view.is-small .history-record summary{grid-template-columns:minmax(0,1fr) 20px;gap:4px 8px}.history-view.is-small .history-record time{grid-column:1}.history-view.is-small .history-record summary>div{grid-column:1}.history-view.is-small .history-record summary:after{grid-column:2;grid-row:1 / span 2}.history-view.is-small .history-record-body{padding-left:0}.history-view.is-small .history-layout{padding:14px}.history-view.is-small .history-layout>summary{gap:12px;align-items:flex-start}.history-view.is-small .history-thumb{flex-basis:66px}.history-view.is-small .history-nav{gap:6px}.history-view.is-small .history-intro{padding:14px}.history-view.is-small .history-bed h2{gap:8px;font-size:20px}
`}</style>;}
function HistoryChartEvent({entry:e,start,count}){
  const label=useRef(null),[labelWidth,setLabelWidth]=useState(0),t=DIARY_LABELS;
  const category=e.kind.startsWith('green')?'green':e.kind;
  const color={plant:'#b5d7ae',fertilizer:'#efd18d',green:'#efd18d',harvest:'#efb4a8',end:'#d0d0cb',note:'#bcd4e4'}[category]||'#bcd4e4';
  const point=(e.month-start+(e.day?(e.day-.5)/new Date(e.year,e.month,0).getDate():.5))/count*100;
  // Let CSS use the same date coordinate for the dot and the start of the line.
  React.useLayoutEffect(()=>{
    const el=label.current,measure=()=>setLabelWidth(el.offsetWidth);
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(el);
    return()=>observer.disconnect();
  },[]);
  return <div className="history-chart-row" data-chart-entry={e.id} style={{'--point':point+'%','--label-width':labelWidth+'px','--underline':color}}>
    <span ref={label} className="event-label"><span className="event-date">{cropDate(null,e.month,e.day)}</span>{' · '}{e.name&&<><strong>{e.name}</strong>{' · '}</>}{t.verbs[category]||t.record}</span><i className="event-line"/><i className="event-mark"/>
  </div>;
}
function HistoryCalendar({entries,small}){
  const parts=small?[[1,6],[7,12]]:[[1,12]], lang=document.documentElement.lang||'ja';
  return <div aria-hidden="true">{parts.map(([start,end])=>{
    const dated=entries.filter(e=>e.month>=start&&e.month<=end),n=end-start+1;
    return <div className="history-calendar" key={start} style={{'--months':n}}>
      <div className="history-months">{Array.from({length:n},(_,i)=><span key={i} title={new Intl.DateTimeFormat(lang,{month:'long'}).format(new Date(2024,start+i-1,1))}>{small?start+i:new Intl.DateTimeFormat(lang,{month:'short'}).format(new Date(2024,start+i-1,1))}</span>)}</div>
      {dated.map(e=><HistoryChartEvent key={e.source+':'+e.id} entry={e} start={start} count={n}/>)}
    </div>;
  })}</div>;
}
function HistoryEntry({entry:e,onEdit,onRemove}){
  const t=HISTORY_LABELS,d=DIARY_LABELS,[confirming,setConfirming]=useState(false);
  return <details className="history-record" data-entry={e.id} data-shared={!!e.shared} onToggle={ev=>{if(!ev.currentTarget.open)setConfirming(false);}}>
    <summary><time>{entryDate(e)}</time><div><strong>{historyEventTitle(e)}</strong>{!e.name&&e.note&&<span className="record-snippet">{e.note.length>100?e.note.slice(0,100)+'…':e.note}</span>}{e.shared&&<span className="history-shared">{t.shared}</span>}{e.inherited&&<span className="history-shared">{d.bed}: {e.place}</span>}</div></summary>
    <div className="history-record-body">
      {e.amount&&<p>{e.shared?d.total:d.amount}: {e.amount}</p>}{e.note&&<p>{e.note}</p>}
      {e.shared&&<p className="history-help">{t.sharedEdit}</p>}
      {confirming?
        <div className="history-confirm" role="alert"><p>{t.deleteRecord}{e.shared?' '+t.deleteShared:''}{e.shownOnMap?' '+t.deleteCurrentPlanting:''}</p>
          <div className="history-actions"><button autoFocus onClick={()=>setConfirming(false)}>{t.cancel}</button>
            <button className="history-danger" onClick={event=>{setConfirming(false);event.currentTarget.closest('details').open=false;onRemove(e);}}>{t.remove}</button></div>
        </div>:
        <div className="history-actions">{e.source==='journal'&&<button onClick={()=>onEdit(e)}>{t.edit}</button>}<button className="history-danger" onClick={()=>setConfirming(true)}>{t.remove}</button></div>}
    </div>
  </details>;
}
function HistoryBed({index,bed,onLand,group:g,small,onEdit,onRemove}){
  const [expanded,setExpanded]=useState(false),t=HISTORY_LABELS,visible=expanded?g.entries:g.entries.slice(0,12);
  return <section className="history-bed" data-bed={g.key}>
    <h2>{g.number&&g.name!==g.number+"番畝"&&!new RegExp("^(?:0*"+g.number+")(?:$|[^0-9])").test(g.name)&&<span className="history-bed-number">{String(g.number).padStart(2,'0')}</span>}{g.name}{g.former&&<small>{t.former}</small>}<small>{landYear(index.year)}　{visible.length<g.entries.length?visible.length+" / ":""}{g.entries.length} {t.entries}</small></h2>
    <PreviousHere index={index} bed={bed} open={onLand}/>
    {g.entries.length?<><HistoryCalendar entries={visible} small={small}/>{visible.some(e=>!e.month)&&<p className="history-help">{t.unknown}</p>}{visible.map(e=><HistoryEntry key={e.source+':'+e.id} entry={e} onEdit={onEdit} onRemove={onRemove}/>)}{g.entries.length>12&&<button className="history-more" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?t.less:t.more} {!expanded&&'('+ (g.entries.length-12)+')'}</button>}</>:<p className="history-help">{LAND_TEXT.blankYear.replace("{y}",index.year)}</p>}
  </section>;
}
function HistoryLayout({snap,farm,onPrint,onRemove}){
  const t=HISTORY_LABELS,[confirming,setConfirming]=useState(false),date=new Date(snap.ts),savedFarm=snap.farm||farm;
  return <details className="history-layout" data-snapshot={snap.id} onToggle={e=>{if(!e.currentTarget.open)setConfirming(false);}}>
    <summary><div className="history-thumb" aria-hidden="true"><SnapMiniMap farm={savedFarm} ridges={snap.ridges||{}} plantings={snap.plantings||{}}/></div><div><strong>{t.layoutYear.replace('{year}',snap.year)}</strong><span>{Number.isNaN(date.getTime())?DIARY_LABELS.unknownDate:cropDate(date.getFullYear(),date.getMonth()+1,date.getDate())}</span><span className="layout-link">{t.openLayout}</span></div></summary>
    <div className="history-layout-map" role="img" aria-label={t.layoutYear.replace('{year}',snap.year)}><SnapMiniMap farm={savedFarm} ridges={snap.ridges||{}} plantings={snap.plantings||{}}/></div>
    {!snap.farm&&<p className="history-help">{t.legacyLayout}</p>}
    <dl><dt>{t.savedOn}</dt><dd>{Number.isNaN(date.getTime())?DIARY_LABELS.unknownDate:date.toLocaleString(document.documentElement.lang||'ja')}</dd><dt>{snap.automatic?t.automatic:t.manual}</dt>{snap.note&&<dd>{snap.note}</dd>}</dl>
    <ul className="history-layout-beds">{Object.values(snap.ridges||{}).map(r=><li key={r.id}><strong>{r.name}</strong>{(VM[extractVid((snap.plantings||{})[r.id])]||{}).name||DIARY_LABELS.blank}</li>)}</ul>
    <div className="history-actions"><button onClick={()=>onPrint(snap)}>{t.print}</button><button className="history-danger" onClick={()=>setConfirming(true)}>{t.remove}</button></div>
    {confirming&&<div className="history-confirm" role="alert"><p>{t.deleteLayout}</p><div className="history-actions"><button autoFocus onClick={()=>setConfirming(false)}>{t.cancel}</button><button className="history-danger" onClick={()=>onRemove(snap.id)}>{t.remove}</button></div></div>}
  </details>;
}
function HistoryView({land,active,onLand,allBeds,entries,year,view,onView,snapshots,farm,small,onEdit,onRemove,onPrint,onRemoveSnapshot}){
  const t=HISTORY_LABELS,groups=historyGroups(allBeds,entries,year),saved=snapshots.filter(s=>Number(s.year)===Number(year));
  return <div className={'history-view'+(small?' is-small':'')} onClick={e=>e.stopPropagation()}>
    <div className="history-nav" role="group" aria-label={t.navigation}>{[['records',t.records],['layouts',t.layouts]].map(([key,label])=><button key={key} aria-pressed={view===key} onClick={()=>onView(key)}>{label}</button>)}</div>
    {view==='records'?<>

      {groups.some(g=>g.entries.length)?<details className="ux-legend"><summary>{LAND_TEXT.guide}</summary><p className="history-help">{t.chartHelp} {t.month} 1–12</p></details>:<div className="history-empty">{LAND_TEXT.blankYear.replace("{y}",year)}</div>}
      {groups.map(g=><HistoryBed key={g.key+':'+year} group={g} index={land} bed={active[g.rid]} onLand={onLand} small={small} onEdit={onEdit} onRemove={onRemove}/>)}
    </>:<><div className="history-intro">{land.events.some(e=>e.box)&&<button type="button" className="land-link" onClick={()=>onLand(null)}>{LAND_TEXT.otherBeds}</button>}<p className="history-help">{t.layoutHelp}</p></div>{!saved.length&&<div className="history-empty">{t.layoutEmpty}</div>}{saved.map(s=><HistoryLayout key={s.id} snap={s} farm={farm} onPrint={onPrint} onRemove={onRemoveSnapshot}/>)}</>}
  </div>;
}

// Share a single browser entry when one sheet replaces another (plan → record).
const panelStack=[];
let closingMarker=null;
function usePanelHistory(close){
  const handler=useRef(close);handler.current=close;
  React.useLayoutEffect(()=>{
    const marker="panel-"+Date.now()+"-"+Math.random();
    const state={...history.state,bedTool:marker};
    if(closingMarker&&history.state?.bedTool===closingMarker)history.replaceState(state,"");
    else history.pushState(state,"");
    closingMarker=null;
    panelStack.push(marker);
    function back(){
      if(panelStack.at(-1)!==marker||history.state?.bedTool===marker)return;
      if(handler.current()===false)history.pushState(state,"");
    }
    window.addEventListener("popstate",back);
    return ()=>{
      window.removeEventListener("popstate",back);
      panelStack.splice(panelStack.indexOf(marker),1);
      if(history.state?.bedTool===marker){
        closingMarker=marker;
        queueMicrotask(()=>{if(closingMarker===marker&&history.state?.bedTool===marker){closingMarker=null;history.back();}});
      }
    };
  },[]);
}
function WorkForm({writing,multiple,farm,beds,initial,index,timeline,legacy,byYear,onPlan,onLand,onSave,onClose,onSaveLayout,canSaveLayout,layoutSaveLabel,layoutSaveError}) {
  const [layoutAttempted,setLayoutAttempted]=useState(false);
  const layoutNoticeRef=useRef(null);
  useEffect(()=>{if(layoutAttempted&&!canSaveLayout&&layoutNoticeRef.current)layoutNoticeRef.current.focus({preventScroll:true});},[layoutAttempted,canSaveLayout]);
  const [kind,setKind]=useState(initial.kind||"fertilizer");
  const isWeeding=kind==="weed";
  const legacyPlace=!!initial.id&&!initial.rid&&!historyWholePlace(initial.place);
  const [rid,setRid]=useState(initial.rid||(legacyPlace?"__legacy_place__":""));
  const [monthOnly,setMonthOnly]=useState(!!initial.id&&!!initial.month&&!initial.day);
  const [name,setName]=useState(initial.name||"");
  const [vid,setVid]=useState(initial.suggestedVid||"");
  const [vegQuery,setVegQuery]=useState("");
  const [amount,setAmount]=useState(initial.amount||"");
  const [note,setNote]=useState(initial.note||"");
  const [unknown,setUnknown]=useState((!!initial.id&&!initial.month)||(!!initial.year&&initial.year!==new Date().getFullYear()&&!initial.month));
  const [date,setDate]=useState(initial.year&&initial.month?initial.year+"-"+String(initial.month).padStart(2,"0")+"-"+String(initial.day||1).padStart(2,"0"):unknown?"":localDate());
  const [dateYear,setDateYear]=useState(String(initial.year||new Date().getFullYear()));
  const [error,setError]=useState("");
  const [ambiguous,ask]=useState(null);
  var yr=Number(unknown||!date?dateYear:date.slice(0,4));
  const values=JSON.stringify([kind,rid,vid,name,note,amount,date,dateYear,monthOnly,unknown]);
  const original=useRef(values),changed=original.current!==values;
  function requestClose(){if(changed&&!confirm(UX.discard))return false;onClose();return true;}
  usePanelHistory(requestClose);
  useEffect(()=>{
    if(!changed)return;
    function leave(e){e.preventDefault();e.returnValue="";}
    window.addEventListener("beforeunload",leave);return ()=>window.removeEventListener("beforeunload",leave);
  },[changed]);
  function toggleYear(checked){
    if(checked&&date)setDateYear(date.slice(0,4));
    if(!checked&&date.slice(0,4)!==dateYear)setDate("");
    setUnknown(checked);setError("");
  }
  const pickCrop=(id,el)=>{
    setVid(id);setError("");
    if(!rid)requestAnimationFrame(()=>{
      const next=el.closest('fieldset')?.querySelector('.bed-choice');
      if(next)next.scrollIntoView({block:"nearest"});
    });
  };
  const available=useMemo(()=>bedsAt(beds,yr),[beds,yr]);
  const [planning,setPlanning]=useState(false);
  const [editChoice,setEditChoice]=useState(false);
  const [choiceVersion,bumpChoice]=useState(0);
  const current=useMemo(()=>byYear?.[yr]||{},[byYear,yr]);
  const validYear=Number.isInteger(yr)&&yr>=1900&&yr<=2200;
  const plantIndex=useMemo(()=>kind!=="plant"||!validYear?null:yr===index.year?index:landIndex(farm,beds,timeline,legacy,yr),[kind,validYear,yr,index,farm,beds,timeline,legacy]);
  const field=useMemo(()=>validYear?geometryAt(farm,yr):farm,[farm,validYear,yr]);
  const offered=!!initial.suggestedVid;
  const concise=offered&&!editChoice;
  const many=kind==="plant"&&!offered&&!rid&&!vid&&yr===index.year&&Object.values(available).filter(r=>!extractVid(current[r.id])).length>1;
  function chooseBed(id){setRid(id);setError("");}
  function takePlan(next,chosen,id){
    setPlanning(false);setVid(chosen);chooseBed(id);setEditChoice(false);setVegQuery("");
    requestAnimationFrame(()=>{const form=document.querySelector(".land-work");if(form){form.scrollTop=0;form.querySelector("select")?.focus({preventScroll:true});}});
    onPlan(next,chosen,id);
  }
  function submit(e,decision){e.preventDefault();if(writing)return;
    if(!Number.isInteger(yr)||yr<1900||yr>2200||(!unknown&&!/^\d{4}-\d{2}-\d{2}$/.test(date))){setError("日付または年を確認してください。");return;}
    if(rid&&rid!=="__legacy_place__"&&!available[rid]&&!(initial.id&&initial.rid===rid)){setError("この年に記録する畝を選んでください。畑全体も選べます。");return;}
    if(kind==="plant"&&(!rid||!VM[vid]||!VM[vid].name.trim())){setError("野菜を植えた畝と、野菜を選んでください。");return;}
    if(kind==="note"&&!note.trim()&&!(initial.amount&&amount.trim())){setError(UX.emptyMemo);e.currentTarget.querySelector("textarea")?.focus();return;}
    var d=unknown?[yr,null,null]:date.split("-").map(Number);if(monthOnly&&!unknown)d[2]=null;
    let historyOnly=false;
    if(kind==="plant"){
      const crop=current[rid],active=extractVid(crop);
      const ends=(farm.journal||[]).filter(e=>e.kind==="end"&&e.rid===rid&&e.year===yr);
      const compare=e=>!d[1]||!e.month?null:d[1]!==e.month?d[1]-e.month:!d[2]||!e.day?null:d[2]-e.day;
      const dates=ends.map(compare);
      if(active)dates.push(compare(crop));
      historyOnly=dates.some(n=>n<0);
      if(!historyOnly&&dates.includes(null)){
        if(decision===undefined){ask(values);return;}
        historyOnly=decision;
      }
    }
    onSave({historyOnly,id:initial.id||"work_"+Date.now()+"_"+Math.random().toString(36).slice(2,7),kind:isWeeding?"note":kind,...(isWeeding?{activity:"weed"}:{}),rid:rid==="__legacy_place__"?null:rid||null,year:d[0],month:d[1],day:d[2],name:isWeeding?WORK_TYPES.weed:kind==="note"&&!initial.id?"":name.trim(),vid:isWeeding||kind!=="plant"&&!initial.id?"":vid,amount:isWeeding||kind==="note"&&!initial.amount?"":amount.trim(),note:note.trim(),createdAt:initial.createdAt||Date.now(),place:rid==="__legacy_place__"?initial.place:available[rid]?available[rid].name:initial.id&&initial.rid===rid?initial.place:"畑全体",geometry:initial.id&&initial.rid===rid&&initial.year===yr&&initial.geometry?initial.geometry:available[rid]?Object.fromEntries(BED_GEOMETRY.map(k=>[k,available[rid][k]])):initial.id&&(initial.rid===rid||rid==="__legacy_place__")?initial.geometry||null:null});
  }
  return <><EditDialog title={initial.id?"作業の記録を訂正":"作業を記録"} onClose={requestClose} compactClose><form className="journal-form" onSubmit={submit}>
    {multiple&&<strong style={{overflowWrap:"anywhere"}}>{farm.name}</strong>}
    <label>どこで<select value={rid} onChange={e=>{chooseBed(e.target.value);bumpChoice(v=>v+1);}}><option value="">{kind==="plant"?LAND_TEXT.bedPrompt:"畑全体"}</option>{legacyPlace&&<option value="__legacy_place__">{initial.place}</option>}{Object.values(available).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}{initial.id&&rid&&rid!=="__legacy_place__"&&!available[rid]&&<option value={rid}>{initial.place}（以前の畝）</option>}</select></label>
    <label>何をした<select value={kind.startsWith("green")?"green":kind} onChange={e=>setKind(e.target.value)}>{Object.entries(WORK_TYPES).filter(([k])=>!["greenSow","greenCut","greenMix"].includes(k)&&(k!=="end"||initial.kind==="end")&&(k!=="plant"||!initial.id)).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    {kind.startsWith("green")&&kind!=="green"&&<span className="journal-help" style={{marginTop:-12}}>{WORK_TYPES[kind]}</span>}
    {kind==="plant"?<fieldset className={concise?"bc-selected":undefined} style={{border:0,padding:0,minWidth:0}}>
      <legend>{concise?LAND_TEXT.checkPlant:LAND_TEXT.workCrop}</legend>
      {!concise&&<><input aria-label="野菜を探す" placeholder="野菜の名前で探す" value={vegQuery} onChange={e=>setVegQuery(e.target.value)}/><span className="journal-help">今の月の候補から並びます。季節外の野菜も選べます。</span><div className="bc-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(105px,1fr))",gap:8,maxHeight:230,overflowY:"auto",margin:"10px 0"}}>{seasonalVegetables(VEGGIES,new Date().getMonth()+1).filter(v=>cropMatches(v,vegQuery)).map(v=><button type="button" key={v.id} aria-label={v.name} aria-pressed={vid===v.id} onClick={e=>pickCrop(v.id,e.currentTarget)} style={{padding:8,border:"2px solid "+(vid===v.id?C.indigo:C.inkLine),background:vid===v.id?C.indigoPale:C.paper,color:C.ink,display:"flex",flexDirection:"column",alignItems:"center"}}><VeggieStamp id={v.id} size={36}/>{v.name}</button>)}</div></>}
      {vid&&VM[vid]&&plantIndex&&Object.keys(available).length>0?
        <BedChoice key={JSON.stringify([yr,vid,choiceVersion])} index={plantIndex} farm={field} available={available} current={current} rid={rid} vid={vid} change={chooseBed} allowCompare={!offered}/>:
        <p role="status">{vid&&VM[vid]?"選択中："+VM[vid].name:"野菜を1つ選んでください"}</p>}
      {concise&&<button type="button" className="bc-link" onClick={()=>setEditChoice(true)}>{LAND_TEXT.different}</button>}
      {many&&<button type="button" className="bc-link bc-many" aria-haspopup="dialog" onClick={()=>setPlanning(true)}>{LAND_TEXT.chooseMany}</button>}
      {rid&&extractVid(current[rid])&&<span className="journal-help bc-existing">前の野菜がある場合は、履歴に残して植え替えます。</span>}
    </fieldset>:kind==="note"?<label>メモ<textarea aria-label="メモ" maxLength={1000} rows={4} value={note} onChange={e=>{setNote(e.target.value);setError("");}} placeholder="覚えておきたいこと"/></label>:!isWeeding&&<label>{kind==="fertilizer"?"肥料・堆肥の名前（任意）":kind.startsWith("green")?"緑肥の名前（任意）":"野菜の名前（任意）"}<input value={name} maxLength={80} onChange={e=>setName(e.target.value)} placeholder={kind==="fertilizer"?"例：牛ふん堆肥":kind.startsWith("green")?"例：エンバク":"分かる範囲で"}/></label>}
    {kind==="plant"&&!concise&&<CustomCropInput value={vid} onChange={setVid}/>}
    {kind==="plant"&&!Object.keys(available).length&&<p className="journal-help">この年には畝がありません。「畑のようす」で畝を作るか、畝がある年を選んでください。</p>}
    <label>いつ{!unknown&&!date&&validYear&&" · "+landYear(yr)}{unknown?<input aria-label="作業した年" aria-describedby="work-date-help" type="number" min="1900" max="2200" value={dateYear} onChange={e=>setDateYear(e.target.value)}/>:<input aria-label="いつ" aria-describedby="work-date-help" type={monthOnly?"month":"date"} value={monthOnly?date.slice(0,7):date} onChange={e=>{const v=e.target.value;if(v)setDateYear(v.slice(0,4));setDate(v&&v+(monthOnly?"-01":""));setError("");}}/>}</label><span id="work-date-help" className="journal-help" style={{marginTop:-12}}>{unknown?"覚えている年だけで残せます。":"以前の作業を残すときは、日付を変えてください。"}</span>
    <label className="journal-check"><input type="checkbox" checked={unknown} onChange={e=>toggleYear(e.target.checked)}/>月日が分からない（年だけ残す）</label>
    {validYear&&yr!==index.year&&<strong role="status">{UX.saveYear.replace("{y}",yr)}</strong>}
    {!!initial.id&&!!initial.month&&!initial.day&&!unknown&&<label className="journal-check"><input type="checkbox" checked={monthOnly} onChange={e=>setMonthOnly(e.target.checked)}/>{DIARY_LABELS.unknownDay}</label>}
    {kind==="note"?(initial.amount?<label>量<input maxLength={80} value={amount} onChange={e=>setAmount(e.target.value)}/></label>:null):(<details open={!!initial.amount||!!initial.note}><summary>{isWeeding?"メモを追加（任意）":"量・メモを追加（任意）"}</summary>{!isWeeding&&<label>量<input maxLength={80} value={amount} onChange={e=>setAmount(e.target.value)} placeholder="例：ひと袋、ひと握り、500g"/></label>}<label>メモ<textarea aria-label="メモ" maxLength={1000} rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="覚えておきたいこと"/></label></details>)}
    {error&&<p role="alert">{error}</p>}{kind==="plant"&&ambiguous===values?<div><p role="status">{UX.historyOnly}</p><div className="journal-actions"><button type="button" onClick={e=>submit(e,true)}>{UX.only}</button><button type="button" onClick={e=>submit(e,false)}>{UX.map}</button></div></div>:<div className="journal-actions"><button disabled={writing} className="journal-primary" type="submit">{initial.id?"訂正を保存":"記録を残す"}</button></div>}
  </form>
  {!initial.id&&onSaveLayout&&(canSaveLayout||layoutAttempted)&&<div className="work-layout-save" style={{borderTop:"1px solid "+C.inkLine,marginTop:24,paddingTop:16}}>
    {canSaveLayout&&<div className="journal-actions" style={{marginTop:0}}><button type="button" className="layout-save-button" style={{minHeight:48,maxWidth:"100%",whiteSpace:"normal",overflowWrap:"anywhere"}} onClick={()=>{setLayoutAttempted(true);onSaveLayout();}}>{layoutSaveLabel}</button></div>}
    {layoutAttempted&&!writing&&<p ref={layoutNoticeRef} tabIndex={-1} role="status" style={{marginBottom:0}}>{layoutSaveError?"この端末に保存できていません。バックアップで記録を残してください。":!canSaveLayout?HISTORY_LABELS.savedNotice:""}</p>}
  </div>}
  </EditDialog>
  {planning&&<Placement farm={field} index={plantIndex} beds={available} current={current} draft={{}} onBack={()=>setPlanning(false)} onLand={onLand} onPlant={takePlan}/>}
  </>;
}
const SECURITY_LABELS = {heading:"記録を安全に開けませんでした",body:"元の記録は消さずに残しています。まず控えを保存し、使えるバックアップか以前の記録から復旧してください。ブラウザーのデータは消さないでください。",download:"元の記録をファイルに保存",choose:"バックアップを選んで復旧",previous:"以前の記録",restore:"この記録から復旧",count:"畑の数",confirm:"現在の記録を退避して、選んだ記録に置き換えますか？",invalid:"このファイルは安全に読み込めませんでした。元の記録は変更していません。ハタケボで保存した別のバックアップをお試しください。",limit:"ファイルが大きすぎるか、記録の件数が上限を超えています。10MB以下のバックアップを選んでください。元の記録は変更していません。",saveFailed:"復旧用の記録を保存できませんでした。元の記録は置き換えていません。控えを保存し、端末の空き容量とブラウザーの保存設定を確認してください。",busy:"記録を確認しています…",noPrevious:"この端末には、復旧に使える以前の記録が見つかりませんでした。",retry:"もう一度開く"};
function downloadRecordText(raw,name){
  const url=URL.createObjectURL(new Blob([raw],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function recordStorage(){try{return window.localStorage;}catch(e){return {getItem(){throw Error("storage");},setItem(){throw Error("storage");}};}}
// Keep the exact revision that produced the in-memory records. Opening a tab is read-only.
function readLedger(){
  let revision;
  const loaded=window.HatakeboRecordSafety.load({getItem(k){return revision=recordStorage().getItem(k);}});
  return {...loaded,revision};
}
// Chrome can deliver a storage event *after* another tab obtains the web lock.
// A single opaque receipt in IndexedDB lets the new writer wait until its
// localStorage view has caught up. No garden data goes into this database.
let receiptConnection;
function receiptDB(){
  if(!receiptConnection)receiptConnection=new Promise((resolve,reject)=>{
    const request=indexedDB.open("hatakebo-write-order",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("receipt");
    request.onerror=request.onblocked=()=>reject(Error("storage"));
    request.onsuccess=()=>{
      const db=request.result;
      db.onversionchange=()=>{db.close();receiptConnection=null;};
      db.onclose=()=>{receiptConnection=null;};
      resolve(db);
    };
  });
  return receiptConnection;
}
function writeTag(){return Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);}
function tagOf(raw){return raw?.startsWith('{"_write":')?raw.split('"',5)[3]:"";}
function receiptTurn(db,action){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("receipt","readwrite"),store=tx.objectStore("receipt"),get=store.get(1);
    let ran=false,value;
    tx.oncomplete=()=>resolve({ran,value});
    tx.onabort=()=>ran?resolve({ran,value}):reject(tx.error||Error("storage"));
    get.onsuccess=()=>{
      try{
        const raw=localStorage.getItem("hatakebo_data"),last=get.result;
        // A previous release or a cleared browser can leave an unrelated receipt.
        if(last&&last.tag!==tagOf(raw)&&Math.abs(Date.now()-last.at)<5000)return;
        value=action();ran=true;
        const now=localStorage.getItem("hatakebo_data");
        if(raw!==now)store.put({tag:tagOf(now),at:Date.now()},1);
      }catch(e){reject(e);}
    };
  });
}
async function ledgerWrite(action){
  async function write(){
    let db;
    try{db=await receiptDB();}catch{
      // Some private contexts only allow localStorage. Keep the web lock
      // across the next notification turn in those browsers.
      const value=action();await new Promise(done=>setTimeout(done,32));return value;
    }
    for(let attempt=0;attempt<30;attempt++){
      const turn=await receiptTurn(db,action);
      if(turn.ran)return turn.value;
      await new Promise(done=>setTimeout(done,12));
    }
    throw Error("stale");
  }
  return navigator.locks?.request?navigator.locks.request("hatakebo_data",write):write();
}
function sameRecord(a,b){return a===b||JSON.stringify(a)===JSON.stringify(b);}
// Only merge independent additions. Never infer how to reconcile edits, deletions or imports.
function mergeJournal(base,local,remote){
  if(!base||!remote||base.farms.length!==local.farms.length||base.farms.length!==remote.farms.length)return null;
  for(const k of ["plantings","ridges","soil","snapshots"]){
    if(!sameRecord(base[k],local[k])||!sameRecord(base[k],remote[k]))return null;
  }
  const result=[];
  let added=false;
  for(const [i,{journal=[],...farm}] of base.farms.entries()){
    const {journal:a=[],...left}=local.farms[i],{journal:b=[],...right}=remote.farms[i];
    if(!sameRecord(farm,left)||!sameRecord(farm,right)||!sameRecord(journal,a.slice(0,journal.length))||!sameRecord(journal,b.slice(0,journal.length)))return null;
    const extra=a.slice(journal.length);
    if(extra.some(e=>b.some(other=>other.id===e.id)||e.kind==="end"||e.kind==="plant"))return null;
    if(extra.length)added=true;
    result.push(extra.length?{...right,journal:b.concat(extra)}:remote.farms[i]);
  }
  return added?{...local,farms:result}:null;
}
function RecordRecovery(){
  const t=SECURITY_LABELS,s=window.HatakeboRecordSafety;
  const [error,setError]=useState(""),[busy,setBusy]=useState(false),[selected,setSelected]=useState(0);
  const [choices]=useState(()=>s.candidates(recordStorage()));
  function download(){try{const raw=localStorage.getItem("hatakebo_data");if(raw===null)throw Error();downloadRecordText(raw,"hatakebo_original_"+Date.now()+".json");}catch(e){setError(t.saveFailed);}}
  function restore(data){if(!confirm(t.confirm))return;try{s.replace(localStorage,data,{quarantine:true});window.location.reload();}catch(e){setError(t.saveFailed);}}
  async function choose(e){const file=e.target.files[0];e.target.value="";if(!file)return;setBusy(true);setError("");try{const data=await s.readFile(file);restore(data);}catch(err){setError(err.message==="limit"?t.limit:t.invalid);}finally{setBusy(false);}}
  return <main style={{maxWidth:680,margin:"24px auto",padding:24,background:C.paper,color:C.ink,fontFamily:UI_FONT,lineHeight:1.8}}><h1 style={{fontSize:24}}>{t.heading}</h1><p style={{margin:"16px 0"}}>{t.body}</p><div style={{display:"grid",gap:16}}><button onClick={download} style={{minHeight:48,font:"inherit"}}>{t.download}</button><label style={{display:"grid",gap:8}}>{t.choose}<input type="file" accept=".json,application/json" disabled={busy} onChange={choose} style={{maxWidth:"100%",fontSize:16}}/></label>{choices.length?<><label>{t.previous}<select value={selected} onChange={e=>setSelected(Number(e.target.value))} style={{display:"block",width:"100%",minHeight:48,font:"inherit"}}>{choices.map((d,i)=><option key={i} value={i}>{i+1} · {d.farms[0].name.slice(0,60)} · {t.count}: {d.farms.length}</option>)}</select></label><button disabled={busy} onClick={()=>restore(choices[selected])} style={{minHeight:48,font:"inherit"}}>{t.restore}</button></>:<p>{t.noPrevious}</p>}<button disabled={busy} onClick={()=>window.location.reload()} style={{minHeight:48,font:"inherit"}}>{t.retry}</button>{busy&&<p role="status">{t.busy}</p>}{error&&<p role="alert" style={{color:"#9b3027"}}>{error}</p>}</div></main>;
}
class RecordBoundary extends React.Component {
  constructor(props){super(props);this.state={failed:false};}
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<RecordRecovery/>:this.props.children;}
}
function SecureRecordApp(){
  const [boot]=useState(readLedger);
  return boot.error?<RecordRecovery/>:<HatakeApp revision={boot.revision} initialData={boot.data} initialRecovery={boot.recovery}/>;
}
function HatakeApp({revision,initialData,initialRecovery}) {
  const [activeFarmId,setActiveFarmId]=useState(()=>{try{return localStorage.getItem("hatakebo_activeFarm");}catch{return null;}});
  useEffect(()=>{try{if(activeFarmId)localStorage.setItem("hatakebo_activeFarm",activeFarmId);}catch{}},[activeFarmId]);
  /* ── localStorage からデータを読み込む（初回のみ） ── */
  const [screen,setScreen]=useState(initialData.farms.length?"map":"setup");
  const [farms,setFarms]=useState(initialData.farms);
  const [plantings,setPlantings]=useState(initialData.plantings);
  const [ridges,setRidges]=useState(()=>normalizeRidges(initialData.ridges));
  const [snapshots,setSnapshots]=useState(initialData.snapshots);
  const [soil,setSoil]=useState(initialData.soil);

  /* ── データが変わるたびに自動保存 ── */
  const historyRef=useRef(initialRecovery), previousRef=useRef({...initialData,ridges}), undoingRef=useRef(false);
  const [undoCount,setUndoCount]=useState(initialRecovery.length);
  const [recoveryLimited,setRecoveryLimited]=useState(false);
  const importBusyRef=useRef(false);
  const recordRevision=useRef(revision),pendingWrite=useRef(0),blocked=useRef(false);
  const [saveError,setSaveError]=useState(false),[conflict,setConflict]=useState(false);
  const [writing,setWriting]=useState(false);
  const snapshot={schemaVersion:2,farms,plantings,ridges,snapshots,soil};

  useEffect(()=>{
    function warn(e){if(pendingWrite.current||blocked.current||saveError){e.preventDefault();e.returnValue="";}}
    window.addEventListener("beforeunload",warn);return ()=>window.removeEventListener("beforeunload",warn);
  },[saveError]);
  function updateHistory(saved,requested){
    recordRevision.current=saved.raw;
    historyRef.current=saved.history;
    setRecoveryLimited(saved.history.length<requested.length);
    setUndoCount(saved.history.length);setSaveError(false);
  }
  function undoChange(){
    if(pendingWrite.current||blocked.current)return;
    try{if(recordStorage().getItem("hatakebo_data")!==recordRevision.current){alert(BED_TEXT.stale);return;}}catch{alert(BED_TEXT.saveFail);return;}
    const d=historyRef.current.at(-1);if(!d)return;
    undoingRef.current=true;
    setFarms(d.farms);setPlantings(d.plantings);setRidges(normalizeRidges(d.ridges));setSnapshots(d.snapshots);setSoil(d.soil);
    if(!d.farms.length)setScreen("setup");else{setActiveFarmId(d.farms.some(f=>f.id===activeFarmId)?activeFarmId:d.farms[0].id);setScreen("map");}
  }
  async function persist(next,mode){
    pendingWrite.current++;setWriting(true);
    try{
      return await ledgerWrite(()=>{
        if(blocked.current)return BED_TEXT.stale;
        let target=next,prior=previousRef.current,history=historyRef.current;
        const raw=localStorage.getItem("hatakebo_data");
        if(raw!==recordRevision.current){
          const other=readLedger();
          if(mode!=="auto"||other.error||raw!==other.revision)return BED_TEXT.stale;
          prior={...other.data,ridges:normalizeRidges(other.data.ridges)};
          target=mergeJournal(previousRef.current,next,prior);
          if(!target)return BED_TEXT.stale;
          history=other.recovery;
        }
        window.HatakeboRecordSafety.validate(target);
        const stack=mode==="undo"?history.slice(0,-1):history.concat(prior).slice(-5);
        if(localStorage.getItem("hatakebo_data")!==raw)return BED_TEXT.stale;
        const result=saveWithRecovery(target,stack);
        if(!result.saved)return BED_TEXT.saveFail;
        previousRef.current=target;
        updateHistory(result,stack);
        if(next!==target)setFarms(old=>old===next.farms?target.farms:old);
        return null;
      });
    }catch(e){return e.message==="stale"?BED_TEXT.stale:BED_TEXT.saveFail;}finally{pendingWrite.current--;if(!pendingWrite.current)setWriting(false);}
  }
  async function commitRidges(next){
    const error=await persist({...snapshot,ridges:next},"batch");
    if(!error)setRidges(next);
    return error;
  }
  React.useLayoutEffect(()=>{
    const undo=undoingRef.current;undoingRef.current=false;
    if(!undo&&Object.keys(snapshot).every(k=>previousRef.current?.[k]===snapshot[k]))return;
    persist(snapshot,undo?"undo":"auto").then(error=>{
      if(error===BED_TEXT.stale){blocked.current=true;setConflict(true);}
      else if(error)setSaveError(true);
    });
  },[farms,plantings,ridges,snapshots,soil]);
  async function registerFarm(farm){
    const next=farms.concat(farm);
    const error=await persist({...snapshot,farms:next},"register");
    if(!error){setFarms(next);setActiveFarmId(farm.id);}
    return error;
  }
  async function replaceRecords(data,quarantine){
    return ledgerWrite(()=>{
      if(blocked.current||saveError||pendingWrite.current||recordRevision.current!==localStorage.getItem("hatakebo_data")){alert(BED_TEXT.stale);return false;}
      window.HatakeboRecordSafety.replace({
        getItem:k=>localStorage.getItem(k),
        setItem:(k,v)=>localStorage.setItem(k,k==="hatakebo_data"?JSON.stringify({_write:writeTag(),...JSON.parse(v)}):v)
      },data,{quarantine});
      recordRevision.current=localStorage.getItem("hatakebo_data");
      return true;
    });
  }
  const conflictDialog=conflict&&<EditDialog title={UX.conflict} onClose={()=>setConflict(false)}>
    <p role="alert">{UX.changed}</p>
    <button style={EDIT_STYLE} onClick={exportData}>{UX.backup}</button>
    <button style={{...EDIT_STYLE,marginTop:12}} onClick={()=>{if(confirm(UX.reloadConfirm)){blocked.current=false;window.location.reload();}}}>{UX.reload}</button>
  </EditDialog>;
  const protection=conflictDialog||blocked.current&&<button style={{position:"fixed",zIndex:201,top:0,left:0,width:"100%",background:"#783e25",color:"white",padding:12}} onClick={()=>setConflict(true)}>{UX.conflict}</button>;





































  /* ── バックアップ：JSONファイルとしてダウンロード ── */
  function exportData() {
    const data = JSON.stringify({ schemaVersion:2, farms:farms, plantings:plantings, ridges:ridges, snapshots:snapshots, soil:soil }, null, 2);
    const blob = new Blob([data], { type:"application/json" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url;
    a.download = "hatakebo_backup_" + localDate() + ".json";
    a.click();
    URL.revokeObjectURL(url);
    try { localStorage.setItem("hatakebo_lastBackup", localDate()); } catch(e){}
    return a.download;
  }

  /* ── 復元：JSONファイルを読み込む ── */
  async function importData(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file||importBusyRef.current) return;
    importBusyRef.current=true;
    try {
        const d=await window.HatakeboRecordSafety.readFile(file);
        const normalized={...d,ridges:normalizeRidges(d.ridges)};
        if(!confirm("現在の畑と記録を、ファイル内の畑"+d.farms.length+"件に置き換えます。続けますか？（置き換え前の状態はこの端末に退避します）"))return;
        try{if(!await replaceRecords(normalized,false))return;}catch(err){alert(SECURITY_LABELS.saveFailed);return;}
        historyRef.current=[];previousRef.current=normalized;undoingRef.current=false;setUndoCount(0);setRecoveryLimited(false);
        setFarms(normalized.farms);setPlantings(normalized.plantings);setRidges(normalized.ridges);setSnapshots(normalized.snapshots);setSoil(normalized.soil);
        setActiveFarmId(normalized.farms[0]?.id||null);setScreen(normalized.farms.length?"map":"setup");
        alert("データを読み込みました！");
      } catch(err) {
        alert(err.message==="limit"?SECURITY_LABELS.limit:SECURITY_LABELS.invalid);
      } finally { importBusyRef.current=false; }
  }

  function onComplete(farm) {
    setActiveFarmId(farm.id);
    setFarms(function(prev){
      const ex = prev.find(function(f){ return f.id===farm.id; });
      if (ex) return prev.map(function(f){ return f.id===farm.id?farm:f; });
      return [...prev, farm];
    });
    setScreen("map");
  }

  const [showFaq, setShowFaq] = useState(false);

  /* ── 文字サイズ（標準・大きめ） ── */
  const [uiScale, setUiScale] = useState(function(){
    try { return Number(localStorage.getItem("hatakebo_uiScale")) >= 1.2 ? 1.2 : 1; } catch(e){ return 1; }
  });
  useEffect(function(){
    // Migrate only the display preference. The garden and its backups are independent.
    try { if(Number(localStorage.getItem("hatakebo_uiScale"))>1.2)localStorage.setItem("hatakebo_uiScale","1.2"); } catch(e){}
  },[]);
  function changeUiScale(v) {
    setUiScale(v);
    try { localStorage.setItem("hatakebo_uiScale", String(v)); } catch(e){}
  }

  if (screen === "setup" || farms.length===0) {
    return (
      <div style={{zoom:uiScale,"--ui-scale":uiScale}}>
        <LedgerStyle/>
        <FarmSetup farms={farms} onRegister={registerFarm} onComplete={()=>setScreen("map")} onSkip={farms.length>0?function(){setScreen("map");}:null}/>
        {protection}
      </div>
    );
  }
  return (
    <div data-record-write={writing?"pending":"ready"} style={{zoom:uiScale,"--ui-scale":uiScale}}>
      <LedgerStyle/>
      {protection}
      {recoveryLimited&&<div role="status" style={{padding:12,fontSize:14}}>今の記録は保存しました。空き容量が少ないため、一部の取り消し履歴を残せませんでした。「バックアップ」で控えを保存してください。</div>}
      {saveError && (
        <div style={{position:"fixed",top:0,left:0,right:0,zIndex:200,background:"#b3382c",color:"#fff",
          padding:"12px 16px",fontSize:14,fontFamily:UI_FONT,
          textAlign:"center",letterSpacing:1,lineHeight:1.7}}>
          {BED_TEXT.saveFail} 
          <button onClick={exportData} style={{minHeight:44,padding:6}}>{UX.backup}</button>
        </div>
      )}
      <FarmMap writing={writing||blocked.current} recordRevision={recordRevision} commitRidges={commitRidges} farms={farms} plantings={plantings} setPlantings={setPlantings} ridges={ridges} setRidges={setRidges}
        initialFarmId={activeFarmId} onActiveFarmChange={setActiveFarmId}
        snapshots={snapshots} setSnapshots={setSnapshots} soil={soil} setSoil={setSoil}
        onRenameFarm={function(fid, name){ setFarms(function(prev){ return prev.map(function(f){ return f.id===fid ? Object.assign({},f,{name:name}) : f; }); }); }}
        onAddFarm={function(){setScreen("setup");}}
        onDeleteFarm={function(fid){
          setFarms(function(prev){ return prev.filter(function(f){ return f.id!==fid; }); });
          setPlantings(function(prev){ const n=Object.assign({},prev); delete n[fid]; return n; });
          setRidges(function(prev){ const n=Object.assign({},prev); delete n[fid]; return n; });
          setSnapshots(function(prev){ const n=Object.assign({},prev); delete n[fid]; return n; });
        }}
        onExport={exportData} onImport={importData} onUndo={undoChange} canUndo={!writing&&undoCount>0} saveError={saveError}
        onUpdateFarm={onComplete}
        onRestoreImport={async function(){try{var raw=localStorage.getItem("hatakebo_before_import");if(!raw){alert("退避した記録はありません");return;}var d=window.HatakeboRecordSafety.parse(raw).data;d.ridges=normalizeRidges(d.ridges);if(!confirm("読み込み前の記録に戻しますか？"))return;if(!await replaceRecords(d,true))return;window.location.reload();}catch(e){alert(SECURITY_LABELS.saveFailed);}}}
        uiScale={uiScale} onChangeUiScale={changeUiScale}
        onShowFaq={function(){setShowFaq(true);}}/>
      {showFaq && <FAQScreen onClose={function(){setShowFaq(false);}}/>}
    </div>
  );
}

/* HatakeApp の showFaq state をグローバル化せずに済むよう
   一時的なトップレベルラッパーを設ける */
function HatakeRoot() {
  const [showFaq, setShowFaq] = useState(false);
}

/* ══════════════════════════════════════
   畑登録（セットアップ）
══════════════════════════════════════ */
const SETUP_STEPS = ["welcome","size","shape","landmarks","name","done"];

const LM_TYPES = [
  { id:"tree",     icon:"🌳", label:"木・林"       },
  { id:"building", icon:"🏠", label:"建物・塀"      },
  { id:"road",     icon:"🛤️", label:"道"           },
  { id:"water",    icon:"💧", label:"水路・池"      },
  { id:"fence",    icon:"🪵", label:"垣根・柵"      },
  { id:"other",    icon:"📌", label:"その他"        },
];


function landmarkIndex(item) {
  var i=LM_TYPES.findIndex(function(t){return item&&(t.id===item.id||t.icon===item.icon);});return i<0?5:i;
}
function LandmarkImage({item,size,x,y}) {
  useArtwork('HATAKEBO_LANDMARK_ATLAS');
  var i=landmarkIndex(item), n=size||26;
  return <svg x={x===undefined?undefined:x-n/2} y={y===undefined?undefined:y-n/2} width={n} height={n} viewBox={(i%3)+" "+Math.floor(i/3)+" 1 1"} role="img" aria-label={item&&(item.memo||item.label)||"目印"} style={{display:"inline-block",verticalAlign:"middle",pointerEvents:"none",overflow:"hidden",flexShrink:0}}><image href={window.HATAKEBO_LANDMARK_ATLAS} width="3" height="2" preserveAspectRatio="none"/></svg>;
}
function landmarkMarkup(item,size,x,y) {
  var i=landmarkIndex(item);return '<svg x="'+(x-size/2)+'" y="'+(y-size/2)+'" width="'+size+'" height="'+size+'" viewBox="'+(i%3)+' '+Math.floor(i/3)+' 1 1" style="overflow:hidden"><image href="'+window.HATAKEBO_LANDMARK_ATLAS+'" width="3" height="2" preserveAspectRatio="none"/></svg>';
}

const CELL_CM = 25; /* 1グリッド = 25cm */
const PRESETS = [
  { label:"プランター",        widthM:1.2, heightM:0.5 },
  { label:"小さな畑",          widthM:2.0, heightM:1.5 },
  { label:"家庭菜園（標準）",  widthM:5.0, heightM:3.0 },
  { label:"広い畑（30坪）",    widthM:10.0, heightM:10.0 },
];
function presetToGrid(p) {
  var cols = Math.max(2, Math.round(p.widthM  * 100 / CELL_CM));
  var rows = Math.max(2, Math.round(p.heightM * 100 / CELL_CM));
  return { rows:rows, cols:cols };
}

/* ══════════════════════════════════════
   はじめてガイド（3枚カード）
══════════════════════════════════════ */
function WelcomeGuide({ onClose, isTouchDevice }) {
  var [page, setPage] = React.useState(0);
  var CARDS = [
    { icon:"✏️", title:"畝（うね）を引く",
      body: "最初は「畝を作る」から向き・幅・場所を選べます。後から直すときは「畑を編集」を押してください。" },
    { icon:"🍅", title:"野菜をえらぶ",
      body:"畝を押すと、今のようすと最近の作業が見られます。「作業を記録」で野菜・肥料・緑肥などを残せます。" },
    { icon:"🔄", title:"連作をお知らせ",
      body:"去年と同じ場所に同じ仲間の野菜を植えようとすると、ハタケボが自動でお知らせします。" },
  ];
  var card = CARDS[page];
  var isLast = page === CARDS.length - 1;
  return (
    <div style={{position:"fixed",inset:0,zIndex:100,background:"rgba(28,20,8,0.55)",
      display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:C.paper,border:"2px solid "+C.ink,boxShadow:"6px 6px 0 rgba(28,20,8,0.3)",
        maxWidth:340,width:"100%",padding:"32px 24px",textAlign:"center"}}>
        <div style={{fontSize:14,color:C.inkFaint,letterSpacing:3,fontFamily:HAND,marginBottom:20}}>
          ハタケボの使い方　{page+1} / {CARDS.length}
        </div>
        <div style={{fontSize:56,marginBottom:16,lineHeight:1}}>{card.icon}</div>
        <div style={{fontSize:19,fontFamily:SERIF,letterSpacing:3,color:C.ink,marginBottom:14}}>{card.title}</div>
        <div style={{fontSize:14,color:C.inkFaint,fontFamily:HAND,lineHeight:2,letterSpacing:0.5,marginBottom:28,textAlign:"left"}}>{card.body}</div>
        <div style={{display:"flex",gap:6,justifyContent:"center",marginBottom:24}}>
          {CARDS.map(function(_,i){
            return <div key={i} style={{width:10,height:10,borderRadius:"50%",
              background:i===page?C.ink:C.inkLine}}/>;
          })}
        </div>
        <button
          onClick={function(){ if(isLast) onClose(); else setPage(page+1); }}
          style={{width:"100%",padding:"16px 0",border:"2px solid "+C.ink,background:C.ink,color:C.paper,
            fontSize:16,cursor:"pointer",fontFamily:SERIF,letterSpacing:3,
            boxShadow:"3px 3px 0 "+C.inkFaint,marginBottom:10}}>
          {isLast ? "はじめる" : "つぎへ"}
        </button>
        {!isLast && (
          <button onClick={onClose}
            style={{background:"none",border:"none",fontSize:14,color:C.inkFaint,cursor:"pointer",fontFamily:HAND,textDecoration:"underline",letterSpacing:1}}>
            とばす
          </button>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   かんたん目印エディタ（大きな畑向け）
══════════════════════════════════════ */
const EDIT_STYLE={width:"100%",minHeight:48,fontSize:16,padding:8,boxSizing:"border-box",background:C.paper,color:C.ink,border:"1px solid "+C.inkBorder};
function SimpleLandmarks({rows,cols,landmarks,onChange,pending,notify}) {
  const [type,setType]=useState("tree"),[side,setSide]=useState("top"),[name,setName]=useState("");
  const sides={top:"上側",bot:"下側",lft:"左側",rgt:"右側"};
  React.useLayoutEffect(()=>{
    if(pending)pending.current=()=>name.trim()?add():landmarks;
    if(notify)notify(!!name.trim());
  });
  function add(){
    var n=side==="top"||side==="bot"?cols:rows;
    var positions=Array.from({length:n},(_,i)=>i).sort((a,b)=>Math.abs(a-(n-1)/2)-Math.abs(b-(n-1)/2));
    var pos=positions.find(i=>!landmarks[side+"-"+i]);
    if(pos===undefined){alert("この側にはこれ以上置けません。登録済みの目印を編集してください。");return;}
    var t=LM_TYPES.find(t=>t.id===type);
    const next={...landmarks,[side+"-"+pos]:{...t,memo:name.trim().slice(0,20)}};
    onChange(next);setName("");return next;
  }
  return <div className="landmark-editor">
    <p className="landmark-help">目印は大まかな位置に置きます。名前は地図にも表示されます。</p>
    <div className="landmark-fields">
    <label>種類<select style={EDIT_STYLE} value={type} onChange={e=>setType(e.target.value)}>{LM_TYPES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
    <label>名前（任意）<input style={EDIT_STYLE} value={name} maxLength={20} placeholder="例：田中さんの家" onChange={e=>setName(e.target.value)}/></label>
    <label>畑のどちら側？<select style={EDIT_STYLE} value={side} onChange={e=>setSide(e.target.value)}>{Object.entries(sides).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    </div>
    <button className="landmark-add" style={EDIT_STYLE} onClick={add}>目印を追加</button>
    <div className="landmark-saved">{Object.entries(landmarks).map(([k,l])=><div key={k} className="landmark-item"><LandmarkImage item={l} size={36}/><span className="landmark-item-side">{sides[k.split("-")[0]]||"畑の中"}</span><input aria-label="目印の名前" style={EDIT_STYLE} value={l.memo||""} placeholder={l.label} maxLength={20} onChange={e=>onChange({...landmarks,[k]:{...l,memo:e.target.value}})}/><button aria-label={(l.memo||l.label)+"を削除"} onClick={()=>{if(!confirm("この目印を削除しますか？"))return;var next={...landmarks};delete next[k];onChange(next);}}>削除</button></div>)}</div>
  </div>;
}
function EditDialog({title,children,onClose,compactClose=false}) {
  const ref=useRef(null);
  useEffect(function(){var before=document.activeElement;ref.current.focus();return function(){if(before&&before.isConnected)before.focus();};},[]);
  function keys(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();onClose();}if(e.key==="Tab"){var nodes=Array.from(ref.current.querySelectorAll('button:not([disabled]),input:not([disabled]),select,textarea,summary,[tabindex="0"]')).filter(n=>n.getClientRects().length);if(!nodes.length){e.preventDefault();return;}var first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===ref.current)){e.preventDefault();first.focus();}}}
  return <div role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1} onKeyDown={keys} style={{position:"fixed",inset:0,zIndex:180,background:"#0007",display:"flex",alignItems:"center",justifyContent:"center",padding:12}} onClick={e=>e.stopPropagation()}><div className={compactClose?"land-work":undefined} style={{background:C.paper,color:C.ink,padding:20,width:"100%",maxWidth:600,maxHeight:"calc(90dvh / var(--ui-scale, 1))",overflowY:"auto",boxSizing:"border-box"}}><div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}><h2 style={{fontSize:22,flex:1}}>{title}</h2><button type="button" aria-label="閉じる" style={{...EDIT_STYLE,width:compactClose?48:"auto",flexShrink:0,fontSize:compactClose?24:16}} onClick={onClose}>{compactClose?<span aria-hidden="true">×</span>:"閉じる"}</button></div>{children}</div></div>;
}
// One edge is a straight run with soil on the same side. A change of side
// at a diagonal contact starts another run. Enclosed gaps have edges too.
function fieldEdges(grid){
  const h=grid.length,w=grid[0].length,edges=[];
  for(const vertical of [false,true]){
    const depth=vertical?w:h,along=vertical?h:w;
    const occupied=(a,b)=>!!(vertical?grid[a]?.[b]:grid[b]?.[a]);
    for(let b=0;b<=depth;b++){
      let sign=0,start=0;
      for(let a=0;a<=along;a++){
        const next=a===along?0:Number(occupied(a,b-1))-Number(occupied(a,b));
        if(sign===next)continue;
        if(sign)edges.push({vertical,b,start,end:a,sign,len:a-start});
        sign=next;start=a;
      }
    }
  }
  return edges;
}
function fieldLength(cm){
  const m=cm>=100;
  return Number((m?cm/100:cm).toFixed(m?4:2))+(m?" m":" cm");
}
// Trace empty cells from the margin. Gaps enclosed by soil need no label.
function mainFieldEdges(grid,edges){
  const rows=grid.length,cols=grid[0].length;
  const free=new Uint8Array(rows*cols),queue=[];
  function visit(x,y){
    if(x<0||y<0||x>=cols||y>=rows||grid[y][x])return;
    const i=y*cols+x;
    if(!free[i]){free[i]=1;queue.push(i);}
  }
  for(let x=0;x<cols;x++){visit(x,0);visit(x,rows-1);}
  for(let y=0;y<rows;y++){visit(0,y);visit(cols-1,y);}
  for(const i of queue){
    const x=i%cols,y=Math.floor(i/cols);
    visit(x-1,y);visit(x+1,y);visit(x,y-1);visit(x,y+1);
  }
  const limits=[[rows,0],[cols,0]];
  for(const {b,vertical} of edges){
    const pair=limits[+vertical];
    pair[0]=Math.min(pair[0],b);pair[1]=Math.max(pair[1],b);
  }
  const rim=e=>limits[+e.vertical].includes(e.b);
  return edges.filter(e=>{
    const [start,end]=limits[+!e.vertical],span=end-start;
    if(e.len===span)return true;
    if(e.len<2||e.len*5<span)return false;
    const side=e.b-(e.sign<0?1:0);
    return rim(e)||free[e.vertical?e.start*cols+side:side*cols+e.start];
  }).sort((a,b)=>Number(rim(b))-Number(rim(a))||b.len-a.len);
}
// Try the free side of each run, leaving clearance at inside corners. Never paint a number
// over a live cell, a different edge or a neighbouring label.
function dimensionDrawing(grid,edges,pitch,cm,pad){
  const rows=grid.length,cols=grid[0].length,w=cols*pitch,h=rows*pitch;
  const labels=[],reserved=[];
  const intersects=(a,b)=>a.x<b.r&&a.r>b.x&&a.y<b.d&&a.d>b.y;
  const outside=(x,y)=>x< -pad||y< -pad||x>w+pad||y>h+pad;
  function open(bounds){
    if(outside(bounds.x,bounds.y)||outside(bounds.r,bounds.d))return false;
    const box={x:bounds.x-3,y:bounds.y-3,r:bounds.r+3,d:bounds.d+3};
    if(reserved.some(b=>intersects(box,b)))return false;
    for(let y=Math.max(0,Math.floor(box.y/pitch));y<Math.min(rows,Math.ceil(box.d/pitch));y++)
      for(let x=Math.max(0,Math.floor(box.x/pitch));x<Math.min(cols,Math.ceil(box.r/pitch));x++)
        if(grid[y][x])return false;
    return true;
  }
  for(const e of edges){
    if(labels.length>=8)break;
    const {vertical:v,b,start,end,sign,len}=e;
    const a=start*pitch,z=end*pitch,c=b*pitch;
    const text=fieldLength(len*cm),length=Math.ceil([...text].reduce((n,k)=>n+(k==="m"?14:k==="."||k===" "?4.5:9),0))+5;
    const data={...e,text,a,z,c,id:[v?1:0,b,start,end,sign].join("-")};
    const mid=(a+z)/2,shift=Math.max(0,(z-a-length)/2);
    const adjacent=b-(sign<0?1:0);
    const beside=i=>Number(!!(v?grid[i]?.[adjacent]:grid[adjacent]?.[i]));
    const bias=(beside(start-1)-beside(end))*Math.max(0,Math.min(pitch*.8,(z-a)*.28,33+length/2-(z-a)/2));
    const offsets=v?[0,bias,shift,-shift]:[bias,0,shift,-shift];
    if(z-a<length-3&&len!==(v?rows:cols))continue;
    for(const offset of new Set(offsets)){
      const p=mid+offset,q=c+sign*18;
      const x=v?q:p,y=v?p:q,halfX=v?11:length/2,halfY=v?length/2:11;
      const box={x:x-halfX,y:y-halfY,r:x+halfX,d:y+halfY};
      if(!open(box))continue;
      reserved.push(box);labels.push({...data,x,y,length});break;
    }
  }
  return {labels,w,h};
}
function FieldCells({grid,change,cm=CELL_CM}){
  const [zoom,expand]=useState(false),[active,focus]=useState(0);
  const [width,measure]=useState(0),host=useRef(null),buttons=useRef(null);
  React.useLayoutEffect(()=>{
    const box=host.current;
    const observer=new ResizeObserver(()=>measure(box.clientWidth));
    observer.observe(box);measure(box.clientWidth);
    return ()=>observer.disconnect();
  },[]);
  const rows=grid.length,cols=grid[0].length,n=rows*cols,pad=30;
  const original=Math.floor(Math.min(width/cols,420/rows));
  const fit=Math.min(41,Math.max(2,Math.floor(Math.min((width-2*pad)/cols,360/rows))));
  const pitch=zoom?45:fit,size=pitch-1;
  const zoomFirst=!zoom&&original<23&&fit<23;
  const edges=useMemo(()=>mainFieldEdges(grid,fieldEdges(grid)),[grid]);
  const {labels,w,h}=useMemo(()=>dimensionDrawing(grid,edges,pitch,cm,pad),[grid,edges,pitch,cm]);
  const toXY=(e,p,q)=>e.vertical?[q,p]:[p,q];
  function key(e,i){
    const dest={ArrowUp:i-cols,ArrowDown:i+cols,ArrowLeft:i-1,ArrowRight:i+1,Home:i-i%cols,End:i-i%cols+cols-1}[e.key];
    if(dest==null)return;
    e.preventDefault();
    if(dest>=0&&dest<n)buttons.current.children[dest].focus();
  }
  function toggle(i,keyPress){
    if(!keyPress&&zoomFirst){
      expand(true);
      requestAnimationFrame(()=>buttons.current?.children[i]?.scrollIntoView({block:"nearest",inline:"center"}));
      return;
    }
    change(grid.map((row,r)=>r===Math.floor(i/cols)?row.map((v,c)=>c===i%cols?!v:v):row));
  }
  function description(e){
    const edge=e.vertical?(e.sign>0?UX.rightEdge:UX.leftEdge):(e.sign>0?UX.lowerEdge:UX.upperEdge);
    const [x,y]=toXY(e,e.start,e.b-(e.sign>0?1:0));
    return UX.edgeAt.replace("{r}",y+1).replace("{c}",x+1)+" · "+edge+" · "+e.text;
  }
  return <div style={{marginBottom:14}}>
    <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:6,justifyContent:"space-between",marginBottom:8}}>
      <span style={{fontSize:15,letterSpacing:0}}>{UX.unitCell}　{fieldLength(cm)}</span>
      {(fit<41||zoom)&&<button type="button" aria-pressed={zoom} style={{...EDIT_STYLE,width:"auto",minHeight:44,padding:"6px 12px"}} onClick={()=>expand(!zoom)}>{zoom?UX.fit:UX.zoom}</button>}
    </div>
    <div className="ux-cells" ref={host} style={{overflow:"auto",maxHeight:430,width:"100%",overscrollBehavior:"contain"}}>
      <div style={{position:"relative",margin:"auto",width:w+pad*2,height:h+pad*2}}>
        <div ref={buttons} style={{position:"absolute",top:pad,left:pad,display:"grid",gridTemplateColumns:"repeat("+cols+","+size+"px)",gap:1}}>
          {grid.flat().map((v,i)=><button type="button" key={i} tabIndex={i===Math.min(active,n-1)?0:-1} onFocus={()=>focus(i)}
            onKeyDown={e=>key(e,i)} onClick={e=>toggle(i,e.detail===0)} aria-pressed={!!v}
            aria-label={UX.edgeAt.replace("{r}",Math.floor(i/cols)+1).replace("{c}",i%cols+1)}
            style={{cursor:zoomFirst?"zoom-in":"pointer",background:v?C.ink:C.paper2,outlineOffset:-3,
              width:size,height:size,padding:0,minWidth:0,minHeight:0,border:"1px solid "+(v?C.ink:C.inkLine),borderRadius:0}}/>)}
        </div>
        <svg className="field-dimensions" role="img" aria-hidden={!labels.length} aria-label={UX.lengths+" · "+labels.map(description).join(" / ")}
          width={w+pad*2} height={h+pad*2} style={{pointerEvents:"none",position:"absolute",inset:0,overflow:"hidden",letterSpacing:0}}>
          <g transform={"translate("+pad+" "+pad+")"}>
            {labels.map(e=>{
              const q=e.c+e.sign*3,at=a=>"M"+toXY(e,a,q-3)+"L"+toXY(e,a,q+3);
              return <g key={e.id} data-edge={e.id}>
                <path d={"M"+toXY(e,e.a,q)+"L"+toXY(e,e.z,q)+at(e.a)+at(e.z)} fill="none" stroke={C.inkBorder} strokeWidth="1.25"/>
                <g transform={"translate("+e.x+" "+e.y+") rotate("+(e.vertical?-90:0)+")"}>
                  <rect x={-e.length/2} y="-11" width={e.length} height="22" fill={e.c===0||e.c===(e.vertical?w:h)?"none":C.paper}/>
                  <text textAnchor="middle" y="5.5" style={{fontFamily:"Arial, sans-serif",fontSize:16,fontWeight:600,letterSpacing:0,fill:C.ink}}>{e.text}</text>
                </g>
              </g>;
            })}
          </g>
        </svg>
      </div>
    </div>
  </div>;
}
function areaText(grid,cm){return Number((grid.flat().filter(Boolean).length*cm*cm/10000).toFixed(4))+" m²";}
function FarmEdit({farm,beds,onSave,onClose}) {
  const [w,setW]=useState(farm.cols*(farm.cellCm||100)/100),[h,setH]=useState(farm.rows*(farm.cellCm||100)/100),[lm,setLm]=useState(farm.landmarks||{});
  const [shape,setShape]=useState(farm.grid);
  const cm=farm.cellCm||100;
  const extent=(m,n)=>m>=.5&&m<=15?Math.max(1,Math.round(m*100/cm)):n;
  const rows=extent(h,farm.rows),cols=extent(w,farm.cols);
  const visible=useMemo(()=>makeGrid(rows,cols,(r,c)=>shape[r]?.[c]??true),[rows,cols,shape]);
  // Retain temporarily hidden cells until the user saves a smaller plot.
  function reshape(next){
    setShape(old=>makeGrid(Math.max(rows,old.length),Math.max(cols,old[0].length),(r,c)=>next[r]?.[c]??old[r]?.[c]??true));
  }
  const pending=useRef(null);
  function save(){
    if(!Number.isFinite(Number(w))||!Number.isFinite(Number(h))||w<.5||h<.5||w>15||h>15){alert("各辺は0.5〜15mで入力してください");return;}
    const grid=visible;
    if(!grid.some(row=>row.some(Boolean))){alert("畑として使う場所を1つ以上残してください");return;}
    const placed=pending.current?.();if(!placed)return;var moved={};Object.entries(placed).forEach(([k,v])=>{var parts=k.split("-"),side=parts[0];if(["top","bot","lft","rgt"].includes(side)){var max=side==="top"||side==="bot"?cols:rows;var idx=Math.min(Number(parts[1]),max-1);while(moved[side+"-"+idx]&&idx>0)idx--;if(moved[side+"-"+idx])throw Error("目印が収まりません。先に目印を減らしてください");moved[side+"-"+idx]=v;}else moved[k]=v;});
    var next={...farm,cols,rows,grid,widthM:cols*cm/100,heightM:rows*cm/100,landmarks:moved};
    if(Object.values(beds).some(r=>ridgePlacementError(next,r,{}))){alert("畝が畑の外に出ます。先に畝の位置・長さを変更してください。");return;}
    onSave(next);
  }
  return <EditDialog title="畑・目印を編集" onClose={onClose}><p>左上を基準に大きさを変えます。畝や作付け記録は引き継ぎます。</p><label>よこ幅（m）<input type="number" min="0.5" max="15" step="0.25" style={EDIT_STYLE} value={w} onChange={e=>setW(e.target.value)}/></label><label>たて幅（m）<input type="number" min="0.5" max="15" step="0.25" style={EDIT_STYLE} value={h} onChange={e=>setH(e.target.value)}/></label><p>寸法は登録時のマス単位に丸めます。</p><details style={{margin:"16px 0"}}><summary style={{minHeight:44,fontSize:16}}>使わない場所・畑の形を変更</summary><p>升を押すと使う／使わないを切り替えます。畝がある場所は保存時に確認します。</p><FieldCells grid={visible} change={reshape} cm={cm}/><p aria-live="polite" style={{textAlign:"center",margin:"8px 0"}}>{UX.cells} {visible.flat().filter(Boolean).length}　·　{areaText(visible,cm)}</p></details><SimpleLandmarks pending={pending} rows={rows} cols={cols} landmarks={lm} onChange={setLm}/><button className="journal-primary farm-save" style={{...EDIT_STYLE,background:C.ink,color:"white",borderColor:C.ink,cursor:"pointer"}} onClick={()=>{try{save();}catch(e){alert(e.message);}}}>変更を保存</button></EditDialog>;
}
// Show centimetre-scale values without rewriting untouched stored geometry.
function bedMetricText(value){return String(Number(Number(value).toFixed(2)));}
function bedMetricValue(value,original){
  if(String(value).trim()===""||!Number.isFinite(Number(value)))return NaN;
  var rounded=Number(bedMetricText(value));
  return rounded===Number(bedMetricText(original))?original:rounded;
}
function BedPositionPreview({farm,ridge,beds,invalid}) {
  const cm=farm.cellCm||100,pad=Math.max(farm.cols,farm.rows)*0.035;
  const box=ridgeBBox(ridge),validBox=Object.values(box).every(Number.isFinite)&&box.xb>box.xa&&box.yb>box.ya;
  return <figure className="bed-position-preview" style={{margin:"24px 0 0",padding:"16px 12px",border:"1px solid "+C.inkLine,background:C.paper}}>
    <figcaption style={{display:"flex",flexWrap:"wrap",gap:"4px 16px",justifyContent:"space-between",fontSize:16,lineHeight:1.5,marginBottom:12}}><strong>畑の見取り図</strong><span>{bedMetricText(farm.cols*cm/100)}m × {bedMetricText(farm.rows*cm/100)}m</span></figcaption>
    <svg role="img" aria-label="畑と畝の実寸比率プレビュー" viewBox={[-pad,-pad,farm.cols+2*pad,farm.rows+2*pad].join(" ")} style={{display:"block",width:"100%",height:240,background:C.paper2}}>
      <rect className="preview-field" width={farm.cols} height={farm.rows} fill="#e9dcc7"/>
      {farm.grid.flatMap((row,r)=>row.map((active,c)=>active?null:<rect key={r+"-"+c} x={c} y={r} width={1} height={1} fill={C.paper2}/>))}
      <rect width={farm.cols} height={farm.rows} fill="none" stroke={C.inkBorder} strokeWidth={1} vectorEffect="non-scaling-stroke"/>
      {Object.values(beds).filter(r=>r.id!==ridge.id).map(r=>{const b=ridgeBBox(r);return <rect key={r.id} x={b.xa} y={b.ya} width={b.xb-b.xa} height={b.yb-b.ya} fill="#cda77d" stroke={C.inkBorder} strokeWidth={1} vectorEffect="non-scaling-stroke"/>;})}
      {validBox&&<rect className="preview-edited-bed" x={box.xa} y={box.ya} width={box.xb-box.xa} height={box.yb-box.ya} fill={invalid?C.redPale:C.indigoPale} stroke={invalid?C.red:C.indigo} strokeWidth={3} strokeDasharray="6 3" vectorEffect="non-scaling-stroke"/>}
    </svg>
    <div style={{display:"flex",flexWrap:"wrap",gap:"8px 16px",marginTop:12,fontSize:14,lineHeight:1.5}}>
      <span style={{display:"inline-flex",alignItems:"center",gap:6}}><span aria-hidden="true" style={{width:18,height:12,background:C.indigoPale,border:"2px dashed "+C.indigo}}/>編集中の畝</span>
      <span style={{display:"inline-flex",alignItems:"center",gap:6}}><span aria-hidden="true" style={{width:18,height:12,background:"#cda77d",border:"1px solid "+C.inkBorder}}/>ほかの畝</span>
    </div>
  </figure>;
}
function BedEdit({farm,ridge,beds,onSave,onClose}) {
  var cm=farm.cellCm||100,b=ridgeBBox(ridge);
  var original=[(ridge.ridgeW||RWIDTH)*cm,ridge.gl*cm/100,b.xa*cm/100,b.ya*cm/100];
  const [ori,setOri]=useState(ridge.orientation),[width,setWidth]=useState(bedMetricText(original[0])),[len,setLen]=useState(bedMetricText(original[1])),[left,setLeft]=useState(bedMetricText(original[2])),[top,setTop]=useState(bedMetricText(original[3]));
  var values=[width,len,left,top].map((v,i)=>bedMetricValue(v,original[i]));
  var rw=values[0]/cm,gl=values[1]*100/cm;
  var unchanged=ori===ridge.orientation&&values.every((v,i)=>v===original[i]);
  var next=unchanged?{...ridge}:{...ridge,orientation:ori,ridgeW:rw,gl,gx:values[2]*100/cm+(ori==="H"?gl:rw)/2,gy:values[3]*100/cm+(ori==="H"?rw:gl)/2};
  var others={...beds};delete others[ridge.id];
  var error=!values.every(Number.isFinite)||values[0]<30||values[0]>120||values[1]<=0?"幅は30〜120cm、長さは0より大きい数値を入力してください":ridgePlacementError(farm,next,others);
  return <EditDialog title="畝の大きさ・位置" onClose={onClose}>
    <p>作付け記録を残して変更します。位置は畝の左端・上端までの距離です。</p>
    <div className="bed-edit-fields" style={{display:"grid",gap:14}}>
      <label style={{display:"grid",gap:6}}>向き<select style={EDIT_STYLE} value={ori} onChange={e=>setOri(e.target.value)}><option value="H">横に長い</option><option value="V">縦に長い</option></select></label>
      {[["畝幅（cm）",width,setWidth],["長さ（m）",len,setLen],["畑の左端から（m）",left,setLeft],["畑の上端から（m）",top,setTop]].map(([label,value,set])=><label key={label} style={{display:"grid",gap:6}}>{label}<input type="number" step={label==="畝幅（cm）"?1:0.01} style={EDIT_STYLE} value={value} onChange={e=>set(e.target.value)} onBlur={()=>set(v=>String(v).trim()!==""&&Number.isFinite(Number(v))?bedMetricText(v):v)}/></label>)}
    </div>
    <BedPositionPreview farm={farm} ridge={next} beds={beds} invalid={!!error}/>
    <p role="status" style={{lineHeight:1.6,color:error?C.red:C.ink}}>{error||"この位置に変更できます"}</p>
    <button style={EDIT_STYLE} disabled={!!error} onClick={()=>onSave(next)}>変更を保存</button>
  </EditDialog>;
}
function QuickLandmarkEditor({ rows, cols, grid, landmarks, setLandmarks, lmTypes }) {
  var [selSide, setSelSide] = React.useState(null); /* "top"|"bot"|"lft"|"rgt" */
  var [selType, setSelType] = React.useState(lmTypes[0] ? lmTypes[0].id : "tree");

  /* 辺の定義 */
  var SIDES = [
    { id:"top", label:"上辺（北）", axis:"H", max:cols },
    { id:"bot", label:"下辺（南）", axis:"H", max:cols },
    { id:"lft", label:"左辺（西）", axis:"V", max:rows },
    { id:"rgt", label:"右辺（東）", axis:"V", max:rows },
  ];

  /* 配置ポジション */
  var POSITIONS = [
    { id:"start",  label:"左寄り",  ratio:0.15 },
    { id:"center", label:"中央",    ratio:0.5  },
    { id:"end",    label:"右寄り",  ratio:0.85 },
    { id:"all",    label:"全体",    ratio:null },
  ];

  function placeAt(side, pos) {
    var t = lmTypes.find(function(t){ return t.id===selType; });
    if (!t) return;
    var newLM = Object.assign({}, landmarks);

    if (pos.ratio === null) {
      /* 全体：辺の全セルに配置 */
      var total = side.id === "top" || side.id === "bot" ? cols : rows;
      for (var i = 0; i < total; i++) {
        var key = side.id + "-" + i;
        /* 既存があれば上書きしない */
        if (!newLM[key]) newLM[key] = { id:t.id, icon:t.icon, label:t.label, memo:"" };
      }
    } else {
      var max = side.id === "top" || side.id === "bot" ? cols : rows;
      var idx = Math.min(max - 1, Math.round(pos.ratio * (max - 1)));
      var k = side.id + "-" + idx;
      newLM[k] = { id:t.id, icon:t.icon, label:t.label, memo:"" };
    }
    setLandmarks(newLM);
    setSelSide(null);
  }

  /* 設置済み目印のキーを辺ごとに集計 */
  function countSide(sid) {
    return Object.keys(landmarks).filter(function(k){ return k.startsWith(sid+"-"); }).length;
  }

  return (
    <div>
      {/* ダイアグラム */}
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:0, marginBottom:20 }}>
        {/* 上辺 */}
        {(function(){
          var cnt = countSide("top");
          var isSel = selSide === "top";
          return (
            <button onClick={function(){ setSelSide(isSel ? null : "top"); }}
              style={{ padding:"10px 60px", border:"2px solid "+(isSel?C.indigo:C.inkBorder),
                background:isSel?C.indigoPale:cnt>0?C.paper2:"transparent",
                color:isSel?C.indigo:C.ink, fontSize:14, cursor:"pointer", fontFamily:SERIF,
                letterSpacing:1, marginBottom:4, width:"100%", maxWidth:280 }}>
              {cnt > 0 ? "上辺 ✓ ("+cnt+"件)" : "上辺（北）をタップ"}
            </button>
          );
        })()}
        {/* 中段：左辺・畑・右辺 */}
        <div style={{ display:"flex", alignItems:"stretch", gap:4, width:"100%", maxWidth:280 }}>
          {(function(){
            var cnt = countSide("lft");
            var isSel = selSide === "lft";
            return (
              <button onClick={function(){ setSelSide(isSel ? null : "lft"); }}
                style={{ padding:"0 6px", border:"2px solid "+(isSel?C.indigo:C.inkBorder),
                  background:isSel?C.indigoPale:cnt>0?C.paper2:"transparent",
                  color:isSel?C.indigo:C.ink, fontSize:14, cursor:"pointer", fontFamily:SERIF,
                  writingMode:"vertical-rl", letterSpacing:1, flexShrink:0 }}>
                {cnt > 0 ? "左辺✓" : "左辺"}
              </button>
            );
          })()}
          <div style={{ flex:1, border:"2px solid "+C.ink, background:"#e9dcc7",
            display:"flex", alignItems:"center", justifyContent:"center",
            padding:"24px 0", fontSize:14, color:C.inkFaint, fontFamily:HAND }}>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:20 }}>🌾</div>
              <div style={{ fontSize:14, marginTop:4, letterSpacing:1 }}>{cols}×{rows}</div>
            </div>
          </div>
          {(function(){
            var cnt = countSide("rgt");
            var isSel = selSide === "rgt";
            return (
              <button onClick={function(){ setSelSide(isSel ? null : "rgt"); }}
                style={{ padding:"0 6px", border:"2px solid "+(isSel?C.indigo:C.inkBorder),
                  background:isSel?C.indigoPale:cnt>0?C.paper2:"transparent",
                  color:isSel?C.indigo:C.ink, fontSize:14, cursor:"pointer", fontFamily:SERIF,
                  writingMode:"vertical-rl", letterSpacing:1, flexShrink:0 }}>
                {cnt > 0 ? "右辺✓" : "右辺"}
              </button>
            );
          })()}
        </div>
        {/* 下辺 */}
        {(function(){
          var cnt = countSide("bot");
          var isSel = selSide === "bot";
          return (
            <button onClick={function(){ setSelSide(isSel ? null : "bot"); }}
              style={{ padding:"10px 60px", border:"2px solid "+(isSel?C.indigo:C.inkBorder),
                background:isSel?C.indigoPale:cnt>0?C.paper2:"transparent",
                color:isSel?C.indigo:C.ink, fontSize:14, cursor:"pointer", fontFamily:SERIF,
                letterSpacing:1, marginTop:4, width:"100%", maxWidth:280 }}>
              {cnt > 0 ? "下辺 ✓ ("+countSide("bot")+"件)" : "下辺（南）をタップ"}
            </button>
          );
        })()}
      </div>

      {/* 辺が選択されたら：種類と位置を選ぶ */}
      {selSide && (
        <div style={{ border:"2px solid "+C.indigo, background:C.indigoPale, padding:"16px 14px", marginBottom:16 }}>
          <div style={{ fontSize:14, color:C.indigo, fontFamily:SERIF, letterSpacing:2, marginBottom:12 }}>
            {SIDES.find(function(s){ return s.id===selSide; }).label}
          </div>

          {/* 種類 */}
          <div style={{ fontSize:14, color:C.indigo, fontFamily:HAND, marginBottom:6, letterSpacing:1 }}>目印の種類</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginBottom:14 }}>
            {lmTypes.map(function(t){
              var isSel = selType === t.id;
              return (
                <button key={t.id} onClick={function(){ setSelType(t.id); }}
                  style={{ padding:"7px 12px", border:"2px solid "+(isSel?C.indigo:C.inkBorder),
                    background:isSel?C.indigo:"transparent", color:isSel?C.paper:C.ink,
                    fontSize:14, cursor:"pointer", fontFamily:SERIF,
                    display:"flex", alignItems:"center", gap:5 }}>
                  <LandmarkImage item={t} size={28}/><span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* 位置 */}
          <div style={{ fontSize:14, color:C.indigo, fontFamily:HAND, marginBottom:6, letterSpacing:1 }}>配置する位置</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6 }}>
            {POSITIONS.map(function(pos){
              return (
                <button key={pos.id} onClick={function(){ placeAt(SIDES.find(function(s){ return s.id===selSide; }), pos); }}
                  style={{ padding:"12px 8px", border:"2px solid "+C.ink,
                    background:C.ink, color:C.paper,
                    fontSize:14, cursor:"pointer", fontFamily:SERIF, letterSpacing:1 }}>
                  {<LandmarkImage item={lmTypes.find(function(t){ return t.id===selType; })} size={24}/>} {pos.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 設置済み一覧 */}
      {Object.keys(landmarks).length > 0 && (
        <div style={{ marginTop:8 }}>
          <div style={{ fontSize:14, color:C.inkFaint, letterSpacing:2, marginBottom:6, fontFamily:HAND }}>設置済み目印</div>
          {(function(){
            var sides = [
              { id:"top", label:"上辺" }, { id:"bot", label:"下辺" },
              { id:"lft", label:"左辺" }, { id:"rgt", label:"右辺" },
            ];
            return sides.map(function(s){
              var keys = Object.keys(landmarks).filter(function(k){ return k.startsWith(s.id+"-"); });
              if (keys.length === 0) return null;
              /* 代表アイコンだけ表示 */
              var icons = keys.slice(0,3).map(function(k){ return <LandmarkImage key={k} item={landmarks[k]} size={24}/>; });
              return (
                <div key={s.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"6px 0", borderBottom:"1px solid "+C.inkLine }}>
                  <span style={{ fontSize:14, color:C.inkFaint, fontFamily:HAND, width:40 }}>{s.label}</span>
                  <span style={{ fontSize:14 }}>{icons}</span>
                  <span style={{ fontSize:14, color:C.inkFaint, fontFamily:HAND }}>{keys.length}件</span>
                  <button onClick={function(){
                    var n = Object.assign({}, landmarks);
                    keys.forEach(function(k){ delete n[k]; });
                    setLandmarks(n);
                  }} style={{ marginLeft:"auto", padding:"2px 8px", border:"1px solid "+C.inkLine,
                    background:"transparent", fontSize:14, cursor:"pointer", fontFamily:SERIF, color:C.red }}>消す</button>
                </div>
              );
            });
          })()}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════
   目印エディタ
══════════════════════════════════════ */
function LandmarkEditor({ rows, cols, grid, landmarks, setLandmarks, selType, lmTypes, editLM, setEditLM }) {
  const BS = 28;
  const CS = 28;
  const GAP = 3;
  function getType(id) { return lmTypes.find(function(t){ return t.id===id; }); }
  function tapKey(key) {
    if (landmarks[key]) {
      setEditLM({ key:key, memo:landmarks[key].memo||"" });
    } else {
      var t = getType(selType);
      setLandmarks(function(prev){ return Object.assign({},prev,{[key]:{ id:t.id, icon:t.icon, label:t.label, memo:"" }}); });
    }
  }
  function BorderBtn({ lmKey }) {
    var lm = landmarks[lmKey];
    return (
      <div onClick={function(){ tapKey(lmKey); }}
        style={{ width:BS, height:BS, flexShrink:0, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center",
          border:"1px solid " + (lm?C.inkBorder:C.inkLine),
          background:lm?C.paper2:"transparent",
          fontSize:lm?14:10, borderRadius:2 }}>
        {lm ? <LandmarkImage item={lm} size={24}/> : <span style={{ fontSize:14, color:C.inkFaint }}>＋</span>}
      </div>
    );
  }
  function InnerCell({ r, c }) {
    var active = grid[r] && grid[r][c];
    var key = "inner-" + r + "-" + c;
    var lm = landmarks[key];
    return (
      <div onClick={active?null:function(){ tapKey(key); }}
        style={{ width:CS, height:CS, flexShrink:0,
          border:"1px solid " + (active?C.inkFaint:C.inkLine),
          background:active?C.inkFaint:lm?C.paper2:"transparent",
          cursor:active?"default":"pointer",
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:14, opacity:active?0.6:1, borderRadius:1 }}>
        {!active && (lm ? <LandmarkImage item={lm} size={24}/> : <span style={{ color:C.inkFaint, fontSize:14 }}>＋</span>)}
      </div>
    );
  }
  return (
    <div style={{ display:"inline-flex", flexDirection:"column", alignItems:"center", gap:GAP }}>
      <div style={{ display:"flex", gap:GAP, marginLeft:BS+GAP }}>
        {Array.from({length:cols}, function(_,c){ return <BorderBtn key={c} lmKey={"top-"+c}/>; })}
      </div>
      <div style={{ display:"flex", gap:GAP }}>
        <div style={{ display:"flex", flexDirection:"column", gap:GAP }}>
          {Array.from({length:rows}, function(_,r){ return <BorderBtn key={r} lmKey={"lft-"+r}/>; })}
        </div>
        <div style={{ border:"1.5px solid " + C.ink, display:"inline-flex", flexDirection:"column", gap:1, background:C.inkLine+"30" }}>
          {Array.from({length:rows}, function(_,r){
            return (
              <div key={r} style={{ display:"flex", gap:1 }}>
                {Array.from({length:cols}, function(_,c){ return <InnerCell key={c} r={r} c={c}/>; })}
              </div>
            );
          })}
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:GAP }}>
          {Array.from({length:rows}, function(_,r){ return <BorderBtn key={r} lmKey={"rgt-"+r}/>; })}
        </div>
      </div>
      <div style={{ display:"flex", gap:GAP, marginLeft:BS+GAP }}>
        {Array.from({length:cols}, function(_,c){ return <BorderBtn key={c} lmKey={"bot-"+c}/>; })}
      </div>
      {Object.keys(landmarks).length > 0 && (
        <div style={{ marginTop:10, width:"100%" }}>
          <div style={{ fontSize:14, color:C.inkFaint, letterSpacing:2, marginBottom:6, fontFamily:HAND }}>設置済み目印</div>
          {Object.entries(landmarks).map(function(e){
            var lm = e[1];
            return (
              <div key={e[0]} onClick={function(){ setEditLM({key:e[0], memo:lm.memo||""}); }}
                style={{ display:"flex", alignItems:"center", gap:10, padding:"5px 0", borderBottom:"1px solid " + C.inkLine, cursor:"pointer" }}>
                <LandmarkImage item={lm} size={26}/>
                <span style={{ fontSize:14, color:C.inkFaint, fontFamily:HAND }}>{lm.label}</span>
                {lm.memo && <span style={{ fontSize:14, color:C.ink }}>— {lm.memo}</span>}
                <span style={{ fontSize:14, color:C.inkFaint, marginLeft:"auto", fontFamily:HAND }}>タップで編集</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FarmSetup({ farms, onRegister, onComplete, onSkip }) {
  const [step, setStep]   = useState(0);
  const [widthM,  setWidthM]  = useState(2.0);   /* 畑の横幅(m) */
  const [heightM, setHeightM] = useState(1.5);   /* 畑の縦幅(m) */
  const cols = Math.max(2, Math.round(widthM  * 100 / CELL_CM));
  const rows = Math.max(2, Math.round(heightM * 100 / CELL_CM));
  const [grid, setGrid]   = useState(function(){ return makeGrid(Math.max(2,Math.round(150/CELL_CM)), Math.max(2,Math.round(200/CELL_CM))); });
  const [name, setName]   = useState("");
  const [landmarks, setLandmarks] = useState({});
  const [selLMType, setSelLMType] = useState("tree");
  const [editLM,    setEditLM]    = useState(null); /* { key, label } */
  const [lmMode,    setLmMode]    = useState("auto"); /* "auto"|"quick"|"detail" */
  const sn = SETUP_STEPS[step];
  // Each setup leaf starts at its heading, including after a long mobile form.
  useEffect(function(){ window.scrollTo(0,0); },[step]);
  const ac = grid.flat().filter(Boolean).length;
  const cs = Math.min(40, Math.floor(240/cols));

  function tg(r, c) {
    setGrid(function(prev){
      const n = prev.map(function(row){ return [...row]; });
      n[r][c] = !n[r][c];
      return n;
    });
  }
  function applyPreset(p) {
    var wM = p.widthM  || p.cols * CELL_CM / 100;
    var hM = p.heightM || p.rows * CELL_CM / 100;
    var c = Math.max(2, Math.round(wM * 100 / CELL_CM));
    var r = Math.max(2, Math.round(hM * 100 / CELL_CM));
    setWidthM(c*CELL_CM/100); setHeightM(r*CELL_CM/100);
    var fn = p.cells || function(){ return true; };
    setGrid(makeGrid(r, c, fn));
    setStep(2);
  }
  const pending=useRef(null),lock=useRef(false);
  const [named,mark]=useState(false),[saving,busy]=useState(false),[error,report]=useState("");
  const fallback="畑"+(farms.length+1);
  async function register(){
    if(lock.current||!ac)return;
    lock.current=true;busy(true);report("");
    const label=name.trim()||fallback;
    let id="farm_"+Date.now();
    while(farms.some(f=>f.id===id))id+="_";
    const failure=await onRegister({id,name:label,rows,cols,grid,cellCm:CELL_CM,widthM:cols*CELL_CM/100,heightM:rows*CELL_CM/100,landmarks});
    busy(false);
    if(failure){report(failure);lock.current=false;return;}
    setName(label);setStep(5);
  }



  /* 帳簿風の外枠スタイル */
  const pageStyle = {
    minHeight:"100vh",
    fontFamily:SERIF, color:C.ink,
  };

  return (
    <div className="notebook-page" style={pageStyle}>
      {/* 表紙バー */}
      <div style={{ borderBottom:"2px solid " + C.ink, background:C.paper2, padding:"0 20px", position:"sticky", top:0, zIndex:20 }}>
        <div className="setup-brand-row">
          {step > 0 && step < 5 && !saving && <button onClick={function(){ setStep(function(s){ return s-1; }); }}
            style={{ background:"none", border:"none", cursor:"pointer", fontSize:20, color:C.inkFaint, fontFamily:SERIF, padding:"0 4px" }}>‹</button>}
          {/* ロゴ */}
          <div className="setup-brand-copy">
            {onSkip ? <button className="brand-link" type="button" onClick={onSkip} aria-label="畑のようす" title="畑のようす"><BrandMark/></button> : <BrandMark/>}
          </div>
          <div style={{ flex:1 }}/>
          {step > 0 && step < SETUP_STEPS.length-1 && (
            <span style={{ fontSize:14, color:C.inkFaint, fontFamily:SANS,whiteSpace:"nowrap",flexShrink:0,fontVariantNumeric:"lining-nums tabular-nums" }}>
              {step} / {SETUP_STEPS.length-2}
            </span>
          )}
          <LanguageSwitch/>
        </div>
        {/* 進捗罫線 */}
        {step > 0 && step < SETUP_STEPS.length-1 && (
          <div style={{ height:2, background:C.inkLine, position:"relative" }}>
            <div style={{ position:"absolute", left:0, top:0, bottom:0,
              width:((step/(SETUP_STEPS.length-2))*100)+"%",
              background:C.ink, transition:"width .3s" }}/>
          </div>
        )}
      </div>

      <div className={"setup-paper"+(sn==="welcome"?" setup-cover-page":["size","shape","landmarks","name","done"].includes(sn)?" setup-entry-page":"")} data-setup-step={sn}>

        {/* ━━ 表紙 ━━ */}
        {sn === "welcome" && (
          <div className="setup-cover">
            {/* A calm welcome to the record book, not a simulated book cover. */}
            <div className="setup-cover-intro">
              <div className="setup-cover-label">
                <h1 className="setup-cover-title">ハタケボ</h1>
                <p className="setup-cover-subtitle">わたしの土地の記録帳</p>
                <div style={{marginTop:16,display:"flex",justifyContent:"center",alignItems:"flex-end",gap:12}}><img src="data:image/png;base64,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" alt="ニンジン" style={{width:32,height:"auto"}}/><img src="data:image/png;base64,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" alt="トマト" style={{width:32,height:"auto"}}/><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFoAAABkCAYAAAAG2CffAAAfT0lEQVR42u19e5xcVZXut9Y+p7r6lSdJCILgCKjNQ38B58J4x2qUiHJnmLkXqwcHFBQMwyXqXL0IGLFSYIQLgiCJCI48vAOjXTJ6UR4CMt3qdXQgCIQ0AwiJOiGkA6E7/arqOnut+WOfc+qcqupOBwImkApNd9Ld9Vhn7W9961vf3mWwczfq7e01XV1dpru7G/39/Yq9t117KxQKvDcKr/JNVQkADBusuq649PNXfbZYWF14194LMPObN5NMJiK58ltXHjzw3Prr1j2//ng2CryEJwE80oc+BiB7Qzn9bUbZuGHDhuwjGx8svRAMHr9t4qWJ8clyMGfRnM694dtFGV3QAhepKJOzx44a0/F3TYyXq2yMb4zxFs5beDgAdKMb/ejfG8lXlNEr3ffFs8cJqRIRAQJRwe82PlsGgD707Y3iKw10FMShoaG5IFcQGUpBEKClve1IAqO/2L8Xn3cVRo9PTFRVAQJgwRAVDI8NLxK1DGAvl36lge4OP++zz/wMEbmOBco2CDApkwdfdcuqxY79uWzfe3uZgR44bKECQLVcWU8CAEKsICgHatD+299vOA4Auld2m72hfAWBzoefOzrm/MGQUQUByiAQBWIxUh47XVWpH3txeofaxY46QiLSm35w3UF3//q+p0aCEZ+YVBWkKtrhtdu3Lzr08C8PXfF0HnlvEIOpgC88bKH25ktCtBfHZ4KtpKreR1f8zdohGTpCVK0qjKrYlkzWzOM5N990ya0fn3Zl5POmq6tLi8XiGzbzd9iC5wo5Q0TVT64846fjduKIcqWsDALImEplUke80Y+df/X/+mllvEIByZHPb33Ozp8/n9tbOzfNnzX/sbOOOfnBRYcfPhoFvFQq2b0Z3eTW29trenp65JI1haWPbnr0ntHJUfWIWUkhSoAqspkWEDOUBIBCiQAwfDXwKfP7jkzbDw7Z76Bbz/tE4UEoqLCyQG+07J4pLWMAcsoFJ68fxWiXVEXAxEoKUoKoCgBlsBIISoCQAmKZPOaM5yGLFuzbtvDKa7/wrf8tEBQKBX4jBXtHDQuFMqhcdM35fwWfFgVWlBgEUneVSMFMTCCjUC/6YFWPiRlWtVKpBkPlEd00sflzyy4+/e6HHnpon2KxKPnevNmb0QChAEIR8qlL/+7awfHB5UMTwwCgzExRA6PqCIUCYE3fcbqNIYhKtTXb5s+mzkcOaXnzB1asuHRrrpDz+ov9wRs2o/O9eeaLWT624rTrnht/bvlL4y9ZIlKOIuyiDIUTo8mhM6DqvtJ6RqcwxP5EuVwdlqF3rRsauG/FJZ89oL/YHxQKBe8NGeh8Pm9KPSV7ziVnfXXCG/u7sYnxKpMxBKQyWRN3QgBcDST3BTcuFgVgiPzKZGDHTOWdm+yWtVd/+6v/tVgsBsjD5HvzJmrnVZV6e3vN6xY6QgomF1593vue3vL0/WPBWJUAPwqrgwSaAnPURZN2hEoMVbXGkGmltu1vmr34zGsvvP77Vl+/zI+ahIqgijMuOvWxF6rbDlcVCyUTi3SMEB6mirMiynpRAYHg/qMYYGLYURYl8Ky2DrRo9o7FnQu+efSB7/pNPn/Glvvvv3/Wg0/+6tgXNwz9/Morrxx7XQU6aigKq1e8d90fHu8bq46p8ZhrSmgUKG34dXUEBJrotlUFIAYRQKJQMiAKV4Y6rFGFilj1MxnOUhZUpWEi2sR+Zm4nt3Uef8QJ+/f09GxXVVD0y3t6ZzjYNUgAMLhtyyliLFFA1uUwJcI5zRVzkXbFMcZwhZlgmBaGNQKxAJHj2uSynwx7ZAOxo3aCiGk2QLM7mKHQc3t6eobzvXlDRHs0rqSKYT/6RVVpbHLiyEk7CZCQqtZlcRRWitlFVBgjRIkuiwAAM+gFH976VrS81IYMZUAMKAksxP0hAVSNYWXDjA6vDfNpdumGi799XaFQ4FJPSV5P0EGu2Ks546JTnx2sDL5ZFQJlZgaItC7UChGFgkDU/K5FBeoB7X+YhbZ1s2AzCplXhS6qIpg1CesHUAaICWqhrZxBa0fHL1ole823Vt14uxW746W0J4tKVRtUQQSK5lca6pwUXRkXdKLpmEUCq5lgjIcWm4E8LwgGq/BaAlCLwnoCZYVakdZMi1m0aN6tl3/na7cfddRR/tq1a6uvax6dzWYzKgoCu2BShL8CUeuKHFwxmzbYmmhs1OGyegSffLRW2pAZbkf2xQ5kt85C20uzWTZndMvGkTWFLxT+dO3atdXXkwsq+UI00jXK5fLTxvMgUHUYLXDTFQIJJ3N1ylUddYakDKqyYx0xBSQIAcrqnoEBlInYsOqIZzY9/Pytj2x+pH1gYIBeL/PIVMb0oY+JSEWwlZmhKhqVLCWFKWfg/0cGvvoQVRd4cEjTokBqiv0RCFzxQOoG5umiEP5Rx1IAYlYEso0OXn3WNy4vlUr27KPP9l5/0NHnPu0zb964qsattJKCyMIf9ZHd0ImWrW1gZoiqK3ghXtdYdi3LSQGadDDULOs1pCsRjwHD6CQFk1vt/zwnv/y0G9beUC3k9nwtJP3qu92nDX/43b8SO4jguBnxwdsyyJY7wU9n0TLcCvLgMhsKoiaBjIYAyk2anejrcFigMaiTkhie9GRs88T155/7xSOK/cUgn9+zJdVmxYb2W7TvW1XENR0qYAYyo1mYrS1g9pAd7wQ/nkVmWxbGECAKKxZWkwHTmE0LWdQMp9TwmShBEVVBDlGUxzNtm9dtue3aa6+d31Xq0j25OKaW5MKBhUpEasUeZSUIw6Tw1IfZ5CMznnG8VwntI3Mw8YgBH+IhWFxBhSoQVRApGDUDk0IgHVVYtvA0E8JKWChdCx4WzijYFF0sI1Ysj3qH//u9z965Wq861jEcpbCB3zMzulAocFdXl95x3x1vGp3YfkxQnVRADRkPrds60LKpHR75cZAYjI7yLLQ9MQeZJzrRNtaGFjZx1xfhtIhC51tUWyuodZmJ5RPrq2lOqAoww6iVYOy5yn85+8Rzb1JVFHIrDWY+gtttbiaBz+aW4i22/aDMZcMy8p7AVifJsNdemQ3/8RZkx9tA7LA2VIwBInjigUcyoBc9mLIPJg+cAdgD4DkMQIvCYw/0kg8PJhEmSo1hXMZSmpUwMQKt+sguue8nP517+V1fuWvZUcv8tZvXyh4X6EKhwLcUb7FfWr3inA0vbvjS+GSZWltbvdZKG/hxX9uGOonYpJWOuJEBmBh+NQOzLQve2gJ+0YM3loE/7sGf8MFlHz774LIHmjBguCk5hEDRtY7lE60FXJ0CqKQmKAdBefvksV2HdA3d8qsbf3nUUcv8zXtQsCkS+i+67Asnbhrd9OOhyjA8eC9kMy3fXzi68JEXfjX6TZRZQUwzgkYlqAgCFRAFUHJNiZKC4MNoGGgNGyBQDVJY05K1ELQm2inDiGZhqm3lz972Lzd9LUwU2RO0EC6VSqKq4Fb/54e++R2Hv++I44855fC/fft3Vt16zlvnHPpz38sEoqogmamvCWQAz2P43IIMZZGRLFqkFRn1weGFcCK1gRIDzE63hgFpWCCFAISDg7D3URLWsgb+aPaqU957+ueIyaI2qd+zJizxEKA3b5Y8s2TWU3dufAYjPFdYdCqdDqgfDYQdYJSpIcfWsAt0lc6E/FrjHtHxaev4NySZ3DFmK6mSkOVWz5v3lo5br/7+FafZQNCb7zU9pZ7dVrNOZgIVCgWOBqRdPV16wQUXjFi1v2U2jqeldAynQ4tqyJ/DyXfY5YUddRjkRJEjQJ3NBswWxAIyFiDrMl3VDQRAEDIQctggACwAUZAl9YKJajC8YfTU07vPLF1zzTULeko9NpfLebsrI0mJSsViUUo9JRuNjIgo6JjTOUiElH3A/b2xz4s/a3THWsciEmRDAVWOhaoGlKXo2mpKA0fEpA15QdkGGM58+NEfPvGLFees+EB/f38AQHfHLnJqbMu576nBw+Rx+Cp1WsTRVJuCKTV7hyQh8wBDQQ6rE1kfk2kNh7sEGHKKiQeA3b97QTWwwRAd+vz6l36y7KSzL1ZVLzRS8u4U8CkDPbBwQAGgpTWz1rIFNJqMhrBBiIcB9XemNTtNw6hLo++Tw+Hoo3aZIkaChlGlwlHJJLUkggFEJoetTm6miz55/DlrP/2R804EQeoCTrtloLu6uhQA9jt4v8cDDipWha2qWgVsIsKkSBkJNKHKBVYQiCIQi8AKrAKBVVgBrDIECgvAqkJEaldOGQSGCQcPRAkaSBozkchWaRxlIZnUINjGR7742+E7P3H8OXev+uyq95OhKOCaz+eN4o+jb+/oQUl1Q8tZS694YnJrcJBAhYiZHNdKy6GJYEdTWlGNGw9H5yLOzGAmJLGfVB0cJJ6WMsKMD2VUdSohhbpiEpSkBlYiAjKGybQpMrMz95pZ+Orqf7rmgWiSnsvlvIULF+pr6dWeNtD5fN6Uvl+y5/y35f9Y3mxPDao2UCYvHl+pNuhxmqB1KilS4wIXBpqIwByqfaFMxJLUsjkWsJw92NE9YncBKRqlhbBkXc7HkisBVlTZNx5JxiLT6T9mOvSak8/tvn3p0p7hWOPJFTx0Q15tC/G0gY646Tn/Y/nfVJ6T71bHA0scihVxdjZmtIiEAaSI/caAGgXRQUJNViV1BU5jJTtCew4DKlASELHj2AmlTxWQ0CeiEb2MJzywIsoeG0IGQDbYnGnPfG/e4rk/uOKWr/xMbPwaOJ/PU29vr7waRp0ZbRa64bIb9v/FHQ/9u45SO7GGjlKC1BkdVcOyphEScpSbsbRCZJq2PRplrCLcpBtVQ3H3QxruKEiKfS7Qom7+6OwhtQ5Woym+4+VCyqpQ42d8iBeAfTw4f/+5Pzronfv/8/ILl6+PnmYul/O6u7t3aZbvsDAU4Dben/6eZfd44/4JVmwAcjq21GW0xjZeicXUOKMVIPISCl29ZKqQcAcBgcASzhGJ4iwG27CbROx0gipEHcxAtDHQCWVQQ3MggSyTMR4Z4gzB+kGFW/FA29y2m09a9sGfLl269EUAyCNvSijtEi1lhxpBX84lZFtHpsSG6vsOUJOWRDSMRLIhT9p9VcIlX1v6qgQWjqmdEkGT9y4ArAcSA1IDkuSjCljFQccUqROxGiIiJfUUQoEEMjkRBNXt0hK8iA+N/H78e7d95fZ1y//q779y2+rbDivBsZVd0XHuMNDd3a6cH3TEAXcHXB0jkNGQv1HS1xEaHCOMTBDAhJgviQ8b6hrua4R/R/y1hKwjwtuaFh6XYA2bHQA2MvWgMZvRkBBRyRAmUo8YGlhrg4nA2m26uPxccOG/3P7Lh88+8dxVF376wkW7ouOc4VUqMKgoy9537l12G32wKlUhgqHIZhC+KJvoLDQWgWqDJ03YDbQmEzV2kIqQxrGTVIlrRZMoVXrjpifSp1Sa7DZokmHMYfFsEMUUStaqepkWA2SDwdmLO9b89eUnXX7cW44rv1w4mZG8WHDwQXP3nf19znBMqpJBrg0Ewo+INURUr6mnI/0SKdHuRY5qp2MnXld8fxYCG4tbKs5JFeFx8qM+o6N6Iupaf01UZwEIpJ7vsQZVa3XELNz+u3LxtmWlhwufvvjECE52VpqdUUaHDg/t7e2dfdfVD/wWY9hHHRKneJBoKPKH+w+bsJg4i5Uolk/jCxJ5ScKnxuDQI0XghBZCiBqZ2vIRSOi9dqssWm1UT0MTtYLCdt4tFmmIihLASkqqlpg8r53RsbjtmnN7zz7/UDq0sjMbVHmGV0Pz+bzp6ekZ9jv4e+x7EE114rVlHQEruO46aqxRKEdwoGnthCM6SNHliGeKAoWoy2L3/0i7RryEahN1NA1yCrQo0r8lHeSEREnRfgUiTwCZ3G7tyMbyZy477qoHVnx2xQGlUsnOFLd3ejKx6G37frtqgkCgLBTmdUzmnLCv1Ey5owRARPqFxs1K1GGwsqN4YabFvUMkqjjQcliMGiwpXNMSi7MRZDSQdkq1RM0KZ4IfJqGOwWQmK9UgeAl/Nvjo8EOfPutzR5VKJTsTJ9VOUZaoJT+9e9m9PGyWBtYGCngcFzyCJF7C1EUp8WJD7uxEOwKrcYNARWhQR2IPTNiUhNid5BPRbJES+5WaOV11hi863iepNcyPdRnRwDB7tt1uy+6bOeGG29c8tCMY2flZmwLz95u3mjKh5SUMEDHFi15nVJCbeDxgYo06FRVN+PQafl+a3M+Une6MM6tZSxgHnMmzUEtjZp5s03svL1x+ZKlUstMVyJ0m4QUUeKWu1FOPPeNfM5NtfxqICBGM0yk1FT5bh31xP0houCBUcz+EPidFvD809pHUMraGtdF8gMOMljRkRBJreB8qUkemNaQawDQj0aarg6DWY8/QXFn/3o8dm/vx6T8e6kWvNLML7HxG58BEpPu/dfF1psWQxk5QiptBRuQcoKYD3JCsNk5UEHmxJZ3vWpOahNIZrNosa+ofVxJieUo4h0pzl3cz2KtvepTIBEEQ0Ih/2M+/9+D1JSrZnnwP75KMDoUmbNmypb3w0S+vGxucPJAdfDFHeBm+MFv39GNGQImpdsrim9RBKP17YTGkptMxirkwxTKsNEPduINNPa9Ipg2zOtJwpi6oSM9PLaqmlfzMvjj1hv/3zdua4fVOZzQRaSFXMIsWLRqds3/n/8lmPUIQyXjNK3zD84znWmkfdfMZo6Y6S0XzDCQA7JyoTYJc4xkptgFNPbbUCWUaMZzpUMWdNmCkolp50X790ksvnVsqlbRedXlZxpNif9EWUOAlH3zXjZNe9d+IDRPIqoQsggjEgAkHqk4AinSK2mwwzuwQZkykyMUQEr5IprQvr8l+33iDaHRB0tcxPhAg6l6ZGI7fULplDPuodIcbYj3VRso1IUBBRKyApbI//3e/fO5SAFIPIS/X4aMD+cOop6dncsFbFxRMh6FInky35BFnTmQsYepg1eV0/e9QgyhRt3bc9DZOP6pTkbj+mRG5kVrqkTVxoADVTYi1bs2l9pAYqVqpDAVnfrXw9bfXs5CXbaUqlXpsPp83V9z85Z8EfuVHxhgDwFIykpTEwUb9GTqVISHUoY0JdxIkXiyhYSiMBK8moXi/TDKbWQkML56yU/0VJ603ldQm+CoQW6OXtZk9QWLvILkpxQR7Gx/Z+BkA6Ovre+WBjiblRKRz3zz3Qs3YAKJQqpkKNEEzKNI3FQmrQnrmKGEaxrbg6fg4oc4yltS8E0U0sZ1XCTWxKnZbhZqJRvIBNTxu8nVgipMdQtbFGlhsHxz9i6eeeqollFcTxPVl3vr7+zWXy3nf+9FtW5a84+jZGfHfEwSBhcOslA4R8d1ogkKpSNV0ZkWCFsbePa059DR5SgW73QWEFHLGxTApUjHFBnkljRv35CYnJNgQErOLGP6Q7hCT6mWorRCpiuf5s3/1y4f61j756w35fN4MDAzoK3Zh9vX1WSh42SUfv9i22WfJudUlmVUR5hFRE/UdU+6UUGrE4nq6JglXU216o3FVo/ACaBOdOjnNj4GE3IWIzoyi1AkO2qAENtFSRKtQVOUUIsLg4CC9YuiI6F4+n6djjjlme8fizuVem8diRXaVL0iTelIdJSbUhH6NrZA1OkYhfTDReLiOGyaTIFxXqTFEPEyj6RuZdG1RFhGqjAd/JiIUwccu8aYNDAxoLpfzSnd996klXUcfhrI5QkWCMLub6gVOUkUaRppRVKKGrrLGB2hKHI9k0Bh+oxaeMOVjJf+9dv/TEWiqm9pEOUBkUW1/Yv26Gx/41QOjhUKBd5mBu7u/W0SEj/3QUefatuA5VTKizk5OUyz/SHivjR01zl5Wx8E1lVJp/Voo0RbExDbEdE0Ogm3d9LIeorQBvnSKWswEcD3liQt7qJio2ixn2ypleyQAHDZwGO2yQBdRlHw+T2d+5sytbQv9U712IqiKQNWNmbRhvFRvX6d0pxy7nqZerhxa0+pZCjXRwjVhy0ng/zReGQ0Hyo2aYWJvJCdWarjPXQGFVTz95DOzAWDN4BrapVsSIhH8+n9e09cy31zmZdiDqk2ZlJq0Sw3NQcz3ajPH5La4mRdMNBe16lrwaTXpBBWMV0ry/hKWNkrvosRbDjzwSAB42+jbaJfv/Sj2F21Oc94371i9gmfTWkPGg8ISGg0t0KlUMdQ4nDuvuolu0lyLrrdwa2riPvMCXIMUhPSS6iYv1KAG1m8DyWZa9tklDctUz7Mb3UJEuvjt8/LokEGA2IpKs2LYqA4mn7TW4Uh9H5OGi2QwUh4eajYw0CkyPe3NpuTEPjmTlHRkJZaIFdHEKVAdejUDHeE1r1q9akPH/h2nISuW3YGaqtpoU6gxo1Q9a64JE5popYkiOSUP0RkMTh1YMNWPlevZDDXXm5OCHSk2PrvxNwDwZMeT+qptG4vwes13r7pv7ptnfZ6zbNQimDLQ9bip2tgMpDJ9CiCgpjI+mnrFtFE4nYlorw1JoKk1paqkrPiTgw8cAdybAr2q+/OK/cVg2bJl/tdLV36NZ+HLbR2tvgqq9UWtYUtR6L1r4Li0M/OKJERQTL9SMgpFXqia0ETJVh7UfFWQNuXTQgQLVSY2FZmsIGMfc9wX8lpsM6BcrmD6+lbasz/4qdsqg8EpQWADsNspnhqcRjpClICxVqFNN+a/4pYz4vIN+q0mfyBxhl+z9UfuGNbIiykqhjymTjx588++0UWh8PJa7DjV/v6iJSK64d7VH5HO4IcZ3/cgVG2mOzSFQKJpJnc7kdxNB4Bp7x+RpoR/rvXzafusOxEX8fgudMYSkRhmzXZk/42ZJTLYvFZbe7VQKEBV6do7LvpE5/5t6wyzr6JBU8ExVNSaj4+m94pM+S2qL4BJ5S8xfKC6fTTJzjE+ZMBNjzhS9eILQ4CAKMPUNqflu6qKwcEuAl7jLWHRcfMP/+zhBTdd8Y/3jPzHxBIb2EB5qjd1SM/5Iv8/7ajFaDg7RVPQQJpWEhuwmKI+VRIAQbGZhpNlO6GBq6owmPx53qZ/+Om1byOiiegJvKab1YvFohQKBV7y3iVblxa6/7zaOvF/jW88taiCplH3ayrClMBRO20s/Bml2gdqOFwf/+ZBViQtNBQOLhiEWGjXdLEMaamYDFN2duZyIhrP5QqmiV712mc2CFj2weU3B9twenmsEpABE9LdapTRXN+1JdqUeHud1unMiW40dpGGhZWThbiZV1DT9YN1Gr3coYpAQGYeP/ffr/jQoScdvbYMFOPq8Ec5fiHK7IIW+Mb7rzuD5+oFmQ7PY2c3svULnqPpdkJWrdnUa5heH+RYtK6XPzVR3wh1Pu301aTGgVmoDGgcZAAQC+u3Z+iAd+x33klHnzSezw9QE3X3j3aLwiDnffyCj2xe/8LXeNJfJJKgf9NQq/SJCUmY1jpI0LTxURv1b50imyNBjDWhAsbvSRVvQKr6vu97C/Rb/3DPN5Z9+OQPNxhododN6ZrL5bzbfnjrY8e+/93/pJaPpSofKNVAmElrogjtmGUQGsZP0c8xUfxR3yQ261LrT9BP7P+vzSdJQaqB7/m+dMrPP/qF/N+O3TympYHGY5h3i5Nb+vv7g0Ku4F3/nes33Xjfmj/n+bbod3hMygylAMTphjfhxaudfFDz+1EYUPc5DHJCq6UppVJNibZpsd/51UVrhypCELCSZ2bTxvedcsxpxx13XLmr0NVUbtltjsgp9heDAtxbY9/0k+tXLu5a8IGW+WZ9xjMeOfOEbZQ1ak1Ow8ADCSdRIts1OYlJYkP8NdcE/ZDMR2J//EYcpCDRqmeM17Ios+FN757//tPPPv33071b0u54WgvlkDP96A82b36k/eJPfvvvR1+Y+LxO0CyxCmYKlGCImOLRFyeOnwjTiZsJ+JExJ5Q5tW4WE+8yQM13kphBRO9hIBDSlqxvpD24u/svj/3kGZ87Y9OOjOi77UF9ySd+8XkXHzL41NCqoS2jH6YKk1gBSAMiJ//G3hGl2D9Sj7U1i0fzSU3T3QFUYygqIioQZuNxlmHm0hXn3P3xFUfT0dWZbBrarU9EVCj15Hu4VCpZEHD1F9e8++l1zy4f3jLylxnJzg0qVYgEAiIJtwvUsCTyPzfo/tOc5k6JnY/xafDhwXvMxmQY2mLXLvqTfb542S2r7oE7h2pG72S3Rxw9GWIfonbtq5esOWDDb549beSFsdO4Ql2oAkHVuhPEQNY1gO6I3+Y0j+q+DtVDd4aIQllURFXVGGOIPUbVm3y2c0H7tSddecJ1Jx56YmVnN3buUWd8FgoFHigOULipEqrqrTjzSydse377yeXRyRNsGftRQG6Xc7g9zrGWeHaNyK4WZSypO2Q/xHsmImY2YMNQX2Fa+NftC9pv3f/d824+//zzR+phbWcahj3upqrU3b3S9PcXY/XvmWeemX1D8cZ3jg5Pfqg6Mfme8ujkwdbKYl99qBUwjDt+KAgS3lSF73kutw1AHhAgGPJaeN2sBbP+/z4HLLizuPqCXwST7mFyuZzX399vX44gvqefn0/5fJ5RAqIsBwD2CD++485ZD9316FsGN2/ram3xjxwZmpgzvG17Zv6C+UsqE2VSVWRbs7J9aOjhffbbpxpMBo/ue8CCjbMOaHvkUxcufz5JJqNjRbH3zeZdlufzebOjIx+Mb8AegQ3B+GaaqVDO25XHudHrOfArV64k9IH74E7V70MfwqUf33K5nOkOz9w/bOFhmu/NvypH/fwnsNEA5eqbYQQAAAAASUVORK5CYII=" alt="ナス" style={{width:32,height:"auto"}}/></div>
              </div>
              <p className="setup-cover-description">
                <span>畑のレイアウトを年ごとに記録し</span>
                <span>{"畑で育てたもの、土に入れたものを残す帳簿です".split("、").map((phrase,i,phrases)=><span className="setup-cover-phrase" key={i}>{phrase}{i<phrases.length-1?"、":""}</span>)}</span>
              </p>
            </div>
            <ul className="setup-cover-contents">
            {["無料","会員登録不要","インストール不要"].map(function(item){
              return (
                <li key={item} className="setup-cover-feature">{document.documentElement.lang==="ja"&&item.length>2?<><span className="setup-cover-feature-part">{item.slice(0,-2)}</span><span className="setup-cover-feature-part">{item.slice(-2)}</span></>:item}</li>
              );
            })}
            </ul>
            <div className="setup-cover-action">
              <p className="setup-cover-guidance">まずは、畑の大きさと形を決めましょう。</p>
              <InkBtn onClick={function(){ setStep(1); }} primary={true}><span>新しい畑を登録する</span><span aria-hidden="true">→</span></InkBtn>
            </div>
          </div>
        )}

        {/* ━━ おおきさ ━━ */}
        {sn === "size" && (
          <div>
            <div className="setup-step-heading">
              <div className="setup-step-index">第一記 —</div>
              <h2>畑の大きさ</h2>
              <p>実際の広さをメートルで入力してください</p>
            </div>

            <SectionTitle>よく使われるサイズ</SectionTitle>
            <div className="setup-size-presets" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:24 }}>
              {PRESETS.map(function(p){
                return (
                  <button key={p.label} onClick={function(){ applyPreset(p); }}
                    style={{ padding:"14px 10px", border:"1px solid " + C.inkBorder, borderRadius:2,
                      background:C.paper, cursor:"pointer", fontFamily:SERIF, textAlign:"left",
                      boxShadow:"2px 2px 0 " + C.inkLine }}>
                    <div style={{ fontSize:14, letterSpacing:1, marginBottom:3 }}>{p.label}</div>
                    <div style={{ fontSize:14, color:C.inkFaint }}>{p.widthM}m × {p.heightM}m</div>
                  </button>
                );
              })}
            </div>

            <SectionTitle>サイズを入力</SectionTitle>
            {(function(){
              function MStep({ label, value, onChange }) {
                var steps = [];
                for (var v = 0.5; v <= 15.0; v = Math.round((v+0.25)*100)/100) steps.push(v);
                var idx = steps.findIndex(function(s){ return Math.abs(s-value)<0.01; });
                if (idx < 0) idx = 0;
                return (
                  <div className="setup-measure" style={{ marginBottom:18 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                      <span style={{ fontSize:14, color:C.inkFaint, letterSpacing:2, fontFamily:HAND }}>{label}</span>
                      <span style={{ fontSize:16, color:C.ink, fontFamily:SERIF, fontWeight:"bold" }}>{value.toFixed(2)} m</span>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <button onClick={function(){ if(idx>0) onChange(steps[idx-1]); }}
                        style={{ width:40, height:40, border:"1px solid "+C.inkBorder, background:C.paper2, fontSize:20,
                          color:idx>0?C.ink:C.inkLine, cursor:idx>0?"pointer":"default",
                          display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>－</button>
                      <select aria-label={label} value={value} onChange={e=>onChange(Number(e.target.value))} style={{flex:1,minHeight:48,fontSize:18}}>{steps.map(n=><option key={n} value={n}>{n} m</option>)}</select>
                      <button onClick={function(){ if(idx<steps.length-1) onChange(steps[idx+1]); }}
                        style={{ width:40, height:40, border:"1px solid "+C.inkBorder, background:C.paper2, fontSize:20,
                          color:idx<steps.length-1?C.ink:C.inkLine, cursor:idx<steps.length-1?"pointer":"default",
                          display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>＋</button>
                    </div>
                  </div>
                );
              }
              return (
                <div>
                  <MStep label="よこ幅" value={widthM} onChange={function(v){ setWidthM(v); setGrid(makeGrid(Math.max(2,Math.round(heightM*100/CELL_CM)), Math.max(2,Math.round(v*100/CELL_CM)),(r,c)=>grid[r]?.[c]??true)); }}/>
                  <MStep label="たて幅" value={heightM} onChange={function(v){ setHeightM(v); setGrid(makeGrid(Math.max(2,Math.round(v*100/CELL_CM)), Math.max(2,Math.round(widthM*100/CELL_CM)),(r,c)=>grid[r]?.[c]??true)); }}/>
                </div>
              );
            })()}

            <div className="setup-measure-summary" style={{ padding:"14px 16px", background:C.indigoPale, border:"1px solid "+C.indigo, marginBottom:20, fontSize:14, color:C.indigo, fontFamily:HAND, lineHeight:2, letterSpacing:1 }}>
              {widthM.toFixed(2)}m × {heightM.toFixed(2)}m　＝　{(widthM*heightM).toFixed(1)} ㎡<br/>
              <span style={{ fontSize:14, color:C.inkFaint }}>グリッド: {cols}列 × {rows}行（1マス = {CELL_CM}cm）</span>
            </div>

            <InkBtn onClick={function(){ setStep(2); }} primary={true}>次へ</InkBtn>
          </div>
        )}

        {/* ━━ かたち ━━ */}
        {sn === "shape" && (
          <div>
            <div className="setup-step-heading">
              <div className="setup-step-index">第二記 —</div>
              <h2>区画の形</h2>
              <p>使わない区画をタップして除外できます</p>
            </div>
            <FieldCells grid={grid} change={setGrid}/>
            <p aria-live="polite" style={{textAlign:"center",marginBottom:12}}>{UX.cells} {ac}　·　{areaText(grid,CELL_CM)}</p>
            <OutlineBtn onClick={()=>setGrid(makeGrid(rows,cols))}>すべて有効に戻す</OutlineBtn>
            {!ac&&<p role="alert">畑として使う場所を1つ以上残してください</p>}
            <div style={{marginTop:10}}><InkBtn disabled={!ac} onClick={()=>setStep(3)} primary={!!ac}>次へ</InkBtn></div>




































          </div>
        )}

        {/* ━━ 名前 ━━ */}
        {/* ━━ 目印 ━━ */}
        {sn === "landmarks" && (
          <div>
            <div className="setup-step-heading">
              <div className="setup-step-index">第二記（補） —</div>
              <h2>周囲の目印</h2>
              <p>方角と周りの目印を記録します（省略可）</p>
            </div>

            <SimpleLandmarks pending={pending} notify={mark} rows={rows} cols={cols} landmarks={landmarks} onChange={setLandmarks}/>

            {/* 目印ラベル編集モーダル */}
            {editLM && (function(){
              const lm = landmarks[editLM.key];
              if (!lm) return null;
              return (
                <div style={{ position:"fixed", inset:0, zIndex:200, background:"rgba(28,20,8,0.5)", display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}
                  onClick={function(){ setEditLM(null); }}>
                  <div onClick={function(e){ e.stopPropagation(); }}
                    style={{ background:C.paper, border:"2px solid " + C.ink, padding:"28px 24px", width:"100%", maxWidth:340, boxShadow:"4px 4px 0 " + C.inkFaint }}>
                    <div style={{ textAlign:"center", marginBottom:20 }}>
                      <div style={{marginBottom:6}}><LandmarkImage item={lm} size={44}/></div>
                      <div style={{ fontSize:14, color:C.inkFaint, fontFamily:HAND }}>{lm.label}</div>
                    </div>
                    <div style={{ fontSize:14, color:C.inkFaint, letterSpacing:2, marginBottom:6, fontFamily:HAND }}>メモ（任意）</div>
                    <input autoFocus value={editLM.memo||""} onChange={function(e){ setEditLM(function(p){ return Object.assign({},p,{memo:e.target.value.slice(0,20)}); }); }}
                      placeholder="例：大きなケヤキ"
                      style={{ width:"100%", padding:"10px 0 8px", fontSize:15, border:"none", borderBottom:"1.5px solid " + C.ink,
                        outline:"none", fontFamily:SERIF, background:"transparent", color:C.ink, boxSizing:"border-box", marginBottom:20 }}/>
                    <div style={{ display:"flex", gap:8 }}>
                      <button onClick={function(){ setLandmarks(function(p){ const n=Object.assign({},p); delete n[editLM.key]; return n; }); setEditLM(null); }}
                        style={{ flex:1, padding:"10px", border:"1px solid " + C.inkBorder, background:"transparent", color:C.red, fontSize:14, cursor:"pointer", fontFamily:SERIF }}>削除</button>
                      <button onClick={function(){
                        setLandmarks(function(p){ return Object.assign({},p,{[editLM.key]:Object.assign({},p[editLM.key],{memo:editLM.memo||""})}); });
                        setEditLM(null);
                      }} style={{ flex:2, padding:"10px", border:"2px solid " + C.ink, background:C.ink, color:C.paper, fontSize:14, cursor:"pointer", fontFamily:SERIF }}>保存</button>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div style={{marginTop:16}}><InkBtn onClick={()=>{if(pending.current?.()){mark(false);setStep(4);}}} primary={true}>{named?UX.addNext:"次へ"}</InkBtn></div>
          </div>
        )}

        {sn === "name" && (
          <div>
            <div className="setup-step-heading">
              <div className="setup-step-index">第三記 —</div>
              <h2>畑の名称</h2>
            </div>

            {/* 畑の名称 */}
            <div className="setup-name-field" style={{ marginBottom:24 }}>
              <label htmlFor="setup-farm-name">畑の名称</label>
              <input id="setup-farm-name" value={name} onChange={function(e){ setName(e.target.value.slice(0,15)); }} placeholder="例：南の畑"
                style={{ width:"100%", padding:"14px 0 10px", fontSize:18, borderRadius:0, outline:"none",
                  fontFamily:SERIF, boxSizing:"border-box", letterSpacing:2, color:C.ink,
                  background:"transparent", border:"none", borderBottom:"2px solid " + C.ink }}/>
              <p style={{fontSize:14,color:C.inkFaint,marginTop:8}}>名前はあとから変更できます。空欄のままでも始められます。</p>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:10 }}>
                {["南の畑","北の畑","家の裏","第一圃場","ばあちゃんの畑"].map(function(n){
                  return (
                    <button key={n} onClick={function(){ setName(n); }}
                      style={{ padding:"5px 12px", border:"1px solid " + (name===n?C.ink:C.inkLine),
                        background:name===n?C.ink:"transparent", color:name===n?C.paper:C.inkFaint,
                        fontSize:14, cursor:"pointer", fontFamily:SERIF, letterSpacing:1 }}>{n}</button>
                  );
                })}
              </div>
            </div>

            <RuledLine mb={16}/>
            <LedgerRow label="名称" value={name.trim()||fallback}/>
            <LedgerRow label="大きさ" value={widthM.toFixed(2)+"m × "+heightM.toFixed(2)+"m（"+cols+"列×"+rows+"行、1マス"+CELL_CM+"cm）"}/>
            {Object.keys(landmarks).length > 0 && <LedgerRow label="目印" value={Object.keys(landmarks).length+"件"}/>}
            {error&&<p role="alert">{error}</p>}<div style={{marginTop:24}}><InkBtn disabled={saving} onClick={register} primary={true}>帳簿に登録する</InkBtn></div>
          </div>
        )}

        {/* ━━ 完了 ━━ */}
        {sn === "done" && (
          <div style={{ textAlign:"center" }}>
            <div className="setup-step-heading setup-complete-heading">
              <div style={{ display:"inline-block", marginBottom:24 }}>
                <Hanko text="登録" sub="済" color={C.indigo}/>
              </div>
              <h2>
                {name||"畑"} を登録しました
              </h2>
              <p>{widthM} m × {heightM} m　·　{areaText(grid,CELL_CM)}</p>
              {Object.keys(landmarks).length > 0 && <p>目印 {Object.keys(landmarks).length}件</p>}
            </div>
            <OutlineBtn onClick={function(){ lock.current=false; setStep(1); setWidthM(2); setHeightM(1.5); setGrid(makeGrid(6,8)); setName(""); setLandmarks({}); }}>
              ＋ もう一つ登録する
            </OutlineBtn>
            <div style={{ marginTop:10 }}><InkBtn onClick={onComplete} primary={true}>ハタケボをひらく</InkBtn></div>
          </div>
        )}
      </div>
      <div className="setup-offline"><OfflineNotice/></div>
    </div>
  );
}

/* ══════════════════════════════════════
   SVGフィールド（グリッドなし）
══════════════════════════════════════ */
var RWIDTH = 0.46; /* 畝の幅デフォルト（グリッド単位） */

function getRect(ridge, CS) {
  var cs = CS || 72;
  var rw = ridge.ridgeW || RWIDTH;
  if (ridge.orientation === "H") {
    return { x:(ridge.gx-ridge.gl/2)*cs, y:(ridge.gy-rw/2)*cs, w:ridge.gl*cs, h:rw*cs };
  }
  return { x:(ridge.gx-rw/2)*cs, y:(ridge.gy-ridge.gl/2)*cs, w:rw*cs, h:ridge.gl*cs };
}

function farmCS(farm, mapZoom) {
  if (typeof window === "undefined") return 14;
  var maxW = Math.min(window.innerWidth * 0.92, 520);
  var maxH = Math.min(window.innerHeight * 0.52, 380);
  var csW = Math.floor(maxW / (farm.cols || 5));
  var csH = Math.floor(maxH / (farm.rows || 4));
  var lm=farm.landmarks||{},keys=Object.keys(lm);
  maxW=Math.max(80,maxW-keys.some(k=>k.startsWith("lft-"))*52-keys.some(k=>k.startsWith("rgt-"))*52);
  maxH=Math.max(80,maxH-keys.some(k=>k.startsWith("top-"))*52-keys.some(k=>k.startsWith("bot-"))*52);
  var base = Math.min(72,maxW/farm.cols,maxH/farm.rows);
  return base * (mapZoom || 1);
}
// Center each edge's landmarks as a group, without changing stored positions.
function centeredLandmarkEdges(farm,width,height,hGap,vGap) {
  var offsets={},lm=farm.landmarks||{};
  ["top","bot","lft","rgt"].forEach(function(side){
    var horizontal=side==="top"||side==="bot",count=horizontal?farm.cols:farm.rows,length=horizontal?width:height;
    var keys=Array.from({length:count},(_,i)=>side+"-"+i).filter(k=>lm[k]);
    var step=Math.min(horizontal?hGap:vGap,length/(keys.length+1));
    keys.forEach(function(key,i){offsets[key]=length/2+(i-(keys.length-1)/2)*step;});
  });
  return offsets;
}
function FarmField({ editable, farm, farmRidges, farmPlant, s1, hov, onLongPressStart, onTap, onMove, onRidgeTap, selRid, onZoomChange, zoom, soil, fid, year, onPressChange, mapZoom }) {
  var wrapRef=useRef(null);
  var [availableWidth,setAvailableWidth]=useState(null);
  useEffect(function(){var el=wrapRef.current&&wrapRef.current.parentElement;if(!el)return;var ro=new ResizeObserver(function(items){setAvailableWidth(items[0].contentRect.width);});ro.observe(el);return ()=>ro.disconnect();},[]);
  var CS = farmCS(farm, mapZoom);
  var W = farm.cols * CS;
  var H = farm.rows * CS;
  var svgRef = useRef(null);
  var lpTimer = useRef(null);
  var lpActive = useRef(false);
  var lpStart = useRef(null);
  var [isPressing, setIsPressing] = useState(false);
  function setPress(v){ setIsPressing(v); if(onPressChange) onPressChange(v); }
  var lm = farm.landmarks || {};
  var hasLm = Object.keys(lm).length > 0;

  /* 目印マージン（目印がある辺だけ余白） */
  var PAD = 52;
  var padT = 0, padB = 0, padL = 0, padR = 0;
  if (hasLm) {
    for (var c2=0; c2<farm.cols; c2++) { if(lm["top-"+c2]){padT=PAD;break;} }
    for (var c2=0; c2<farm.cols; c2++) { if(lm["bot-"+c2]){padB=PAD;break;} }
    for (var r2=0; r2<farm.rows; r2++) { if(lm["lft-"+r2]){padL=PAD;break;} }
    for (var r2=0; r2<farm.rows; r2++) { if(lm["rgt-"+r2]){padR=PAD;break;} }
  }
  if(availableWidth){CS=Math.min(CS,Math.max(20,availableWidth-padL-padR-2)/farm.cols*(mapZoom||1));W=farm.cols*CS;H=farm.rows*CS;}
  var SVG_W = padL + W + padR;
  var SVG_H = padT + H + padB;

  var edgeOffsets=centeredLandmarkEdges(farm,W,H,60,40);

  function getSvgPt(cx, cy) {
    var el = svgRef.current; if (!el) return null;
    var rect = el.getBoundingClientRect();
    var scaleX = SVG_W / rect.width, scaleY = SVG_H / rect.height;
    return { x:((cx-rect.left)*scaleX-padL)/CS, y:((cy-rect.top)*scaleY-padT)/CS };
  }
  function cancelLP() { clearTimeout(lpTimer.current); lpActive.current=false; lpStart.current=null; }
  function calcZoom(cx, cy) {
    var vw=window.innerWidth, vh=window.innerHeight;
    var ex=Math.min(cx, vw-cx)/(vw*0.25);
    var ey=Math.min(cy, vh-cy)/(vh*0.25);
    return Math.max(0.52, 1-Math.max(0, 1-Math.min(ex,ey))*0.44);
  }
  function onPD(e) {
    if(!editable)return;
    setPress(true);
    lpStart.current={x:e.clientX, y:e.clientY};
    lpActive.current=false;
    clearTimeout(lpTimer.current);
    /* マウス操作はクリックで即始点 */
    if(e.pointerType==="mouse"){
      lpActive.current=true;
      var pt=getSvgPt(lpStart.current.x, lpStart.current.y);
      if(pt) onLongPressStart(pt);
    } else {
      lpTimer.current=setTimeout(function(){
        lpActive.current=true;
        var pt=getSvgPt(lpStart.current.x, lpStart.current.y);
        if (pt) { onLongPressStart(pt); if(navigator.vibrate) navigator.vibrate(25); }
      }, 450);
    }
  }
  function onPM(e) {
    if (!lpStart.current) return;
    var dx=e.clientX-lpStart.current.x, dy=e.clientY-lpStart.current.y;
    if (!lpActive.current) { if(Math.sqrt(dx*dx+dy*dy)>15) cancelLP(); return; }
    var pt=getSvgPt(e.clientX, e.clientY);
    if (pt) onMove(pt);
    if(e.pointerType!=="mouse") onZoomChange(calcZoom(e.clientX, e.clientY));
  }
  function onPU(e) {
    clearTimeout(lpTimer.current);
    if (lpActive.current && s1) { var pt=getSvgPt(e.clientX,e.clientY); if(pt) onTap(pt); }
    lpActive.current=false; lpStart.current=null;
    setPress(false);
    onZoomChange(1);
  }

  var draftRect = null;
  if (s1 && hov) {
    var ddx = Math.abs(hov.x-s1.x), ddy = Math.abs(hov.y-s1.y);
    var dori = ddx >= ddy ? "H" : "V";
    var dgx = (s1.x+hov.x)/2, dgy = (s1.y+hov.y)/2;
    var dgl = Math.max(dori==="H"?ddx:ddy, 0.5);
    var drw = 60/(farm.cellCm||100);
    draftRect = dori==="H"
      ? {x:padL+(dgx-dgl/2)*CS, y:padT+(dgy-drw/2)*CS, w:dgl*CS, h:drw*CS}
      : {x:padL+(dgx-drw/2)*CS, y:padT+(dgy-dgl/2)*CS, w:drw*CS, h:dgl*CS};
  }

  var LM_FS = Math.min(PAD * 0.45, 22);
  var LM_LABEL_FS = Math.min(PAD * 0.16, 9);

  return (
    <div ref={wrapRef} style={{transition:"transform 0.12s ease-out", transform:"scale("+zoom+")", transformOrigin:"50% 30%", display:"inline-block"}}>
      <svg ref={svgRef}
        viewBox={"0 0 "+SVG_W+" "+SVG_H} width={SVG_W} height={SVG_H}
        onPointerDown={onPD}
        onPointerMove={onPM}
        onPointerUp={onPU}
        onPointerCancel={function(){cancelLP();setPress(false);onZoomChange(1);}}
        onContextMenu={function(e){e.preventDefault();}}
        style={{display:"block",cursor:s1?"crosshair":"default",touchAction:editable?"none":"pan-x pan-y",userSelect:"none"}}>

      {/* 背景（目印エリア含む） */}
      <rect width={SVG_W} height={SVG_H} fill={C.paper2}/>

      {/* 土壌ハッチパターン定義 */}
      <defs>
        <pattern id="soilHatch" patternUnits="userSpaceOnUse" width={8} height={8} patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={8} stroke={C.orange} strokeWidth={2.5} opacity={0.55}/>
        </pattern>
      </defs>

      {/* 畑フィールドの土 */}
      <rect x={padL} y={padT} width={W} height={H} fill="#e9dcc7"/>

      {/* ポインターイベント受け取り用の透明rect */}
      <rect x={padL} y={padT} width={W} height={H} fill="transparent"
        style={{cursor:s1?"crosshair":"default"}}/>

      {/* 非活性区画のマスク */}
      {farm.grid.flatMap(function(row,r){
        return row.map(function(active,c){
          if (active) return null;
          return <rect key={"m"+r+"-"+c} x={padL+c*CS} y={padT+r*CS} width={CS} height={CS} fill={C.paper} opacity={0.88}/>;
        });
      }).filter(Boolean)}

      {/* 非活性区画の目印（inner-r-c） */}
      {farm.grid.flatMap(function(row,r){
        return row.map(function(active,c){
          if (active) return null;
          var item = lm["inner-"+r+"-"+c];
          if (!item) return null;
          var cx2 = padL+c*CS+CS/2, cy2 = padT+r*CS+CS/2;
          var fs = Math.min(CS*0.52, 24);
          return (
            <g key={"lmI"+r+"-"+c} style={{pointerEvents:"none"}}>
              <LandmarkImage item={item} x={cx2} y={cy2-1} size={fs}/>
              <text x={cx2} y={cy2+fs*0.62} textAnchor="middle" fontSize={Math.min(CS*0.18,9)} fill={C.inkFaint} fontFamily={SERIF}>{item.memo||item.label}</text>
            </g>
          );
        });
      }).filter(Boolean)}

      {/* 外周境界線 */}
      {farm.grid.flatMap(function(row,r){
        var lines = [];
        row.forEach(function(active,c){
          if (!active) return;
          var x1=padL+c*CS, y1=padT+r*CS, x2=padL+(c+1)*CS, y2=padT+(r+1)*CS;
          if (r===0||!farm.grid[r-1][c])           lines.push(<line key={"t"+r+"-"+c} x1={x1} y1={y1} x2={x2} y2={y1} stroke={C.inkBorder} strokeWidth={2}/>);
          if (r===farm.rows-1||!farm.grid[r+1]||!farm.grid[r+1][c]) lines.push(<line key={"b"+r+"-"+c} x1={x1} y1={y2} x2={x2} y2={y2} stroke={C.inkBorder} strokeWidth={2}/>);
          if (c===0||!farm.grid[r][c-1])            lines.push(<line key={"l"+r+"-"+c} x1={x1} y1={y1} x2={x1} y2={y2} stroke={C.inkBorder} strokeWidth={2}/>);
          if (c===farm.cols-1||!farm.grid[r][c+1])  lines.push(<line key={"r"+r+"-"+c} x1={x2} y1={y1} x2={x2} y2={y2} stroke={C.inkBorder} strokeWidth={2}/>);
        });
        return lines;
      }).flat().filter(Boolean)}

      {/* 畝 */}
      {Object.values(farmRidges).map(function(ridge){
        var rr = getRect(ridge, CS);
        var rx = rr.x+padL, ry = rr.y+padT;
        var pl = farmPlant[ridge.id];
        var vid = extractVid(pl);
        var vg = vid ? VM[vid] : null;
        var isSel = selRid === ridge.id;
        var cx = rx+rr.w/2, cy = ry+rr.h/2;
        var sz = Math.min(rr.w, rr.h);
        return (
          <g key={ridge.id}
            style={{cursor:s1?"crosshair":"pointer"}}
            onPointerDown={function(e){ if(!s1 && e.pointerType==="mouse") e.stopPropagation(); }}
            onClick={function(e){ if(!s1){e.stopPropagation();onRidgeTap(ridge.id);} }}>
            {/* タップ領域拡張用の不可視rect */}
            <rect x={rx-10} y={ry-10} width={rr.w+20} height={rr.h+20} fill="transparent" stroke="none"/>
            <rect x={rx} y={ry} width={rr.w} height={rr.h}
              fill={isSel?"#bc9066":"#cda77d"} stroke={isSel?C.indigo:"#806047"}
              strokeWidth={isSel?2.5:1.5} rx={3}/>
            {/* 土壌重なり（連作由来）ハッチ表示 */}
            {(soil&&soil[fid]||[]).filter(function(s){return s.year<year&&ridgesOverlap(ridge,s);}).map(function(s,i){
              var ix=ridgeIntersect(ridge,s); if(!ix) return null;
              return <rect key={"soil"+i} x={padL+ix.xa*CS} y={padT+ix.ya*CS} width={(ix.xb-ix.xa)*CS} height={(ix.yb-ix.ya)*CS} fill="url(#soilHatch)" rx={2} style={{pointerEvents:"none"}}/>;
            })}
            {vg && sz > 20 && (
              <VegetableImage id={vg.id} size={Math.min(sz-4,28)} x={ridge.orientation==="H"&&rr.w>120?cx-62:cx-Math.min(sz-4,28)/2} y={ridge.orientation==="H"&&rr.w>120?cy-Math.min(sz-4,28)/2:cy-Math.min(sz-4,28)/2-10}/>
            )}
            <text x={vg&&!vg.custom&&ridge.orientation==="H"&&rr.w>120?cx+10:cx} y={cy+(vg&&!vg.custom&&sz>20&&!(ridge.orientation==="H"&&rr.w>120)?20:5)} textAnchor="middle"
              fontSize={Math.min(sz*0.5,14,Math.max(8,(rr.w-8)/((vg?vg.name:ridge.name)||"").length))} fill={isSel?C.indigo:C.ink}
              fontFamily={SERIF} style={{pointerEvents:"none"}}>
              {vg&&vg.custom ? mapCropName(vg.name,rr.w-8,8) : vg ? vg.name : ridge.name}
            </text>
          </g>
        );
      })}

      {/* ドラフトプレビュー */}
      {draftRect && (
        <rect x={draftRect.x} y={draftRect.y} width={draftRect.w} height={draftRect.h}
          fill={C.indigoPale} stroke={C.indigo} strokeWidth={1.5}
          strokeDasharray="5 3" opacity={0.85} rx={3}/>
      )}

      {/* 始点マーカー */}
      {s1 && (
        <circle cx={padL+s1.x*CS} cy={padT+s1.y*CS} r={9}
          fill={C.indigo} opacity={0.85} stroke={C.paper} strokeWidth={2.5}/>
      )}

      {/* ══ 目印：上 ══ */}
      {padT > 0 && Array.from({length:farm.cols}, function(_,c){
        var item = lm["top-"+c];
        if (!item) return null;
        var cx2 = padL + edgeOffsets["top-"+c];
        var cy2 = padT/2;
        return (
          <g key={"lmT"+c} data-landmark-edge="top" data-edge-center={cx2}>
            <LandmarkImage item={item} x={cx2} y={cy2-2} size={LM_FS}/>
            <text x={cx2} y={cy2+LM_FS*0.6} textAnchor="middle" fontSize={LM_LABEL_FS} fill={C.inkFaint} fontFamily={SERIF} style={{pointerEvents:"none"}}>{item.memo||item.label}</text>
          </g>
        );
      }).filter(Boolean)}

      {/* ══ 目印：下 ══ */}
      {padB > 0 && Array.from({length:farm.cols}, function(_,c){
        var item = lm["bot-"+c];
        if (!item) return null;
        var cx2 = padL + edgeOffsets["bot-"+c];
        var cy2 = padT + H + padB/2;
        return (
          <g key={"lmB"+c} data-landmark-edge="bot" data-edge-center={cx2}>
            <LandmarkImage item={item} x={cx2} y={cy2-2} size={LM_FS}/>
            <text x={cx2} y={cy2+LM_FS*0.6} textAnchor="middle" fontSize={LM_LABEL_FS} fill={C.inkFaint} fontFamily={SERIF} style={{pointerEvents:"none"}}>{item.memo||item.label}</text>
          </g>
        );
      }).filter(Boolean)}

      {/* ══ 目印：左 ══ */}
      {padL > 0 && Array.from({length:farm.rows}, function(_,r){
        var item = lm["lft-"+r];
        if (!item) return null;
        var cx2 = padL/2;
        var cy2 = padT + edgeOffsets["lft-"+r];
        return (
          <g key={"lmL"+r} data-landmark-edge="lft" data-edge-center={cy2}>
            <LandmarkImage item={item} x={cx2} y={cy2-2} size={LM_FS}/>
            <text x={cx2} y={cy2+LM_FS*0.6} textAnchor="middle" fontSize={LM_LABEL_FS} fill={C.inkFaint} fontFamily={SERIF} style={{pointerEvents:"none"}}>{item.memo||item.label}</text>
          </g>
        );
      }).filter(Boolean)}

      {/* ══ 目印：右 ══ */}
      {padR > 0 && Array.from({length:farm.rows}, function(_,r){
        var item = lm["rgt-"+r];
        if (!item) return null;
        var cx2 = padL + W + padR/2;
        var cy2 = padT + edgeOffsets["rgt-"+r];
        return (
          <g key={"lmR"+r} data-landmark-edge="rgt" data-edge-center={cy2}>
            <LandmarkImage item={item} x={cx2} y={cy2-2} size={LM_FS}/>
            <text x={cx2} y={cy2+LM_FS*0.6} textAnchor="middle" fontSize={LM_LABEL_FS} fill={C.inkFaint} fontFamily={SERIF} style={{pointerEvents:"none"}}>{item.memo||item.label}</text>
          </g>
        );
      }).filter(Boolean)}

      {/* ══ 目印の区切り線 ══ */}
      {padT > 0 && <line x1={padL} y1={padT} x2={padL+W} y2={padT} stroke={C.inkLine} strokeWidth={1} strokeDasharray="4 3"/>}
      {padB > 0 && <line x1={padL} y1={padT+H} x2={padL+W} y2={padT+H} stroke={C.inkLine} strokeWidth={1} strokeDasharray="4 3"/>}
      {padL > 0 && <line x1={padL} y1={padT} x2={padL} y2={padT+H} stroke={C.inkLine} strokeWidth={1} strokeDasharray="4 3"/>}
      {padR > 0 && <line x1={padL+W} y1={padT} x2={padL+W} y2={padT+H} stroke={C.inkLine} strokeWidth={1} strokeDasharray="4 3"/>}
    </svg>
    </div>
  );
}

/* ══════════════════════════════════════
   グリッド選択式 畝ひきピッカー（タッチ用）
══════════════════════════════════════ */
function PickerRow({ label, value, min, max, onChange, unit }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14,paddingBottom:14,borderBottom:"1px solid "+C.inkLine}}>
      <span style={{fontSize:14,color:C.inkFaint,fontFamily:HAND,letterSpacing:1,width:72,flexShrink:0}}>{label}</span>
      <button onClick={function(){ if(value>min) onChange(value-1); }}
        style={{width:52,height:52,border:"1px solid "+C.inkBorder,background:C.paper,
          fontSize:24,color:value>min?C.ink:C.inkLine,cursor:value>min?"pointer":"default",
          display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontFamily:SERIF}}>－</button>
      <div style={{flex:1,textAlign:"center"}}>
        <span style={{fontSize:20,fontFamily:SERIF,letterSpacing:1,color:C.ink}}>{value}</span>
        {unit && <span style={{fontSize:14,color:C.inkFaint,fontFamily:HAND,marginLeft:2}}>{unit}</span>}
      </div>
      <button onClick={function(){ if(value<max) onChange(value+1); }}
        style={{width:52,height:52,border:"1px solid "+C.inkBorder,background:C.paper,
          fontSize:24,color:value<max?C.ink:C.inkLine,cursor:value<max?"pointer":"default",
          display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontFamily:SERIF}}>＋</button>
    </div>
  );
}
function ridgePlacementError(farm, ridge, existing) {
  var b = ridgeBBox(ridge), eps = 0.000001;
  if (b.xa < -eps || b.ya < -eps || b.xb > farm.cols+eps || b.yb > farm.rows+eps) return "畑の外にはみ出しています。位置か畝幅を調整してください";
  for (var r=Math.floor(b.ya+eps);r<Math.ceil(b.yb-eps);r++) for(var c=Math.floor(b.xa+eps);c<Math.ceil(b.xb-eps);c++) {
    if(!farm.grid[r] || !farm.grid[r][c]) return "畑ではない場所に重なっています";
  }
  if(Object.values(existing||{}).some(function(other){return ridgesOverlap(ridge,other);})) return "ほかの畝と重なっています。位置を調整してください";
  return "";
}
function batchLengthValue(value) {
  var text=String(value).trim().replace(",",".");
  return text!==""&&Number.isFinite(Number(text))?Math.round(Number(text)*100)/100:NaN;
}
function steppedBatchLength(value, direction, maximum) {
  var cm=Number.isFinite(value)?Math.round(value*100):Math.round(Math.min(3,maximum)*100);
  return Math.max(0,Math.min(Math.floor(maximum*100+0.000001),Math.max(1,cm+direction*10)))/100;
}
function plannedRidges(farm, ori, width, count, lengthM, pathCm, edgeCm) {
  var cross=ori==="H"?farm.rows:farm.cols, length=ori==="H"?farm.cols:farm.rows;
  var cell=farm.cellCm||100, gap=(pathCm||40)/cell, margin=(edgeCm===undefined?40:edgeCm)/cell;
  var capacity=Math.max(0,Math.floor((cross-2*margin+gap+0.000001)/(width+gap)));
  var requested=(lengthM===undefined?Math.min(3,(length-2*margin)*cell/100):lengthM)*100/cell;
  if(!Number.isFinite(width)||!Number.isFinite(requested)||width*cell<30||width*cell>120||requested<=0||requested>length-2*margin+0.000001)return [];
  if(!Number.isInteger(count)||count<1||count>capacity) return [];
  var used=count*width+(count-1)*gap, start=(cross-used)/2+width/2;
  return Array.from({length:count},function(_,i){var p=start+i*(width+gap);return {orientation:ori,gx:ori==="H"?length/2:p,gy:ori==="H"?p:length/2,gl:requested,ridgeW:width};});
}

// Only suggestions use the access checks. Manual drafts remain unrestricted.
const BED_TOOLS = {suggestions:true};
const BULK_WIDTHS = [30,60,90,120];
const BULK_PATHS = [30,40,60,80];
const BULK_LIMIT = 15;
const BED_TEXT = {
  "open": "配置案を見てみる",
  "hint": "今の設定と、畝の広さや通路幅を比べられます。",
  "title": "配置を比べる",
  "back": "変更せず戻る",
  "apply": "この設定を反映する",
  "before": "現在の設定",
  "undo": "反映前の設定に戻す",
  "undoAsk": "反映後の調整も取り消しますか？",
  "keep": "調整を続ける",
  "reset": "元に戻す",
  "applied": "設定を反映しました。まだ畝は作っていません。",
  "bounds": "畑に収まる長さ・幅・本数を入力してください。",
  "stale": "畑の情報が変わりました。ページを開き直して、もう一度お試しください。",
  "saveFail": "保存できませんでした。内容を確認して再試行してください。",
  "capacity": "たくさん育てたい",
  "balance": "バランスをとりたい",
  "access": "通路を広くしたい",
  "only": "条件に合う配置",
  "near": "通路幅の差が5cm未満のため1案にまとめました。",
  "conditions": "条件を変える",
  "path": "最小通路幅",
  "inside": "区画内の最小幅",
  "reach": "手の届く距離",
  "axis": "畝の向き",
  "auto": "自動（縦・横）",
  "V": "縦畝",
  "H": "横畝",
  "n": "本数",
  "area": "栽培面積",
  "plants": "株数",
  "areaMode": "面積で比較",
  "cropMode": "株数で比較",
  "spacing": "株間",
  "row": "条間",
  "side": "左右の余白（長辺側）",
  "end": "両端の余白（短辺側）",
  "seed": "同じ野菜を植える場合の目安です。種袋などで間隔を確かめてください。",
  "example": "計算例を入れる",
  "used": "計算例を使用中",
  "formula": "本数 × 1本の条数 × 1条の株数",
  "recalc": "この条件で再計算",
  "range": "範囲内の整数で入力してください。例",
  "scope": "四方に通路を残し、設定できる寸法で比べます。通路の探索は80cmまで。80cm以上を指定した場合はその幅だけを調べます。",
  "different": "現在の設定は比較条件と異なります。",
  "same": "比較した案は今の配置と同じです。",
  "none": "条件に合う配置がありません。条件を変えるか、手動で置いてください。",
  "noCrop": "この間隔では株を置けません。面積で比較できます。",
  "delta": "現在の設定との差",
  "unchanged": "変化なし",
  "edge": "入口がある辺",
  "N": "上",
  "S": "下",
  "W": "左",
  "E": "右",
  "fromLeft": "左端から",
  "fromTop": "上端から",
  "failed": "この図では確認できません。畑の配置は変わっていません。",
  "loading": "通れる範囲を調べています…",
  "individual": "畝ごとに調整",
  "editOne": "調整する畝",
  "length": "長さ",
  "omit": "{n}番畝をこの案から外す",
  "checkShape": "各畝の長さと位置を確認してください。畝同士や使わないマスには重ねられません。",
  "skipBase": "今の配置は使わないマスに重なります。条件に合う案だけを表示します。",
  "shapeHint": "指定した辺全体を入口として、各畝に手が届く案を探します。",
  "equal": "一括設定に切り替える",
  "widthAll": "すべての畝の幅",
  "switchAsk": "個別の調整をやめて一括設定に戻りますか？",
  "entryHint": "入口",
  "perBed": "畝ごとの株数"
};
const bedNumber=(n,places=0)=>n.toLocaleString(document.documentElement.lang,{minimumFractionDigits:places,maximumFractionDigits:places});
const bedArea=a=>a>0&&a<100?"< "+bedNumber(.01,2)+" m²":bedNumber(Math.round(a/100)/100,2)+" m²";
const plotSize=f=>({width:f.cols*(f.cellCm||100),height:f.rows*(f.cellCm||100)});
const fullPlot=f=>f.grid.every(row=>row.every(Boolean));
function bedBox(r,cell){
  const b=ridgeBBox(r);
  function clean(n){return Math.round(n*cell*1e7)/1e7;}
  return {x:clean(b.xa),y:clean(b.ya),w:clean(b.xb-b.xa),h:clean(b.yb-b.ya)};
}
function sameBeds(a,b){
  return a.axis===b.axis&&a.beds.length===b.beds.length&&a.beds.every((r,j)=>
    ['x','y','w','h'].every(k=>r[k]===b.beds[j][k]));
}
function readBulk(farm,d){
  const cell=farm.cellCm||100;
  const length=d.length===null?Math.min(3,Math.floor((d.axis==='V'?farm.rows:farm.cols)*cell-2*d.rim+1e-6)/100):batchLengthValue(d.length);
  const plan=plannedRidges(farm,d.axis,d.width,d.n,length,d.gap,d.rim);
  if(!plan.length||plan.some(r=>ridgePlacementError(farm,r,{})))return null;
  const beds=plan.map(r=>bedBox(r,cell));
  const {width,height}=plotSize(farm);
  let p=Infinity;
  beds.forEach(({x,y,w,h},j)=>{
    p=Math.min(p,x,y,width-x-w,height-y-h);
    const prev=beds[j-1];
    if(prev)p=Math.min(p,d.axis==='V'?x-prev.x-prev.w:y-prev.y-prev.h);
  });
  const b=Math.round(d.width*cell),l=Math.round(length*100);
  return {axis:d.axis,b,l,n:d.n,p:Math.round(p*1e7)/1e7,beds,area:b*l*d.n,external:d.rim===0};
}
function proposalDraft(farm,v){
  // The manual control reserves at least 40 cm. Actual margins follow from
  // the centred preview, including the extra space around shorter beds.
  if(v.n>BULK_LIMIT||!BULK_WIDTHS.includes(v.b)||!BULK_PATHS.includes(v.p)||v.p<40)return null;
  const draft={axis:v.axis,width:v.b/(farm.cellCm||100),n:v.n,length:String(v.l/100),gap:v.p,rim:40,
    a:Math.ceil((v.axis==='H'?farm.rows:farm.cols)/2),start:1,end:v.axis==='H'?farm.cols:farm.rows};
  const preview=readBulk(farm,draft);
  return preview&&preview.p===v.p&&sameBeds(preview,v)?draft:null;
}
const BedPlanner=(()=>{
  function check(ok){if(!ok)throw new RangeError('INVALID_INPUT')}
  const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
  function validate(i){
    check(i && integer(i.width,50,1500)&&integer(i.height,50,1500))
    check(integer(i.minPath,30,100)&&integer(i.reach,20,70)&&['auto','V','H'].includes(i.axis))
    if(i.crop!==null){
      const c=i.crop
      check(c&&integer(c.spacing,1,1500)&&integer(c.row,1,1500)&&integer(c.side,1,750)&&integer(c.end,1,750))
    }
  }
  function fit(length,edge,step){return length<2*edge?0:1+Math.floor((length-2*edge)/step)}
  function boxes(i,v){
    return Array.from({length:v.n},(_,j)=>{
      const a=v.left+j*(v.b+v.p)
      return v.axis==='V'?{x:a,y:v.p,w:v.b,h:v.l}:{x:v.p,y:a,w:v.l,h:v.b}
    })
  }
  function* enumerate(i){
    validate(i)
    for(const axis of ['V','H']){
      if(i.axis!=='auto'&&i.axis!==axis)continue
      const [s,t]=axis==='V'?[i.width,i.height]:[i.height,i.width]
      for(let p=i.minPath;p<=Math.max(80,i.minPath);p++){
        const l=t-2*p
        if(l<60)break
        for(let b=40;b<=Math.min(120,2*i.reach,l);b+=5){
          const maxN=Math.floor((s-p)/(b+p))
          for(let n=maxN;n>=1;n--){
            const extra=s-n*b-(n+1)*p, left=p+Math.floor(extra/2)
            const area=n*b*l,c=i.crop
            const rows=c?fit(b,c.side,c.row):null, per=c?fit(l,c.end,c.spacing):null
            const q=c?n*rows*per:area
            if(!q)continue
            yield {axis,p,b,n,l,left,right:p+Math.ceil(extra/2),area,rows,per,q}
          }
        }
      }
    }
  }
  // q and p are maximized. Stable secondary ordering for equal metric pairs.
  function tie(a,b){return b.area-a.area||a.b-b.b||a.n-b.n||Number(b.axis==='V')-Number(a.axis==='V')}
  function plan(i,accept=()=>true){
    const best=new Map()
    for(const v of enumerate(i)){
      if(!accept(v,i))continue
      const old=best.get(v.p)
      if(!old||v.q>old.q||(v.q===old.q&&tie(v,old)<0))best.set(v.p,v)
    }
    const frontier=[]
    for(const v of [...best.values()].sort((a,b)=>b.p-a.p)){
      if(!frontier.length||v.q>frontier.at(-1).q)frontier.push(v)
    }
    frontier.reverse()
    if(!frontier.length)return {frontier,cards:[]}
    const first=frontier[0], last=frontier.at(-1)
    const card=(role,v)=>({role,...v,beds:boxes(i,v)})
    if(first===last)return {frontier,cards:[card('only',first)]}
    if(last.p-first.p<5)return {frontier,cards:[card('near',first)]}
    const cards=[card('capacity',first)]
    const inner=frontier.filter(v=>v.p-first.p>=5&&last.p-v.p>=5)
    if(inner.length){
      const dq=first.q-last.q,dp=last.p-first.p
      const loss=v=>BigInt((first.q-v.q)*dp)**2n+BigInt((last.p-v.p)*dq)**2n
      let mid=inner[0]
      for(const v of inner.slice(1))if(loss(v)<=loss(mid))mid=v
      cards.push(card('balance',mid))
    }
    cards.push(card('access',last))
    return {frontier,cards}
  }
  
  // Rectangular suggestions have parallel, ordered rows. The clear headlands
  // connect every longitudinal aisle to every entrance edge. Check that
  // geometry directly instead of allocating a centimetre grid for each row.
  function workableRows({width,height,minPath,reach},{axis,p,beds}){
    if(!beds.length||p<minPath)return false;
    const vertical=axis==='V';
    const along=vertical?height:width, across=vertical?width:height;
    let previousEnd=0;
    for(const r of beds){
      const offset=vertical?r.x:r.y, start=vertical?r.y:r.x;
      const breadth=vertical?r.w:r.h, length=vertical?r.h:r.w;
      if(offset-previousEnd<p||start<p||along-start-length<p)return false;
      if(breadth>2*reach)return false;
      previousEnd=offset+breadth;
    }
    return across-previousEnd>=p;
  }
  function compare(farm,criteria,baseline){
    const input={...plotSize(farm),...criteria};
    const accept=v=>{
      const candidate={...v,beds:boxes(input,v)};
      return !!proposalDraft(farm,candidate)&&workableRows(input,candidate);
    };
    const base={...baseline,q:baseline.area};
    const c=input.crop;
    if(c){
      base.rows=fit(base.b,c.side,c.row);
      base.per=fit(base.l,c.end,c.spacing);
      base.q=base.n*base.rows*base.per;
    }
    const {cards}=plan(input,accept);
    const choices=cards.filter(v=>!sameBeds(v,base));
    const empty=cards.length?'same':c&&plan({...input,crop:null},accept).cards.length?'noCrop':'none';
    return {base,choices,empty};
  }
  return {compare,plan,fit,enumerate,workableRows};
})();

function BedToolStyle(){
  return <style>{`.land-work .bed-choice{margin:9px 0 5px;padding:10px 0 4px;line-height:1.55;font-size:16px;border-block:1px solid #acb9a9;color:#234638;outline-offset:2px}
.land-work .bed-choice:focus{outline:none}
.land-work .bc-current,.bc-tip,.land-work .bc-option{display:flex;align-items:center;gap:4px 10px}
.land-work .bc-current,.bc-tip{flex-wrap:wrap}
.bc-current strong{min-width:0;flex:1 1 7em}
.bc-current strong span{font-weight:400}
.bc-tip{margin-top:8px;padding:11px 12px;background:#e8ede2;border-left:3px solid #49674e;gap:8px}
.bc-tip>div{flex:1 1 164px;min-width:0}
.bc-evidence{display:block;font-size:15px;line-height:1.55;color:#385544;font-weight:400;margin:4px 0}
.bc-evidence span{display:block}
.land-work button.bc-use,.land-work .bc-option{min-height:44px;padding:8px 13px;font:inherit;font-size:16px;background:#fffcf5;border:1px solid #41624c;color:#234638;cursor:pointer}
.land-work .bc-use{flex:1 1 115px}
.land-work button.bc-link,.bt-land button.bc-link{font:inherit;font-size:15px;min-height:44px;text-align:left;cursor:pointer;text-decoration:underline;text-underline-offset:4px;padding:6px 0;border:0;background:none;color:#224735;box-shadow:none}
.land-work .bc-toggle:before,.bc-info summary:before{content:'▸ ';text-decoration:none;display:inline-block;margin-right:6px}
.land-work .bc-toggle[aria-expanded=true]:before,.bc-info[open] summary:before{content:'▾ '}
.land-work .bc-option{display:flex;justify-content:space-between;width:100%;border:none;border-top:1px solid #bfcbbb;padding:10px 4px;text-align:left;background:none}
.bc-option>span:first-child{min-width:0}
.land-work .bc-option:hover,.land-work .bc-use:hover{background:#e8efdd}
.bc-option>span:last-child{font-size:22px}
.land-work .bc-fold .land-map{width:100%;box-sizing:border-box;padding:10px;margin:4px 0 12px;border:1px solid #c3c9bc;background:#f2efe5}
.land-work .bc-fold .land-map>svg{width:100%;height:clamp(124px,23vh,208px)}
.land-work .journal-form .bc-toggle{display:block}
.land-work .journal-form fieldset .bc-current,.land-work .journal-form fieldset .bc-tip{display:flex}
.land-work .journal-form .bc-fold p{margin:6px 0 12px}
.land-work .journal-form .bc-many{margin:0;display:block}
.land-work .bc-many:after{content:' ›'}
.land-work .bc-existing{display:block;margin:6px 0}
.land-work .journal-form fieldset.bc-selected>legend{font-size:15px}
.land-work .journal-form fieldset.bc-selected{margin:0}
.land-work .bc-existing:empty{display:none}
.land-head .land-plan-link{border:none!important;background:none!important;padding:6px 0!important;box-shadow:none!important;line-height:1.5;max-width:100%;display:flex;flex-wrap:wrap;gap:2px 10px;font:inherit;text-align:left;text-decoration:none}
.land-head .land-plan-link .bc-count{color:#456149;font-size:15px}
.land-head .land-plan-link b{text-decoration:underline;text-underline-offset:4px;font-weight:500;font-size:16px}
.land-head .land-plan-link:after{content:none}
.land-head .land-plan-link b:after{content:' ›'}
.bc-info{margin:2px 0;font-size:15px}
.bc-info summary{display:block;line-height:1.6;list-style:none;cursor:pointer;text-decoration:underline;text-underline-offset:4px;min-height:44px;padding:9px 0;box-sizing:border-box}
.bc-info summary::-webkit-details-marker{display:none}
.bt-land .land-choice:focus{outline:2px solid #55745e;outline-offset:3px}
.bt-land .land-choice{scroll-margin:15px}
.bt-land .bc-actions{display:flex;gap:6px 12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.bt-land .bc-actions button{flex:1 1 130px;width:auto;min-width:0;margin:0}
.bt-land .bc-actions .land-record{background:#294b3b;color:white;font-weight:600}
.bt-land .bc-actions button.spot-link{padding:6px 0}
.bt-land .land-side .bc-tipline{margin:5px 0 0}
.bt-land .land-side .bc-multi-title{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:3px 14px}
@container(max-width:690px){
 .bt-land .bc-results{gap:0}
 .bt-land .bc-results .land-map>svg{height:clamp(120px,22dvh,181px)}
 .bt-land .land-side .land-map{margin:6px 0}
 .bt-land .bc-results .land-choice{padding:12px 0}
}

.land-work .journal-form fieldset .bc-grid{grid-template-columns:repeat(auto-fit,minmax(min(95px,100%),1fr))!important;max-height:clamp(165px,27dvh,230px)!important;overscroll-behavior:contain}
.land-work .bc-grid button{font-size:15px;min-width:0;overflow-wrap:anywhere;line-height:1.45}
.land-work .bc-grid button[aria-pressed=true]{background:#e1ebd9!important;color:#1f4436!important}
.land-work .bc-grid button[aria-pressed=true]::after{content:'✓';position:absolute;top:3px;right:6px}
.land-work .bc-grid button{position:relative}
.land-work .bc-tip>.bc-use{font-weight:600}
.land-work .bc-tip .bc-evidence span{text-wrap:balance}
.land-work .bc-fold>.journal-help{display:block;margin:3px 0 8px}
.land-work .bc-tip .bc-evidence{margin:2px 0 0}
.land-work .journal-form fieldset:not(.bc-selected) legend{padding-bottom:5px}
.land-work .bc-current b,.land-work .bc-current strong{overflow-wrap:anywhere}
.land-work .bc-current span{flex:none}
.land-work .bed-choice:focus-visible{outline:2px solid #40664c}
.land-work .bc-fold .land-map>svg{height:clamp(148px,26dvh,238px)}
.land-work .bc-fold text{font-family:inherit;font-weight:600}

.history-view .history-nav{margin-bottom:12px}
.history-view .ux-legend{font-size:15px;color:#385540;margin:0 0 10px;text-align:right}
.ux-legend summary{cursor:pointer;min-height:44px;line-height:44px;text-decoration:underline;text-underline-offset:4px}
.ux-legend p{text-align:left}
body button.ux-here{display:flex;align-items:center;gap:5px 12px;flex-wrap:wrap;position:relative;width:100%;padding:10px 22px 10px 0;border:0;border-bottom:1px solid #b6c2b0;min-height:50px;border-radius:0;cursor:pointer;margin:0 0 16px;background:none;color:#234638;font:inherit;font-size:16px;line-height:1.55;text-align:left;box-shadow:none;overflow-wrap:anywhere;white-space:normal;box-sizing:border-box}
body button.ux-here:hover{background:#eef2e7}
body button.ux-here:focus-visible{outline:3px solid #257350;outline-offset:2px}
.ux-here>span:first-child{font-size:15px}
.spot-crop{display:flex;align-items:center;gap:2px 6px;flex-wrap:wrap;min-width:0;overflow-wrap:anywhere}
.ux-here i{position:absolute;right:4px;top:50%;transform:translateY(-50%);font:25px Georgia}
.history-bed h2:has(+.ux-here){margin-bottom:0}
.history-bed h2 small:last-child{margin-left:auto;font-size:15px}
.ux-detail .land-portion small{margin:0;line-height:1.45}
.ux-detail .land-portion .land-patch{height:38px}
.ux-detail .land-entry p{margin:4px 0}
.ux-detail .land-entry{padding:9px 0}
.ux-detail .ux-whole{grid-template-columns:1fr}
.ux-detail .land-side{min-width:0}
.ux-detail .land-map{margin-bottom:16px}
.bt-land .ux-map-toggle{display:none}
.ux-detail .land-overlap,.spot-plan{display:block;background:#e8eee1;padding:10px;border-left:3px solid #53745a}
.ux-detail .land-overlap .land-patch,.spot-rotation .land-patch,.spot-evidence .land-patch{height:36px;width:100%;max-width:96px;margin:auto}
.spot-rotation,.spot-evidence{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;line-height:1.5;text-align:left;color:#264635;overflow-wrap:anywhere;font-size:15px}
.spot-rotation .spot-shape{text-align:center;font-size:14px;max-width:100%;width:102px}
.spot-rotation>span:last-child,.spot-evidence>span{flex:1 1 120px;min-width:0}
.spot-rotation>span>span{display:block}
.spot-evidence .land-patch{margin:0;width:76px}
.spot-evidence{margin:5px 0}
.bt-land .spot-link{width:100%;margin:0 0 10px;background:none;box-shadow:none;color:#254832;text-decoration:underline;text-underline-offset:4px;border:0;text-align:left;padding:6px 0;min-height:44px}
.bt-land .spot-link:after{content:' ›'}
.spot-tag{flex-shrink:1;max-width:34%;padding:3px 6px;border-left:2px solid #718865;color:#30533e;font-size:14px;line-height:1.45;overflow-wrap:anywhere}
.ux-sheet{overflow-wrap:anywhere}
.ux-sheet>div{flex-shrink:0}

.ux-sheet .ux-tabs{display:flex;flex-wrap:wrap;gap:0 12px}
.ux-sheet .ux-tabs button{margin-right:0!important;min-height:44px}
.ux-sheet .journal-actions{flex-wrap:wrap}
@container(max-width:690px){
 .bt-land .ux-map-toggle{display:block;padding:6px 0;text-align:left;background:none;border:0;box-shadow:none;text-decoration:underline;text-underline-offset:4px;min-height:44px;margin-bottom:5px}
 .ux-map-toggle:before{content:"▸ ";display:inline}
 .ux-map-toggle[aria-expanded=true]:before{content:"▾ "}
 .ux-map:not(.is-open){display:none}

}
@media(max-width:520px){
 .ux-sheet>div{padding-inline:clamp(10px,calc(6vw / var(--ui-scale,1)),24px)!important}
 .ux-sheet .ux-header{flex-wrap:wrap;gap:8px}
 .ux-sheet .ux-name{min-width:0;flex-wrap:wrap}
 .ux-sheet button,.ux-sheet input{max-width:100%;overflow-wrap:anywhere;white-space:normal}
}

.bt-land .bt-heading h2 span,.spot-rotation b,.ux-map-toggle{text-wrap:balance}
@container(max-width:309px){
 .bt-land .bt-heading h2{font-size:19px;letter-spacing:0}
 .bt-land .bt-heading h2 svg{display:none}
}
.ledger-tight .ledger-list>button{display:grid!important;grid-template-columns:42px minmax(0,1fr) 12px!important;gap:6px 8px!important}
.ledger-tight .ledger-list>button>span:last-child{grid-column:3;grid-row:1}
.ledger-tight .ledger-list .spot-tag{max-width:100%;grid-column:1/-1}
.ledger-narrow .ledger-list>button{padding-inline:0!important;grid-template-columns:minmax(0,1fr) 12px!important}
.ledger-narrow .ledger-list>button>div:nth-child(2){grid-row:2!important;grid-column:1!important}
.ledger-narrow .ledger-list>button>span:last-child{grid-row:2!important;grid-column:2!important}
.ledger-narrow .ledger-list>button>.spot-tag{grid-row:3!important;grid-column:1/-1!important}
html .ledger-app.ledger-narrow .ledger-navrow{grid-template-columns:minmax(0,1fr)!important}
html .ledger-app.ledger-narrow .ledger-menu-wrap{grid-column:1}
html .ledger-app.ledger-narrow .ledger-navtabs button{height:auto;white-space:normal;max-width:100%;overflow-wrap:anywhere}
html .ledger-narrow .ledger-farms button{min-width:0;max-width:100%;white-space:normal!important}
html .ledger-narrow .ledger-list>button>div:nth-child(2){overflow-wrap:anywhere}
html .ledger-app .ledger-list>button .spot-tag{box-sizing:border-box;overflow-wrap:anywhere;text-align:left;white-space:normal}
.ledger-narrow .land-plan-link{width:100%;overflow-wrap:anywhere}
.ledger-narrow .ledger-yearnav{grid-template-columns:1fr 1fr;gap:3px}
.ledger-narrow .ledger-yearnav>div:nth-child(2){grid-area:1/1/2/-1}
.ledger-narrow .ledger-yearnav .year-arrow{width:100%}
.ledger-narrow .journal-toolbar button{padding-inline:5px}
.ledger-narrow .ux-here{padding-right:16px}
.ledger-narrow .land-head{gap:0;display:block}
.ledger-narrow .ux-sheet .ux-name{flex-wrap:wrap}
.ledger-narrow .history-view.is-small .history-bed{padding-inline:8px}
.ledger-narrow .history-view .ux-here,.ledger-narrow .history-view .spot-crop,.ledger-narrow .history-view .history-bed h2{min-width:0;max-width:100%}
.ledger-narrow .ledger-list .spot-tag{max-width:100%;min-width:0}

html:not([lang=ja]) .ledger-list>button>.spot-tag{max-width:100%;grid-column:2;grid-row:2;min-width:0}
html .ledger-tight .ledger-list>button>.spot-tag{max-width:100%;grid-column:1/-1;grid-row:2}
.ledger-narrow .ledger-yearnav{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.ledger-app .ledger-list>button>.spot-tag{font-size:14px!important}

.spot-rotation b{display:block;text-wrap:balance}
.ux-sheet .ux-header>div:last-child{margin-left:auto}
.ux-sheet .ux-header>div:last-child button{min-height:44px;cursor:pointer}
.ux-sheet .ux-rotation .spot-shape{width:94px}
.ux-sheet .spot-rotation{column-gap:9px}

.land-link{display:inline-flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:8px 0;font:inherit;font-size:16px;color:#214537;background:none;cursor:pointer;border:none;text-align:left;line-height:1.6;overflow-wrap:anywhere;text-decoration:underline;text-underline-offset:5px}
.land-link:after{content:"›";font-size:21px}
.land-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0 12px;margin-bottom:8px}
.land-head .section-title{flex:1;min-width:6em;margin-bottom:0!important}
dialog.bt-land{width:min(940px,calc((100vw - 20px) / var(--ui-scale,1)))}
.bt-land .land-layout{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,5fr);gap:26px;padding-top:18px}
.bt-land h3{margin:0 0 8px;font-size:19px;letter-spacing:.03em;line-height:1.55}
.bt-land .land-side{align-self:start;position:sticky;top:0}
.bt-land input,.bt-land select{margin:6px 0;width:100%;display:block;background:#fffdf6;min-height:46px}
.bt-land .land-note,.bt-land small{display:block;font-size:15px;line-height:1.65;color:#425e50;margin:6px 0}
.bt-land .land-map{margin:10px 0;padding:10px}
.bt-land .land-map>svg{display:block;width:100%;height:clamp(140px,30dvh,286px)}
.bt-land .land-year{font-size:18px;border-bottom:3px double var(--control);padding:8px 0 4px;margin:8px 0 0}
.land-entry,.land-overlap{display:grid;grid-template-columns:minmax(0,1fr) 92px;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--hairline)}
.land-overlap{grid-template-columns:86px 1fr;padding:10px;background:#e6ebde;border-left:3px solid var(--leaf)}
.land-entry strong{display:block;font-size:17px}
.land-entry p{white-space:pre-line}
.land-portion{text-align:center}
.land-patch{display:block;width:100%;height:56px;overflow:visible}
.bt-land .land-filters{display:flex;gap:6px;flex-wrap:wrap}
.bt-land .land-filters button{flex:1 1 auto;padding:8px 10px}
.bt-land button[aria-pressed=true]{background:var(--leaf);color:#fff}
.bt-land .land-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(106px,100%),1fr));gap:7px;max-height:clamp(174px,35dvh,365px);overflow:auto;overscroll-behavior:contain;padding:4px}
.bt-land .land-options button{display:flex;flex-direction:column;gap:3px;align-items:center;padding:7px 3px;font-size:15px}
.bt-land .land-selected{padding:12px 0}
.bt-land .land-selected button{margin:5px 5px 0 0;padding:6px 10px}
.bt-land button:disabled{opacity:.54;cursor:default;box-shadow:none!important}
.bt-land .land-choice{padding:14px 0;border-top:1px solid var(--control)}
.bt-land .land-choice-head{display:flex;gap:10px;align-items:center;font-size:19px}

.bt-land .land-record{width:100%;border-color:var(--leaf);box-shadow:var(--raised)}
.bt-land .land-pad{margin:18px 0}
@container(max-width:690px){.bt-land .land-layout{display:flex;flex-direction:column;gap:12px;padding-top:12px}.bt-land .land-side{position:static;width:100%}.bt-land .land-map>svg{height:183px}.bt-land .land-note{font-size:14px}}
@container(max-width:280px){.bt-land .land-entry,.bt-land .land-overlap{display:flex;flex-direction:column;align-items:stretch}.bt-land .land-patch{width:85px}.bt-land .land-portion{display:flex;align-items:center;gap:10px}}
@media(max-height:760px){.bt-land .land-side{position:static}}

@container(max-width:360px){.bt-land .bt-meta{display:flex;flex-wrap:wrap;gap:2px 10px}.bt-land .bt-meta span{padding:0;margin:0;border:0}.bt-land .bt-meta b{flex-basis:100%}}


.bt-land .land-side h3:focus{outline:none}
.bt-land .land-selected div{max-height:100px;overflow-y:auto}
@container(max-width:480px){.bt-land .land-options{max-height:min(31dvh,252px);grid-template-columns:repeat(auto-fit,minmax(min(92px,100%),1fr))}.bt-land .land-options button{padding:5px 2px}.bt-land .land-selected{padding:7px 0}.bt-land .land-selected button{padding:5px 7px;font-size:15px}}

/* Make the existing work form fit at the largest text setting as well. */
.land-work{min-width:0;overflow-wrap:anywhere;box-sizing:border-box}
.land-work .journal-form,.land-work .journal-form label:not(.journal-check){grid-template-columns:minmax(0,1fr)}
.land-work :is(form,fieldset,details,summary,label,input,textarea,select,button,h2,.journal-actions,.journal-help){min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}
.land-work .journal-form button{white-space:normal}
.land-work .journal-check input{flex:none}
@media(max-width:480px){.land-work{padding:clamp(8px,calc(5vw / var(--ui-scale,1)),18px)!important}.land-work h2{font-size:19px!important}.land-work .journal-form fieldset>div{grid-template-columns:repeat(auto-fit,minmax(min(105px,100%),1fr))!important}.land-work .journal-actions button{padding-inline:6px}}

.bed-tool,.bt-custom,.ridge-batch{
  --stock:var(--notebook-stock,#f5f3e9);
  --leaf:${C.ink};--hairline:#bcc4b6;--muted:${C.inkFaint};
  --warm:${C.paper};--fine:${C.inkLine};--control:${C.inkBorder};
  --raised:1px 2px 0 #92a194;--ledger-grid:linear-gradient(#59735d0c 1px,transparent 1px),linear-gradient(90deg,#59735d0c 1px,transparent 1px)
}
dialog.bed-tool{
  --pad:clamp(14px,2.25vw,28px);
  position:fixed;inset:0;margin:auto;width:min(1060px,calc((100vw - 20px) / var(--ui-scale,1)));
  max-width:none;max-height:calc((100dvh - 32px) / var(--ui-scale,1));box-sizing:border-box;
  padding:0 var(--pad) var(--pad);overflow:auto;overscroll-behavior:contain;
  font-family:${UI_FONT};font-size:16px;font-kerning:normal;font-weight:500;font-variant-numeric:lining-nums tabular-nums;
  line-height:1.55;color:var(--leaf);background:var(--stock);border:1px solid #83968a;
  border-top:4px solid var(--leaf);box-shadow:0 10px 38px #122f232b,0 2px 0 #29463833;
  overflow-wrap:anywhere;container-type:inline-size;
}
.bed-tool::backdrop{background:#16291f75}
dialog.bt-small{width:min(550px,calc((100vw - 20px) / var(--ui-scale,1)))}
.bed-tool *,.bt-custom *,.bt-launch *{box-sizing:border-box;min-width:0}
.bed-tool h2,.bed-tool p{margin:0}
.bed-tool h2:focus{outline:none}
.bed-tool small,.bt-launch small,.bt-hint,.bt-crop,.bt-breakdown{
  color:var(--muted);font-size:14px;line-height:1.65;font-weight:500
}
.bed-tool [role=alert],.ridge-batch .bt-alert{color:${C.red};margin:10px 0}
.bed-tool button,.bt-custom button,.bed-tool input,.bt-custom input,.bed-tool select,.bt-custom select,.ridge-batch .bt-launch,.ridge-batch .bt-undo{
  font:inherit;max-width:100%;min-height:44px;border:1px solid var(--control);border-radius:2px;padding:8px 13px;
  color:var(--leaf);background:var(--warm);box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;font-kerning:normal
}
.bed-tool button,.bt-custom button,.bed-tool summary,.bt-launch,.bt-undo{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.bed-tool button,.bt-custom button{font-weight:600;text-wrap:balance}
.bed-tool :is(button,input,select,summary):focus-visible,.bt-custom :focus-visible{outline:3px solid ${C.orange};outline-offset:2px}
.bed-tool button.bt-main,.bt-custom .bed-tool button.bt-main{
  color:#fff;background:var(--leaf);border-color:var(--leaf);box-shadow:2px 3px 0 #75897a!important;letter-spacing:.035em;
  width:100%;min-height:48px;margin:0;font-weight:700
}
.bed-tool .bt-main:active,.ridge-batch .bt-launch:active{transform:translate(1px,2px);box-shadow:none!important}
.bt-row,.bt-values,.bt-meta,.bt-metric,.bt-spec,.bt-custom-total,.bt-crop,.bt-applied{
 display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;justify-content:space-between
}
.bt-heading{border-bottom:3px double var(--control);padding:clamp(14px,2vw,22px) 0 15px;flex-wrap:nowrap}
.bt-heading-copy{flex:1}
.bt-heading h2{display:flex;gap:12px;align-items:center;font-size:clamp(22px,2vw,27px);line-height:1.35;letter-spacing:.045em}
.bt-heading svg{flex:none}
.bt-heading span{min-width:0}
.bt-meta{justify-content:flex-start;font-size:15px;color:var(--muted);margin:6px 0 0 44px;gap:4px 0}
.bt-meta b{color:var(--leaf);font-weight:600}
.bt-meta span{border-left:1px solid var(--fine);margin-left:12px;padding-left:12px;line-height:1.2}
.bed-tool button.bt-close{display:grid;place-items:center;font:normal 26px/1 Arial,sans-serif;padding:0;min-width:44px;width:44px;border-color:var(--fine);border-radius:2px}
.bt-criteria{padding:12px 0;gap:10px 16px}
.bt-values{flex:1 1 300px;gap:4px 20px;justify-content:flex-start;font-size:15px;color:var(--muted)}
.bt-values b{color:var(--leaf);white-space:nowrap;font-size:16px}
.bed-tool button.bt-change{font-size:15px;box-shadow:var(--raised)!important;margin-left:auto}
.bt-toggle{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-bottom:1px solid var(--control);gap:0;margin-bottom:16px}
.bed-tool .bt-toggle button{background:transparent;border:0;border-radius:0;min-height:46px;letter-spacing:.02em;padding:8px;position:relative;color:var(--muted)}
.bed-tool .bt-toggle button[aria-pressed=true]{color:var(--leaf);background:#e3e9db}
.bed-tool .bt-toggle button[aria-pressed=true]::after{content:"";position:absolute;inset:auto 0 -1px;height:4px;background:var(--leaf)}
.bt-crop{margin:0 0 14px;justify-content:flex-start}
.bt-crop b{color:var(--leaf)}
.bt-choices{display:grid;gap:12px;grid-template-columns:repeat(var(--plans),minmax(0,1fr))}
.bed-tool .bt-option{
  display:grid;grid-template-rows:subgrid;grid-row:span 4;gap:0;width:100%;max-width:none;
  text-align:left;line-height:1.45;padding:0 14px;background:var(--warm);border:1px solid var(--control);
  border-radius:2px;letter-spacing:0;font-weight:500;text-wrap:wrap;align-items:stretch
}
.bed-tool .bt-choices:has(.bt-breakdown) .bt-option{grid-row:span 5}
.bed-tool div.bt-option{background:#e9eae0;border-color:#a5ad9e}
.bed-tool button.bt-option{box-shadow:var(--raised)!important}
.bed-tool button.bt-option[aria-pressed=true]{border-color:var(--leaf);box-shadow:inset 0 0 0 1px var(--leaf),1px 2px 0 var(--leaf)!important;background:#f7faef}
.bt-plan-title{display:flex;align-items:center;justify-content:space-between;gap:6px;line-height:1.4;min-height:52px;font-size:17px;letter-spacing:.015em;padding:10px 0}
.bt-plan-title i{flex:none;display:grid;place-items:center;width:21px;height:21px;border:1.4px solid var(--control);border-radius:50%;font:700 15px/1 system-ui}
.bt-option[aria-pressed=true] .bt-plan-title i{background:var(--leaf);color:white;border-color:var(--leaf)}
.bt-diagram{display:grid;place-items:center;background-color:#efeee5;background-image:var(--ledger-grid);background-size:13px 13px;background-position:center;border:1px solid #d5d6c8}
.bt-diagram{padding:11px 8px;align-self:center}
.bt-diagram svg{width:100%;height:clamp(106px,12.4vw,143px);display:block}
.bt-stats{display:flex;flex-direction:column;justify-content:center;padding:10px 0 8px;gap:4px}
.bt-metric,.bt-spec{font-size:14px;color:var(--muted);gap:2px 6px}
.bt-metric b,.bt-metric strong{font-weight:600;color:var(--leaf);font-size:17px}
.bt-metric strong{font-size:22px;line-height:1.4;letter-spacing:.01em}
.bt-spec{border-top:1px solid var(--hairline);padding:9px 0 10px;align-content:start}
.bt-breakdown{padding:0 0 10px}
.bt-empty{padding:14px 0}
.bt-hint{margin:13px 0}
.bt-hint span+span{margin-left:.4em}
.bt-selection{border-top:1px solid var(--fine);padding-top:12px;background:var(--stock)}
.bt-selection .bt-delta{display:flex;align-items:baseline;gap:5px 22px;flex-wrap:wrap;margin-bottom:12px;font-size:15px}
.bt-selection .bt-delta>b,.bt-ind-title b{display:flex;align-items:center;gap:9px;font-weight:600}
.bt-selection .bt-delta>b:before,.bt-ind-title b:before{content:'';display:inline-block;width:8px;height:8px;transform:rotate(45deg);border:1px solid var(--control);margin:0 3px;flex:none}
.bt-selection .bt-delta strong{font-size:18px;font-weight:700}
.bt-actions{display:flex;gap:12px;justify-content:flex-end;align-items:stretch}
.bed-tool .bt-actions button{min-height:48px;flex:1 1 0;max-width:270px;margin:0}
.bed-tool .bt-actions button.bt-main{order:2}
@media(hover:hover){
 .bed-tool button.bt-option:hover,.ridge-batch .bt-launch:hover,.bed-tool .bt-change:hover,.bed-tool .bt-close:hover,.bed-tool .bt-toggle button:hover{background:#e7eedf;border-color:var(--leaf)}
 .bed-tool button.bt-main:hover{background:#18382d}
}
.bt-small .bt-heading{margin-bottom:17px}
.bt-small .bt-heading h2{font-size:21px}
.bt-small .bt-heading svg{display:none}
.bt-small form{display:grid;gap:16px}
.bt-small form>p+button{justify-self:start}
.bt-small form>.bt-row{font-size:15px;gap:10px}
.bt-small label,.bt-custom label{display:grid;gap:5px;align-content:start;font-weight:600}
.bt-small .bt-fields label{display:flex;flex-direction:column}
.bt-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.bt-fields label small{margin-top:auto}
.bt-small .bt-fields input[aria-invalid=true]{border-color:${C.red};background:#fff8ee}
.bt-small .bt-fields [role=alert]{margin:0}
.bt-small form .bt-actions{padding-top:15px;border-top:1px solid var(--fine)}
.bed-tool :is(input,select),.ridge-batch .bt-custom :is(input,select){
  width:100%;min-height:46px;font-size:16px;padding:8px 10px;min-width:0;background:#fffef8;line-height:1.5
}
.bt-small>button{width:100%}
.bt-small>button+button{margin-top:12px!important}
.ridge-batch .bt-launch{
 display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;
 background:var(--warm);box-shadow:var(--raised)!important;font-size:17px;line-height:1.5;
 font-weight:600;width:100%;text-align:left;padding:13px 14px;margin:4px 0 16px;
}
.bt-launch small{display:block;padding-top:3px}
.bt-launch b{font:26px/1 Georgia,serif}
.bt-launch i{width:30px;height:29px;border:1.5px solid var(--leaf);position:relative}
.bt-launch i:before{content:'';position:absolute;inset:4px;background:linear-gradient(to right,var(--leaf) 0 20%,transparent 20% 40%,var(--leaf) 40% 60%,transparent 60% 80%,var(--leaf) 80% 100%)}
.bt-applied{background:var(--stock);border-block:1px solid var(--fine);font-size:15px;gap:10px;line-height:1.65;padding:12px 10px;margin:0 0 15px}
.bt-applied [role=status]{flex:1 1 230px}
.ridge-batch button.bt-undo{font-size:15px;font-weight:600;text-decoration:underline;text-underline-offset:.25em;background:transparent;border:0;padding:0 3px}
.bt-custom{container-type:inline-size;font-size:16px;line-height:1.58;overflow-wrap:anywhere;font-variant-numeric:lining-nums tabular-nums}
.bt-ind-title{margin:16px 0 12px}
.bt-ind-title>span{font-size:15px}
.bt-custom .bt-diagram{padding:12px}
.bt-custom .bt-diagram svg{height:clamp(160px,36cqi,230px)}
.bt-custom .bt-diagram text{font-weight:700}
.bt-custom label,.bt-custom .bt-fields{margin:12px 0 0}
.bt-custom .bt-fields{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.bt-custom .bt-fields label{font-size:15px;margin:0;display:flex;flex-direction:column}
.bt-measure{position:relative;display:block;margin-top:auto}
.bt-measure span{position:absolute;right:9px;top:50%;transform:translateY(-50%);color:var(--muted);font-size:14px;font-weight:500;pointer-events:none}
.ridge-batch .bt-measure input{padding-inline:10px 36px}
.ridge-batch button.bt-omit,.ridge-batch button.bt-uniform{display:block;border:0;font-size:15px;padding:4px 0;background:transparent;text-decoration:underline;text-underline-offset:.25em}
.ridge-batch button.bt-omit{margin-left:auto;margin-bottom:-8px;color:#834036}
.bt-custom-total{margin-top:16px;border-block:1px solid var(--fine);padding:12px 0;font-size:15px}
.bt-custom-total b{font-size:17px}
@container (max-width: 350px){
 .bt-custom .bt-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
 .bt-custom .bt-fields label:first-child{grid-column:1/-1}
}
@container (max-width:235px){.bt-custom .bt-fields{grid-template-columns:1fr}}
@container (min-width:760px){
 .bt-heading-copy{display:flex;align-items:baseline;gap:8px 24px;flex-wrap:wrap}
 .bt-meta{margin:0}
 .bt-heading h2{align-items:baseline}
 .bt-heading svg{align-self:center}
 .bt-toggle{display:flex}
 .bed-tool .bt-toggle button{min-width:165px}
 .bt-choices[style*="--plans: 1;"] .bt-option{max-width:380px}
}
@container (max-width:759px){
 .bt-choices{grid-template-columns:minmax(0,1fr);gap:10px}
 .bed-tool .bt-choices .bt-option,.bed-tool .bt-choices:has(.bt-breakdown) .bt-option{
   display:grid;grid-template-columns:minmax(0,40%) minmax(0,1fr);grid-template-rows:auto auto auto;grid-row:auto;
   grid-template-areas:"title title" "diagram metrics" "diagram spec" "extra extra";column-gap:14px;padding:0 14px 10px
 }
 .bt-plan-title{grid-area:title;min-height:39px;padding:6px 0}
 .bt-diagram{grid-area:diagram;padding:6px 5px}
 .bt-diagram svg{height:87px}
 .bt-stats{grid-area:metrics;gap:1px;padding:0 0 5px;justify-content:end}
 .bt-spec{grid-area:spec;padding:4px 0 0;font-size:14px;line-height:1.4;align-content:start}
 .bt-breakdown{grid-area:extra;padding:5px 0 0}
 .bt-metric strong{font-size:19px}
 .bt-metric b{font-size:16px}
 .bt-criteria{gap:10px}
 .bt-values{flex-basis:220px;gap:4px 14px}
 .bt-selection .bt-delta{gap:2px 14px}
 .bt-selection .bt-delta strong{font-size:16px}
 .bt-selection .bt-delta>b{flex-basis:100%;margin-bottom:4px}
}
@container (max-width:480px){
 .bt-meta{margin:6px 0 0;line-height:1.5;gap:6px 0}
 .bt-meta span{margin-left:8px;padding-left:8px}
 .bt-heading{padding:14px 0 12px;align-items:flex-start;gap:8px}
 .bt-heading h2{font-size:21px;gap:8px}
 .bt-heading svg{width:25px;height:26px}
 .bt-toggle{margin-bottom:12px}
 .bt-values{flex:1 1 100%;font-size:15px;gap:3px 14px}
 .bed-tool .bt-change{font-size:15px;padding:6px 10px;width:100%}
 .bt-actions{gap:9px}
 .bed-tool .bt-actions button{padding:9px 5px;letter-spacing:0;font-size:15px;max-width:none}
 .bt-fields{gap:12px}
 .bt-small .bt-fields label{font-size:15px}
 .bt-selection{padding-top:10px}
 .bt-selection .bt-delta{margin-bottom:9px}
 .bt-criteria{padding:12px 0}
 .bt-hint{margin:12px 0}
}
@container (max-width:340px){
 .bed-tool .bt-choices .bt-option{column-gap:9px;padding-inline:10px}
 .bt-metric{font-size:14px}
 .bt-spec{gap:2px 10px}
 .bt-diagram svg{height:88px}
}
@container (max-width:298px){
 .bt-actions,.bt-toggle,.bt-fields{display:flex;flex-direction:column}
 .bed-tool .bt-actions button{width:100%}
 .bt-heading svg{display:none}
}
@container (max-width:254px){
 .bed-tool .bt-choices .bt-option,.bed-tool .bt-choices:has(.bt-breakdown) .bt-option{display:flex;flex-direction:column}
 .bt-diagram{width:100%;margin-bottom:6px}
 .bt-heading{flex-direction:column-reverse;align-items:stretch}
 .bt-close{align-self:end}
 .bt-meta{display:grid}
 .bt-meta span{border:0;padding:0;margin:0}
}
@media(min-height:650px){
 .bed-tool.bt-compare:not(.bt-zoom){scroll-padding-bottom:175px}
 .bt-compare:not(.bt-zoom) .bt-selection:has(.bt-main){position:sticky;bottom:calc(-1 * var(--pad));padding-bottom:var(--pad);margin-bottom:calc(-1 * var(--pad));box-shadow:0 -6px 12px #31442d0b}
}
@media(max-width:380px){.bt-launch i{display:none}.ridge-batch .bt-launch{grid-template-columns:minmax(0,1fr) auto}}
@media print{.bed-tool,.bt-launch,.bt-undo{display:none!important}}

`}</style>;
}
function unusedBoxes(farm){
  const cell=farm.cellCm||100,blocked=[];
  farm.grid.forEach((row,r)=>{
    for(let i=0;i<row.length;){
      if(row[i]){i++;continue;}
      const start=i;
      while(i<row.length&&!row[i])i++;
      blocked.push({x:start*cell,y:r*cell,w:(i-start)*cell,h:cell});
    }
  });
  return blocked;
}
function actualClearance(size,beds,blocked){
  let distance=Infinity;
  beds.forEach((r,i)=>{
    distance=Math.min(distance,r.x,r.y,size.width-r.x-r.w,size.height-r.y-r.h);
    for(const o of [...blocked,...beds.slice(0,i)])
      distance=Math.min(distance,Math.max(r.x-o.x-o.w,o.x-r.x-r.w,r.y-o.y-o.h,o.y-r.y-r.h));
  });
  return Math.max(0,Math.round(distance*1e7)/1e7);
}
function shapeRows(v){
  return v.beds.map(box=>({x:String(box.x),y:String(box.y),length:String(v.axis==='V'?box.h:box.w)}));
}
function readShape(farm,axis,width,rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>BULK_LIMIT||!BULK_WIDTHS.includes(width))return null;
  const cell=farm.cellCm||100,plan=[],beds=[];
  const parse=s=>{
    const n=String(s).trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
    return /^\d{1,4}$/.test(n)?Number(n):NaN;
  };
  for(const row of rows){
    const x=parse(row.x),y=parse(row.y),l=parse(row.length);
    if(![x,y,l].every(Number.isInteger)||l<1)return null;
    const w=axis==='V'?width:l,h=axis==='V'?l:width;
    const ridge={orientation:axis,gx:(x+w/2)/cell,gy:(y+h/2)/cell,gl:l/cell,ridgeW:width/cell};
    if(ridgePlacementError(farm,ridge,plan))return null;
    plan.push(ridge);beds.push({x,y,w,h});
  }
  return {axis,n:rows.length,b:width,beds,plan,area:beds.reduce((s,r)=>s+r.w*r.h,0),
    p:actualClearance(plotSize(farm),beds,unusedBoxes(farm))};
}
function ShapeEditor({farm,rows,onChange,axis,width}){
  const [index,setIndex]=useState(0);
  const i=Math.min(index,rows.length-1),t=BED_TEXT;

  const size=plotSize(farm);
  return <div className="bt-individual">
    <div className="bt-row bt-ind-title"><b>{t.individual}</b><span>{bedCountLabel(axis,rows.length)}</span></div>
    <div className="bt-diagram"><svg aria-label={t.title} viewBox={'0 0 '+size.width+' '+size.height}>
      <PlotPaper farm={farm}/>
      {rows.map((r,j)=>{
        const x=Number(r.x),y=Number(r.y),w=axis==='V'?width:Number(r.length),h=axis==='V'?Number(r.length):width;
        if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return null;
        return <g key={j} onClick={()=>setIndex(j)} style={{cursor:'pointer'}}>
          <rect x={x} y={y} width={w} height={h} fill={j===i?'#bc9066':'#cda77d'} stroke={j===i?C.ink:'#806047'} strokeWidth={j===i?3:1} vectorEffect="non-scaling-stroke"/>
          <BedNumber box={{x,y,w,h}} size={size} index={j} selected={j===i}/>
        </g>
      })}
    </svg></div>
    <label>{t.editOne}<select value={i} onChange={e=>setIndex(+e.target.value)}>
      {rows.map((r,j)=><option key={j} value={j}>{j+1}　{width} × {r.length} cm</option>)}
    </select></label>
    <div className="bt-fields bt-coordinates">{['length','x','y'].map((k,j)=><label key={k}>
      <span>{[t.length,t.fromLeft,t.fromTop][j]}</span>
      <span className="bt-measure"><input inputMode="numeric" value={rows[i][k]} onChange={e=>onChange(rows.map((r,n)=>n===i?{...r,[k]:e.target.value}:r))}/><span>cm</span></span>
    </label>)}</div>
    {rows.length>1&&<button className="bt-omit" type="button" onClick={()=>onChange(rows.filter((_,j)=>j!==i))}>{t.omit.replace('{n}',i+1)}</button>}

  </div>;
}
function useShapePlans(farm,criteria,baseline){
  const [result,setResult]=useState(null);
  const irregular=!fullPlot(farm);
  const size=plotSize(farm);
  const blocked=useMemo(()=>unusedBoxes(farm),[farm]);
  useEffect(()=>{
    if(!irregular)return;
    let worker,cancelled=false;
    function finish(data){
      if(!cancelled)setResult({criteria,farm,...data});
      worker?.terminate();
    }
    try{
      worker=new Worker('./bed-access.js');
      worker.onmessage=e=>finish(e.data);
      worker.onerror=()=>finish({failed:true});
      worker.postMessage({type:'irregular',criteria,blocked,...plotSize(farm)});
    }catch(e){finish({failed:true});}
    return ()=>{cancelled=true;worker?.terminate();};
  },[irregular,criteria,farm,blocked]);
  return useMemo(()=>{
    if(!irregular)return BedPlanner.compare(farm,criteria,baseline);
    let base=null;
    const crop=criteria.crop;
    if(baseline){
      base={...baseline,shaped:true,q:baseline.area,p:actualClearance(size,baseline.beds,blocked)};
      if(crop){
        base.rows=BedPlanner.fit(base.b,crop.side,crop.row);
        base.q=base.beds.reduce((sum,r)=>sum+base.rows*BedPlanner.fit(base.axis==='V'?r.h:r.w,crop.end,crop.spacing),0);
      }
    }
    if(result?.criteria!==criteria||result.farm!==farm)return {base,choices:[],empty:'loading'};
    if(result.failed)return {base,choices:[],empty:'failed'};
    const choices=result.cards.filter(v=>!base||!sameBeds(v,base)).map(v=>({...v,shaped:true,p:actualClearance(size,v.beds,blocked)}));
    return {base,choices,empty:result.cards.length?'same':'none'};
  },[farm,baseline,criteria,result,blocked,irregular]);
}

// Cut out excluded cells, leaving the same paper grid as the margins.
function PlotPaper({farm}){
  const {fill,edge}=useMemo(()=>{
    const {width,height}=plotSize(farm);
    let fill='M0 0h'+width+'v'+height+'H0Z';
    if(fullPlot(farm))return {fill,edge:fill};
    for(const b of unusedBoxes(farm))fill+='M'+b.x+' '+b.y+'h'+b.w+'v'+b.h+'H'+b.x+'Z';
    // Only trace the perimeter. Adjacent cutouts have no seams.
    const g=farm.grid,c=farm.cellCm||100;
    let edge='';
    g.forEach((row,y)=>row.forEach((active,x)=>{
      if(!active)return;
      const at=(a,b)=>'M'+(a*c)+' '+(b*c);
      if(!g[y-1]?.[x])edge+=at(x,y)+'h'+c;
      if(!g[y+1]?.[x])edge+=at(x,y+1)+'h'+c;
      if(!row[x-1])edge+=at(x,y)+'v'+c;
      if(!row[x+1])edge+=at(x+1,y)+'v'+c;
    }));
    return {fill,edge};
  },[farm]);
  return <>
    <path d={fill} fill="#e9dcc7" fillRule="evenodd"/>
    <path d={edge} fill="none" stroke="#998567" strokeWidth="1.25" strokeLinecap="square" vectorEffect="non-scaling-stroke"/>
  </>;
}
function BedNumber({box,size,index,selected}){
  const {x,y,w,h}=box;
  const face=selected?'#244739':'#fffdf4';
  const radius=Math.min(w*.39,h*.39,Math.max(size.width,size.height)*.057);
  return <g transform={'translate('+(x+w/2)+' '+(y+h/2)+')'} aria-hidden="true">
    <circle r={radius} fill={face} stroke="#244739" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
    <text y={radius*.38} textAnchor="middle" fontSize={radius*(index<9?1.23:index<99?1:.74)} fontWeight="bold" fill={selected?'#fffdf4':'#244739'}>{index+1}</text>
  </g>;
}
function LedgerTitle({title,onBack,farm,year,size}){
  return <header className="bt-row bt-heading">
    <div className="bt-heading-copy">
      <h2 tabIndex={-1}>
        <svg aria-hidden="true" width="32" height="30" viewBox="0 0 32 30" fill="currentColor">
          <path d="M15 21c.3-5.9-2.3-8-5.8-9.8C5.1 9.4 4 6.6 3.8 3.9 11 3.8 15 7.1 15.6 12L17 9.9C18.6 4.3 22 2.6 28.8 2c-.6 6.2-3.8 9.3-10 9.8-1.9 2.3-2.1 5-2 9.2Z"/>
          <path d="M1 21.5h30M4 25.5h24" stroke="currentColor" strokeWidth="1.6"/>
        </svg>
        <span>{title}</span>
      </h2>
      {farm&&<div className="bt-meta"><b>{farm.name}</b><span>{year}{document.documentElement.lang==='ja'?'年':''}</span><span>{size.width} × {size.height} cm</span></div>}
    </div>
    <button type="button" className="bt-close" aria-label="閉じる" onClick={onBack}>×</button>
  </header>;
}
function BedPanel({title,onBack,children,farm,year,size,kind='small'}){
  const ref=useRef(null),back=useRef(onBack);
  back.current=onBack;
  usePanelHistory(()=>back.current());
  React.useLayoutEffect(()=>{
    const dialog=ref.current,previous=document.activeElement;
    dialog.showModal();
    if(parseFloat(getComputedStyle(dialog).getPropertyValue('--ui-scale'))>1)dialog.classList.add('bt-zoom');
    dialog.querySelector('h2').focus({preventScroll:true});
    return ()=>{






      dialog.close();
      if(previous?.isConnected)previous.focus({preventScroll:true});
    };
  },[]);
  return <dialog className={"bed-tool bt-"+kind} ref={ref} aria-label={title} onCancel={e=>{e.stopPropagation();e.preventDefault();onBack();}} onClick={e=>e.stopPropagation()}>
    <LedgerTitle title={title} onBack={onBack} farm={farm} year={year} size={size}/>
    {children}
  </dialog>;
}
const bedRanges={minPath:[30,100],reach:[20,70],spacing:[1,1500],row:[1,1500],side:[1,750],end:[1,750]};
function BedConditions({irregular,mode,settings,onSave,onBack}){
  const t=BED_TEXT;
  const [values,setValues]=useState(settings);
  const [invalid,setInvalid]=useState({});
  const crop=mode==='crop';
  const keys=crop?['spacing','row','side','end']:['minPath','reach'];
  function change(update){setValues({...values,...update});setInvalid({});}
  function submit(e){
    e.preventDefault();
    const result={},bad={};
    for(const k of keys){
      const s=String(values[k]??'').trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
      const [min,max]=bedRanges[k];
      if(!/^\d+$/.test(s)||+s<min||+s>max)bad[k]=t.range+' '+min+' cm';
      result[k]=Number(s);
    }
    if(Object.keys(bad).length){
      setInvalid(bad);e.currentTarget.elements.namedItem(Object.keys(bad)[0]).focus();return;
    }
    if(!crop){result.axis=values.axis;if(irregular)result.edge=values.edge;}
    onSave(result);
  }
  return <BedPanel title={crop?t.cropMode:t.conditions} onBack={onBack}>
    <form onSubmit={submit}>
      {crop?<><p>{t.seed}</p><button type="button" onClick={()=>change({spacing:50,row:60,side:20,end:20})}>{t.example}</button></>:
      <label>{t.axis}<select value={values.axis} onChange={e=>change({axis:e.target.value})}>
        {['auto','V','H'].map(k=><option key={k} value={k}>{t[k]}</option>)}
      </select></label>}
      {irregular&&!crop&&<label>{t.edge}<select value={values.edge} onChange={e=>change({edge:e.target.value})}>{["S","N","W","E"].map(k=><option key={k} value={k}>{t[k]}</option>)}</select></label>}
      <div className="bt-fields">{keys.map(k=><label key={k}>
        <span>{k==='minPath'?t.path:t[k]}</span><small>{bedRanges[k].join('–')} cm</small>
        <input name={k} inputMode="numeric" value={values[k]??''} onChange={e=>change({[k]:e.target.value})} aria-invalid={!!invalid[k]}/>
        {invalid[k]&&<small role="alert">{invalid[k]}</small>}
      </label>)}</div>
      <div className="bt-actions"><button className="bt-main" type="submit">{t.recalc}</button>
      <button type="button" onClick={onBack}>{t.back}</button></div>
    </form>
  </BedPanel>;
}
function bedCountLabel(axis,n){
  const t=BED_TEXT;
  return document.documentElement.lang==='ja'?t[axis]+' '+n+'本':t[axis]+' · '+t.n+' '+n;
}
function BedOption({farm,value:v,size,crop,active,onSelect}){
  const t=BED_TEXT,role=v.role==='near'?'capacity':v.role;
  const lengths=v.beds.map(r=>v.axis==='V'?r.h:r.w);
  const shortest=Math.min(...lengths),longest=Math.max(...lengths);
  const Tag=onSelect?'button':'div';
  return <Tag className="bt-option" type={onSelect?'button':undefined} onClick={onSelect} aria-pressed={active}>
    <strong className="bt-plan-title">{t[role||'before']}{onSelect&&<i aria-hidden="true">{active?'✓':''}</i>}</strong>
    <span className="bt-diagram"><svg aria-hidden="true" viewBox={'0 0 '+size.width+' '+size.height}>
      <PlotPaper farm={farm}/>
      {v.beds.map((b,j)=><g key={j}>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#cda77d" stroke="#806047" vectorEffect="non-scaling-stroke"/>
        {crop&&!v.shaped&&v.q>0&&v.q<=200&&Array.from({length:v.rows*v.per},(_,i)=>{
          const side=(v.b-(v.rows-1)*crop.row)/2+Math.floor(i/v.per)*crop.row;
          const along=(v.l-(v.per-1)*crop.spacing)/2+i%v.per*crop.spacing;
          return <circle key={i} cx={b.x+(v.axis==='V'?side:along)} cy={b.y+(v.axis==='V'?along:side)} fill={C.ink} r={Math.min(6,crop.side,crop.end,crop.row/3,crop.spacing/3)}/>;
        })}
      </g>)}
    </svg></span>
    <span className="bt-stats">
      <span className="bt-metric">
        <span>{crop?t.plants:t.area}</span><strong>{crop?bedNumber(v.q):bedArea(v.area)}</strong>
      </span>
      <span className="bt-metric"><span>{v.external?t.inside:t.path}</span><b>{bedNumber(v.p,Number.isInteger(v.p)?0:1)} cm</b></span>
      {crop&&<span className="bt-metric"><span>{t.area}</span><b>{bedArea(v.area)}</b></span>}
    </span>
    <span className="bt-spec"><span>{bedCountLabel(v.axis,v.n)}</span>
      <span>{v.b} × {shortest}{longest!==shortest?'–'+longest:''} cm</span>
    </span>
    {crop&&<span className="bt-breakdown">{v.shaped?<>{t.perBed}　{v.beds.map(b=>v.rows*BedPlanner.fit(v.axis==='V'?b.h:b.w,crop.end,crop.spacing)).join(' + ')}</>:<>{v.n} × {v.rows} × {v.per}</>}</span>}
  </Tag>;

}
function CompareBeds({farm,year,baseline,onBack,onApply,isCurrent}){
  const t=BED_TEXT,size=plotSize(farm);
  const [criteria,setCriteria]=useState({axis:'auto',minPath:40,reach:50,crop:null,edge:'S'});
  const [cropDraft,setCropDraft]=useState({});
  const [mode,setMode]=useState(null);
  const [selected,select]=useState(null);
  const [error,setError]=useState('');
  const {axis,minPath,reach,crop}=criteria;
  const irregular=!fullPlot(farm);
  const {choices,base,empty}=useShapePlans(farm,criteria,baseline);
  const differs=base&&(base.p<minPath||base.b>reach*2||(axis!=='auto'&&axis!==base.axis));
  const active=choices.find(v=>v.role===selected);
  const example=crop&&crop.spacing===50&&crop.row===60&&crop.side===20&&crop.end===20;
  function update(next){select(null);setCriteria({...criteria,...next});setMode(null);}
  function diff(n,fmt){return !n?t.unchanged:(n>0?'＋':'−')+fmt(Math.abs(n));}
  function apply(){
    if(!active||!isCurrent()){setError(t.stale);return;}
    const next=irregular?{axis:active.axis,n:active.n,width:active.b/(farm.cellCm||100),length:String((active.axis==='V'?active.beds[0].h:active.beds[0].w)/100),gap:40,rim:40,
      a:Math.ceil((active.axis==='V'?farm.cols:farm.rows)/2),start:1,end:active.axis==='V'?farm.rows:farm.cols,individual:shapeRows(active)}:proposalDraft(farm,active);
    if(irregular){
      const check=readShape(farm,next.axis,active.b,next.individual);
      if(!check||!sameBeds(check,active)){setError(t.failed);return;}
    }
    if(!next){setError(t.failed);return;}
    onApply(next);
  }
  return <BedPanel kind="compare" title={t.title} farm={farm} year={year} size={size} onBack={onBack}>
    <div className="bt-row bt-criteria">
      <div className="bt-values">
        <span>{t.path} <b>{minPath} cm</b></span><span>{t.reach} <b>{reach} cm</b></span>
        <span>{t[axis]}</span>{irregular&&<span>{t.entryHint} <b>{t[criteria.edge]}</b></span>}
      </div>
      <button className="bt-change" type="button" onClick={()=>setMode('conditions')}>{t.conditions}</button>
    </div>
    <div className="bt-toggle"><button type="button" aria-pressed={!crop} onClick={()=>update({crop:null})}>{t.areaMode}</button>
      <button type="button" aria-pressed={!!crop} onClick={()=>setMode('crop')}>{t.cropMode}</button></div>
    {crop&&<div className="bt-crop">{example&&<b>{t.used}</b>}{['spacing','row','side','end'].map(k=><span key={k}>{t[k]} {crop[k]} cm</span>)}{!irregular&&<span>{t.formula}</span>}</div>}
    {!base&&<p>{t.skipBase}</p>}
    <div className="bt-choices" role="group" aria-label={t.title} style={{'--plans':Math.max(1,choices.length+Number(!!base))}}>
      {base&&<BedOption farm={farm} value={base} size={size} crop={crop}/>}
      {choices.map(v=><BedOption farm={farm} key={v.role} value={v} size={size} crop={crop} active={selected===v.role} onSelect={()=>select(v.role)}/>)}
    </div>
    {!choices.length&&<p className="bt-empty" role="status">{t[empty]}</p>}
    <div className="bt-hint">
      {differs&&<span>{t.different} </span>}
      {choices[0]?.role==='near'&&<span>{t.near} </span>}
      <span>{irregular?t.shapeHint:t.scope}</span>
    </div>
    <div className="bt-selection">
      <div role="status">
        {active&&base&&<div className="bt-delta">
          <b>{t.delta}</b>
          <span>{crop?t.plants:t.area} <strong>{diff(active.q-base.q,crop?n=>bedNumber(n):bedArea)}</strong></span>
          <span>{base.external?t.inside:t.path} <strong>{diff(active.p-base.p,n=>bedNumber(n,Number.isInteger(n)?0:1)+' cm')}</strong></span>
          {active.axis!==base.axis&&<span>{t[base.axis]} → {t[active.axis]}</span>}
        </div>}
      </div>
      {error&&<p role="alert">{error}</p>}
      <div className="bt-actions">
        {active&&<button type="button" className="bt-main" onClick={apply}>{t.apply}</button>}
        <button type="button" onClick={onBack}>{t.back}</button>
      </div>
    </div>

    {mode&&<BedConditions irregular={irregular} mode={mode} settings={mode==='crop'?cropDraft:criteria} onBack={()=>setMode(null)}
      onSave={values=>{if(mode==='crop'){setCropDraft(values);update({crop:values});}else update(values);}}/>}
  </BedPanel>;
}


function RidgePicker({ recordRevision,eligible,farm, farmRidges, year, pickerOri, setPickerOri, pickerA, setPickerA, pickerStart, setPickerStart, pickerEnd, setPickerEnd, onConfirm, onCancel, isInvalid, pickerVid, setPickerVid, pickerRidgeW, setPickerRidgeW, onBulkConfirm }) {
  const [batchCount,setBatchCount]=useState(1);
  const [creationMode,setCreationMode]=useState(Object.keys(farmRidges).length?"single":"batch");
  const [edgeCm,setEdgeCm]=useState(40);
  const [batchLength,setBatchLength]=useState(null);
  const [batchPath,setBatchPath]=useState(40);
  var isH = pickerOri === "H";
  var sc = pickerStart - 1;
  var ec = pickerEnd;
  var gl = ec - sc;
  var isZero = gl < 0.5;
  var maxA  = isH ? farm.rows : farm.cols;
  var maxPos = isH ? farm.cols : farm.rows;
  var cellCm = farm.cellCm || 100; /* 旧データは1マス=100cm相当 */
  var maxBatchLength=Math.max(0,Math.floor((maxPos*cellCm/100-edgeCm*2/100)*100+0.000001)/100);
  var effectiveLength=batchLength===null?Math.min(3,maxBatchLength):batchLengthValue(batchLength);

  /* 実寸ヘルパー */
  function cmLabel(cells) {
    var cm = cells * cellCm;
    return cm >= 100 ? (cm/100).toFixed(cm%100===0?0:1)+"m" : cm+"cm";
  }

  /* 畝幅プリセット */
  var RIDGE_W_PRESETS = [
    { label:"細畝",  cm:30  },
    { label:"普通",  cm:60  },
    { label:"幅広",  cm:90  },
    { label:"広畝",  cm:120 },
  ].map(function(p){ return Object.assign({}, p, { w: p.cm / cellCm }); })
   .filter(function(p){ return p.w <= maxA; });

  /* 実効 ridgeW */
  var effectiveRW = pickerRidgeW || 60/cellCm;

  const opening=useRef(false),panel=useRef(null),launch=useRef(null),notice=useRef(null);
  const [comparison,setComparison]=useState(null);
  const [applied,setApplied]=useState([]);
  const [confirmReset,setConfirmReset]=useState(false);
  const [batchError,setBatchError]=useState('');
  useEffect(()=>{
    if(batchError&&batchError!==BED_TEXT.bounds)
      panel.current?.querySelector('.bt-alert')?.scrollIntoView({block:'nearest'});
  },[batchError]);
  const saving=useRef(false);
  const [opened]=useState(()=>({farm:JSON.stringify(farm),revision:recordRevision.current}));
  const [individual,setIndividual]=useState(null);
  const suspended=useRef(null);
  function chooseMode(mode){
    if(mode===creationMode)return;
    if(individual&&mode==='single'){
      suspended.current=draft;
      setIndividual(null);
    }else if(mode==='batch'&&suspended.current){
      writeDraft(suspended.current);
      suspended.current=null;
    }
    setCreationMode(mode);
  }
  const [uniform,setUniform]=useState(null);
  const customWidth=Math.round(effectiveRW*cellCm);
  const adjusted=individual&&readShape(farm,pickerOri,customWidth,individual);
  const draft={axis:pickerOri,width:effectiveRW,n:batchCount,length:batchLength,gap:batchPath,rim:edgeCm,
    a:pickerA,start:pickerStart,end:pickerEnd,individual};
  const canCompare=BED_TOOLS.suggestions&&eligible&&
    Object.values(plotSize(farm)).every(n=>Number.isInteger(n)&&n>=50&&n<=1500);
  function current(){
    try{
      return opened.farm===JSON.stringify(farm)&&opened.revision===recordRevision.current&&
        localStorage.getItem('hatakebo_data')===opened.revision;
    }catch(e){return false;}
  }
  function compare(){
    opening.current=false;
    if(!current()){setBatchError(BED_TEXT.stale);return;}
    const base=individual?adjusted:readBulk(farm,draft);
    if(!base&&!individual&&!fullPlot(farm)&&plannedRidges(farm,pickerOri,effectiveRW,batchCount,effectiveLength,batchPath,edgeCm).length===batchCount){
      setBatchError('');setComparison({base:null,draft,scroll:panel.current.scrollTop});return;
    }
    if(!base){
      setBatchError(BED_TEXT.bounds);
      const lengthFits=effectiveLength>0&&effectiveLength<=maxBatchLength;
      const batch=panel.current.querySelector('.ridge-batch');
      const field=individual?batch.querySelector('input'):lengthFits?batch.querySelectorAll('select')[1]:batch.querySelector('input');
      field.focus();return;
    }
    setBatchError('');
    setComparison({base,draft,scroll:panel.current.scrollTop});
  }
  function writeDraft(next){
    setIndividual(next.individual||null);setPickerOri(next.axis);setPickerRidgeW(next.width);setBatchCount(next.n);
    setBatchLength(next.length);setBatchPath(next.gap);setEdgeCm(next.rim);
    setPickerA(next.a);setPickerStart(next.start);setPickerEnd(next.end);
    setBatchError('');
  }
  function leaveComparison(next){
    if(next){
      setApplied([...applied,{before:comparison.draft,after:{...draft,...next,individual:next.individual||null}}]);
      writeDraft(next);
    }
    setComparison(null);
    requestAnimationFrame(()=>{
      if(!panel.current)return;
      panel.current.scrollTop=comparison.scroll;
      if(next)notice.current?.focus();
      else launch.current?.focus({preventScroll:true});
    });
  }
  const last=applied[applied.length-1];
  function resetUniform(){
    const first=applied.find(item=>!item.before.individual);
    if(first)writeDraft(first.before);
    setApplied([]);
    if(uniform!==true){
      setPickerOri(uniform);setPickerA(Math.ceil((uniform==='V'?farm.cols:farm.rows)/2));
      setPickerStart(1);setPickerEnd(uniform==='V'?farm.rows:farm.cols);
    }
    setUniform(null);
  }
  function restore(){
    setConfirmReset(false);
    writeDraft(last.before);
    setApplied(applied.slice(0,-1));
    requestAnimationFrame(()=>launch.current?.focus());
  }
  async function confirmBatch(){
    if(!current()){setBatchError(BED_TEXT.stale);return;}
    if(saving.current)return;
    saving.current=true;
    const error=await onBulkConfirm(batchCount,pickerOri,effectiveLength,batchPath,edgeCm,individual);
    if(error){saving.current=false;setBatchError(error);}
  }

  /* ミニプレビューSVG（最小12px保証・大きな畑はスクロール） */
  var fitCS = Math.floor((typeof window!=="undefined"?Math.min(window.innerWidth-64,340):300) / Math.max(farm.rows, farm.cols));
  var miniCS = Math.max(12, Math.min(48, fitCS));
  var needScroll = fitCS < 12; /* 全体が収まらない場合 */
  var W = farm.cols * miniCS, H = farm.rows * miniCS;
  var svgTapRef = React.useRef(null);

  /* ① プレビュー直接タップで位置決め */
  function onPreviewTap(e) {
    var svg = svgTapRef.current;
    if (!svg) return;
    var rect = svg.getBoundingClientRect();
    var px = (e.clientX - rect.left) / rect.width  * farm.cols;
    var py = (e.clientY - rect.top)  / rect.height * farm.rows;
    if (isH) {
      var row = Math.min(farm.rows, Math.max(1, Math.round(py + 0.5)));
      setPickerA(row);
    } else {
      var col = Math.min(farm.cols, Math.max(1, Math.round(px + 0.5)));
      setPickerA(col);
    }
  }
  var previewRect = null;
  if (!isZero) {
    var prw = effectiveRW;
    if (isH) {
      previewRect = {x:sc*miniCS, y:(pickerA-1+0.5-prw/2)*miniCS, w:gl*miniCS, h:prw*miniCS};
    } else {
      previewRect = {x:(pickerA-1+0.5-prw/2)*miniCS, y:sc*miniCS, w:prw*miniCS, h:gl*miniCS};
    }
  }

  /* 実寸サマリー */
  var lengthCm = gl * cellCm;
  var summaryText = isZero ? "始めと終わりの位置を選んでください"
    : isH
      ? (pickerA+"行目　"+cmLabel(pickerStart-1)+"〜"+cmLabel(pickerEnd)+"（長さ"+cmLabel(gl)+"）")
      : (pickerA+"列目　"+cmLabel(pickerStart-1)+"〜"+cmLabel(pickerEnd)+"（長さ"+cmLabel(gl)+"）");

  return (
    <div ref={panel} className="ridge-picker" onClick={function(e){e.stopPropagation();}} style={{
      position:"fixed",bottom:0,left:0,right:0,zIndex:60,
      background:C.paper,borderTop:"2px solid "+C.ink,
      boxShadow:"0 -6px 24px rgba(28,20,8,0.18)",
      maxHeight:"calc(88dvh / var(--ui-scale, 1))",overflowY:"auto",maxWidth:680,margin:"0 auto"
    }}>
      {/* ヘッダー */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 16px",borderBottom:"1px solid "+C.inkLine,background:C.paper2}}>
        <span style={{fontSize:15,fontFamily:SERIF,letterSpacing:3,color:C.ink}}>畝を引く</span>
        <button onClick={onCancel}
          style={{background:"none",border:"1px solid "+C.inkBorder,padding:"6px 14px",fontSize:14,cursor:"pointer",fontFamily:SERIF,color:C.inkFaint}}>
          とじる
        </button>
      </div>

      <div style={{padding:"16px 16px 32px"}}>
        {/* 向き */}
        <div style={{marginBottom:20}}>
          <div style={{fontSize:14,color:C.inkFaint,letterSpacing:2,fontFamily:HAND,marginBottom:8}}>畝の向き</div>
          <div style={{display:"flex",gap:8}}>
            {[{id:"H",label:"━ 横畝（左右に長い）"},{id:"V",label:"┃ 縦畝（上下に長い）"}].map(function(o){
              var isSel = pickerOri===o.id;
              return (
                <button key={o.id}
                  onClick={function(){
                    if(individual&&creationMode==="batch"){if(o.id!==pickerOri)setUniform(o.id);return;}
                    setPickerOri(o.id);
                    setPickerA(o.id==="H" ? Math.ceil(farm.rows/2) : Math.ceil(farm.cols/2));
                    setPickerStart(1);
                    setPickerEnd(o.id==="H" ? farm.cols : farm.rows);
                  }}
                  style={{flex:1,padding:"12px 4px",border:"2px solid "+(isSel?C.indigo:C.inkBorder),
                    background:isSel?C.indigoPale:C.paper2,color:isSel?C.indigo:C.ink,
                    fontSize:14,cursor:"pointer",fontFamily:SERIF,letterSpacing:1,
                    fontWeight:isSel?"bold":"normal"}}>
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{display:"flex",gap:8,marginBottom:16}}>{["single","batch"].filter(m=>m==="single"||Object.keys(farmRidges).length===0).map(m=><button key={m} aria-pressed={creationMode===m} onClick={()=>chooseMode(m)} style={{minHeight:48,fontSize:16,flex:1,background:creationMode===m?C.ink:C.paper,color:creationMode===m?C.paper:C.ink}}>{m==="single"?"1本ずつ置く":"まとめて置く"}</button>)}</div>
        {/* おまかせ一括 */}
        {creationMode==="batch" && onBulkConfirm && Object.keys(farmRidges).length === 0 && (
          <div className="ridge-batch" style={{marginBottom:20,border:"1px solid "+C.inkLine,background:C.paper2,padding:"16px 12px"}}>
            <div style={{fontSize:16,color:C.ink,fontFamily:SERIF,letterSpacing:1,marginBottom:10,fontWeight:"bold"}}>
              おまかせでまとめて引く
            </div>
            <div style={{fontSize:14,color:C.inkFaint,lineHeight:1.8,marginBottom:10}}>
              畑は {(farm.cols*cellCm/100).toFixed(2)}m × {(farm.rows*cellCm/100).toFixed(2)}m。本数を減らしても畝幅は変わりません。周囲の余白も選べます。
            </div>
            {canCompare&&<>
              <button className="bt-launch" type="button" ref={launch} onPointerDown={()=>{opening.current=true;}} onPointerCancel={()=>{opening.current=false;}} onClick={compare}>
                <i aria-hidden="true"/><span>{BED_TEXT.open}<small>{BED_TEXT.hint}</small></span><b aria-hidden="true">›</b>
              </button>
              {last&&<div className="bt-delta bt-applied">
                <div tabIndex={-1} ref={notice} role="status">
                  {last.before.axis!==last.after.axis&&BED_TEXT[last.before.axis]+' → '}
                  {bedCountLabel(last.after.axis,last.after.n)} · {BED_TEXT.applied}
                </div>
                <button type="button" className="bt-undo" onClick={()=>{
                  if(JSON.stringify(last.after)===JSON.stringify(draft))restore();
                  else setConfirmReset(true);
                }}>{BED_TEXT.undo}</button>
              </div>}
              {confirmReset&&<BedPanel title={BED_TEXT.undoAsk} onBack={()=>setConfirmReset(false)}>
                <button type="button" onClick={()=>setConfirmReset(false)}>{BED_TEXT.keep}</button>
                <button type="button" className="bt-main" onClick={restore}>{BED_TEXT.reset}</button>
              </BedPanel>}
              {comparison&&<CompareBeds farm={farm} year={year} baseline={comparison.base} onBack={()=>leaveComparison(null)}
                isCurrent={()=>current()&&JSON.stringify(draft)===JSON.stringify(comparison.draft)} onApply={leaveComparison}/>}
            </>}
            {batchError===BED_TEXT.bounds&&<p role="alert" className="bt-alert">{batchError}</p>}
            {individual?<div className="bt-custom">
              <ShapeEditor farm={farm} rows={individual} axis={pickerOri} width={customWidth}
                onChange={rows=>{setIndividual(rows);setBatchCount(rows.length);setBatchError('');}}/>
              <label>{BED_TEXT.widthAll}<select value={customWidth} onChange={e=>setPickerRidgeW(+e.target.value/cellCm)}>
                {BULK_WIDTHS.map(w=><option key={w} value={w}>{w} cm</option>)}
              </select></label>
              {adjusted?<div className="bt-custom-total" role="status"><span>{BED_TEXT.area} <b>{bedArea(adjusted.area)}</b></span><span>{BED_TEXT.path} <b>{adjusted.p} cm</b></span></div>:<p role="alert" className="bt-alert">{BED_TEXT.checkShape}</p>}
              <button type="button" className="bt-uniform" onClick={()=>setUniform(true)}>{BED_TEXT.equal}</button>
              {uniform&&<BedPanel title={BED_TEXT.switchAsk} onBack={()=>setUniform(null)}>
                <button type="button" onClick={()=>setUniform(null)}>{BED_TEXT.keep}</button>
                <button type="button" className="bt-main" onClick={resetUniform}>{BED_TEXT.equal}</button>
              </BedPanel>}
            </div>:<>
            <div className="bed-batch-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,fontSize:14}}>
              <label>畝幅<select aria-label="自動配置の畝幅" value={Math.round(effectiveRW*cellCm)} onChange={function(e){setPickerRidgeW(Number(e.target.value)/cellCm);}} style={{display:"block",width:"100%",minHeight:44,fontSize:16}}>{BULK_WIDTHS.map(function(w){return <option key={w} value={w}>{w}cm{w===60?"（初期値）":""}</option>;})}</select></label>
              <label>本数<select aria-label="自動配置の本数" value={batchCount} onChange={function(e){setBatchCount(Number(e.target.value));}} style={{display:"block",width:"100%",minHeight:44,fontSize:16}}>{Array.from({length:BULK_LIMIT},function(_,i){return <option key={i+1} value={i+1}>{i+1}本</option>;})}</select></label>
              <div style={{minWidth:0}}><label htmlFor="batch-bed-length">1本の長さ<span> (m)</span></label>
                <div style={{display:"flex",alignItems:"center",gap:4}}>
                  <button type="button" aria-label={"自動配置の長さ"+" −10cm"} disabled={maxBatchLength<0.01||effectiveLength<=0.01} onClick={()=>setBatchLength(String(steppedBatchLength(effectiveLength,-1,maxBatchLength)))} style={{minWidth:44,minHeight:44,fontSize:20}}>−</button>
                  <input id="batch-bed-length" aria-label="自動配置の長さ" type="text" inputMode="decimal" value={batchLength===null?String(effectiveLength):batchLength} onChange={e=>setBatchLength(e.target.value)} onBlur={e=>{if(!opening.current&&!panel.current?.querySelector("dialog")&&(!launch.current||e.relatedTarget!==launch.current)&&Number.isFinite(effectiveLength))setBatchLength(String(effectiveLength));}} style={{width:"100%",minWidth:0,minHeight:44,boxSizing:"border-box",fontSize:16,textAlign:"center"}}/>
                  <button type="button" aria-label={"自動配置の長さ"+" ＋10cm"} disabled={maxBatchLength<0.01||effectiveLength>=maxBatchLength} onClick={()=>setBatchLength(String(steppedBatchLength(effectiveLength,1,maxBatchLength)))} style={{minWidth:44,minHeight:44,fontSize:20}}>＋</button>
                </div>
              </div>
              <label>畝の間の通路<select aria-label="自動配置の通路幅" value={batchPath} onChange={function(e){setBatchPath(Number(e.target.value));}} style={{display:"block",width:"100%",minHeight:44,fontSize:16}}>{BULK_PATHS.map(function(n){return <option key={n} value={n}>{n}cm</option>;})}</select></label>
            </div>
            <label style={{display:"block",fontSize:16,marginTop:12}}>周囲の通路<select value={edgeCm} onChange={e=>setEdgeCm(Number(e.target.value))} style={{minHeight:44,fontSize:16,width:"100%"}}><option value={40}>畑の内側に40cm残す</option><option value={0}>畑の外側に通路がある（余白なし）</option></select></label>
            </>}
            {(function(){
              var plan=individual?(adjusted?.plan||[]):plannedRidges(farm,pickerOri,effectiveRW,batchCount,effectiveLength,batchPath,edgeCm);
              var blocked=plan.length!==batchCount||plan.some(function(r){return !!ridgePlacementError(farm,r,farmRidges);});
              var used=batchCount*effectiveRW*cellCm/100+(batchCount-1)*batchPath/100;
              return <div style={{marginTop:14}}>
                {!individual&&<><svg viewBox={"0 0 "+farm.cols+" "+farm.rows} width="100%" style={{display:"block",height:200,background:C.paper}} aria-label="畑と畝の実寸比率プレビュー">
                  <rect width={farm.cols} height={farm.rows} fill="#e9dcc7"/>
                  {farm.grid.map(function(row,r){return row.map(function(active,c){return active?null:<rect key={r+"-"+c} x={c} y={r} width={1} height={1} fill={C.paper}/>;});})}
                  {plan.map(function(r,i){var b=ridgeBBox(r);return <rect key={i} x={b.xa} y={b.ya} width={b.xb-b.xa} height={b.yb-b.ya} fill={blocked?C.redPale:"#cda77d"} stroke={blocked?C.red:"#806047"} strokeWidth={1} vectorEffect="non-scaling-stroke"/>;})}
                </svg>
                <p style={{fontSize:14,lineHeight:1.8,margin:"10px 0"}}>{blocked?"この設定では畑に収まりません。本数・幅・長さを小さくしてください。":("幅"+Math.round(effectiveRW*cellCm)+"cm × 長さ"+effectiveLength+"m を"+batchCount+"本。通路を含む横並びの幅は"+used.toFixed(2)+"mです。色のない部分は空き地として残ります。")}</p>
                </>}
                {batchError&&batchError!==BED_TEXT.bounds&&<p role="alert" className="bt-alert">{batchError}</p>}
                <button disabled={blocked} onClick={confirmBatch} style={{width:"100%",minHeight:48,fontSize:16,border:"1px solid "+C.inkBorder,background:blocked?C.paper2:C.ink,color:blocked?C.inkFaint:"white",cursor:blocked?"default":"pointer"}}>この配置で{batchCount}本つくる</button>
              </div>;
            })()}
          </div>
        )}

        {creationMode==="single"&&<>
        {/* ミニプレビュー */}
        <div style={{marginBottom:20,display:"flex",justifyContent:"center",flexDirection:"column",alignItems:"center",gap:8}}>
          <div style={{fontSize:14,color:C.indigo,fontFamily:HAND,letterSpacing:1,fontWeight:"bold"}}>地図をクリック・タップして場所を選べます</div>
          <div style={{maxWidth:"100%",maxHeight:needScroll?280:"none",overflow:needScroll?"auto":"visible",border:needScroll?"1px solid "+C.inkLine:"none"}}>
          <svg ref={svgTapRef} viewBox={"0 0 "+W+" "+H} width={W} height={H}
            onClick={onPreviewTap}
            style={{border:"2px solid "+C.ink,display:"block",background:"#e9dcc7",boxShadow:"3px 3px 0 "+C.inkLine,cursor:"pointer",touchAction:"manipulation"}}>
            {Array.from({length:farm.cols+1},function(_,i){
              return <line key={"vg"+i} x1={i*miniCS} y1={0} x2={i*miniCS} y2={H} stroke={C.inkLine} strokeWidth={0.5}/>;
            })}
            {Array.from({length:farm.rows+1},function(_,i){
              return <line key={"hg"+i} x1={0} y1={i*miniCS} x2={W} y2={i*miniCS} stroke={C.inkLine} strokeWidth={0.5}/>;
            })}
            {farm.grid.flatMap(function(row,r){
              return row.map(function(active,c){
                if(active) return null;
                return <rect key={"ia"+r+"-"+c} x={c*miniCS} y={r*miniCS} width={miniCS} height={miniCS} fill={C.paper} opacity={0.85}/>;
              });
            }).filter(Boolean)}
            {Object.values(farmRidges).map(function(ridge){
              var rwp = ridge.ridgeW||RWIDTH;
              var rr = ridge.orientation==="H"
                ? {x:(ridge.gx-ridge.gl/2)*miniCS,y:(ridge.gy-rwp/2)*miniCS,w:ridge.gl*miniCS,h:rwp*miniCS}
                : {x:(ridge.gx-rwp/2)*miniCS,y:(ridge.gy-ridge.gl/2)*miniCS,w:rwp*miniCS,h:ridge.gl*miniCS};
              return <rect key={ridge.id} x={rr.x} y={rr.y} width={rr.w} height={rr.h} fill="#cda77d" stroke={C.inkBorder} strokeWidth={1} rx={2}/>;
            })}
            {previewRect && (
              <rect x={previewRect.x} y={previewRect.y} width={previewRect.w} height={previewRect.h}
                fill={isInvalid?C.redPale:"#bc9066"} stroke={isInvalid?C.red:C.indigo}
                strokeWidth={2} strokeDasharray="5 3" rx={2} opacity={0.9}/>
            )}
          </svg>
          </div>
          <div style={{fontSize:14,color:isInvalid?C.red:isZero?C.inkFaint:C.indigo,fontFamily:HAND,letterSpacing:1}}>
            {isInvalid ? "⚠ "+isInvalid : summaryText}
          </div>
        </div>

        {/* 畝幅プリセット */}
        {RIDGE_W_PRESETS.length > 0 && (
          <div style={{marginBottom:20}}>
            <div style={{fontSize:14,color:C.inkFaint,letterSpacing:2,fontFamily:HAND,marginBottom:8}}>畝幅</div>
            <div style={{display:"flex",gap:6}}>
              {RIDGE_W_PRESETS.map(function(p){
                var isSel = Math.abs(effectiveRW-p.w) < 0.01;
                return (
                  <button key={p.label}
                    onClick={function(){ setPickerRidgeW(p.w); }}
                    style={{flex:1,padding:"10px 4px",border:"2px solid "+(isSel?C.indigo:C.inkBorder),
                      background:isSel?C.indigoPale:C.paper2,color:isSel?C.indigo:C.ink,
                      fontSize:14,cursor:"pointer",fontFamily:SERIF,
                      fontWeight:isSel?"bold":"normal",textAlign:"center"}}>
                    <div style={{fontSize:14}}>{p.label}</div>
                    <div style={{fontSize:14,color:isSel?C.indigo:C.inkFaint,marginTop:2}}>{p.cm}cm</div>
                  </button>
                );
              })}
            </div>
            {pickerRidgeW && (
              <div style={{fontSize:14,color:C.indigo,fontFamily:HAND,marginTop:8}}>
                畝幅 {Math.round(pickerRidgeW * cellCm)}cm で引きます
              </div>
            )}
          </div>
        )}

        {/* 位置ステッパー */}
        <div style={{background:C.paper2,border:"1px solid "+C.inkLine,padding:"16px 12px",marginBottom:20}}>
          <label style={{fontSize:16}}>{isH?"畑の上端から畝の中心まで（m）":"畑の左端から畝の中心まで（m）"}<input type="number" step="0.05" min="0" style={EDIT_STYLE} value={Number(((pickerA-.5)*cellCm/100).toFixed(3))} onChange={e=>{var n=Number(e.target.value);if(Number.isFinite(n))setPickerA(n*100/cellCm+.5);}}/></label>
          <label style={{fontSize:16}}>{isH?"畑の左端から畝の始まりまで（m）":"畑の上端から畝の始まりまで（m）"}<input type="number" step="0.05" min="0" style={EDIT_STYLE} value={Number(((pickerStart-1)*cellCm/100).toFixed(3))} onChange={e=>{var n=Number(e.target.value);if(Number.isFinite(n)){var length=pickerEnd-pickerStart+1;setPickerStart(n*100/cellCm+1);setPickerEnd(n*100/cellCm+length);}}}/></label>
          <label style={{fontSize:16}}>畝の長さ（m）<input type="number" step="0.05" min="0.1" style={EDIT_STYLE} value={Number(((pickerEnd-pickerStart+1)*cellCm/100).toFixed(3))} onChange={e=>{var n=Number(e.target.value);if(Number.isFinite(n))setPickerEnd(pickerStart-1+n*100/cellCm);}}/></label>
        </div>

        {/* 作物を先に選ぶ（任意） */}
        <div style={{marginBottom:20}}>
          <div style={{fontSize:14,color:C.inkFaint,letterSpacing:2,fontFamily:HAND,marginBottom:10}}>
            作物を先に選ぶ（省略できます）
          </div>
          <p style={{fontSize:14,color:C.inkFaint,marginBottom:10}}>{new Date().getMonth()+1}月の植え付け候補を先に表示しています。時期は地域・品種によって異なります。</p>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {seasonalVegetables(VEGGIES).map(function(v){
              var isSel = pickerVid === v.id;
              return (
                <button key={v.id}
                  onClick={function(){ setPickerVid(isSel ? null : v.id); }}
                  style={{
                    padding:"8px 10px",
                    border:"1.5px solid "+(isSel?C.indigo:C.inkBorder),
                    background:isSel?C.indigoPale:C.paper2,
                    color:isSel?C.indigo:C.ink,
                    fontSize:14, cursor:"pointer", fontFamily:SERIF,
                    display:"flex", alignItems:"center", gap:5,
                    fontWeight:isSel?"bold":"normal",
                    boxShadow:isSel?"inset 0 0 0 1px "+C.indigo:"none"
                  }}>
                  <VegetableImage id={v.id} size={24}/>
                  <span>{v.name}</span>
                </button>
              );
            })}
          </div>
          <CustomCropInput value={pickerVid} onChange={v=>setPickerVid(v&&VM[v]&&VM[v].name.trim()?v:null)}/>
          {pickerVid && (
            <div style={{marginTop:10,padding:"8px 12px",background:C.indigoPale,border:"1px solid "+C.indigo,fontSize:14,color:C.indigo,fontFamily:HAND,letterSpacing:1}}>
              ✓ {VM[pickerVid].name} を設定済みで畝を引きます
            </div>
          )}
        </div>

        {/* 決定ボタン */}
        <button onClick={onConfirm} disabled={isZero||isInvalid}
          style={{width:"100%",padding:"18px 0",
            border:"2px solid "+(isZero||isInvalid?C.inkLine:C.ink),
            background:isZero||isInvalid?C.paper2:C.ink,
            color:isZero||isInvalid?C.inkLine:C.paper,
            fontSize:16,cursor:isZero||isInvalid?"default":"pointer",
            fontFamily:SERIF,letterSpacing:3,
            boxShadow:isZero||isInvalid?"none":"3px 3px 0 "+C.inkFaint}}>
          {pickerVid ? "🌱 "+VM[pickerVid].name+"の畝を引く" : "この畝を引く"}
        </button></>}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   畑マップ（畝ベース）
══════════════════════════════════════ */
function ScrollableMenu({children,onClose,scale}) {
  const panel=useRef(null);
  useEffect(function(){
    var previous=document.activeElement;
    if(panel.current)panel.current.querySelector("button").focus();
    return function(){if(previous&&previous.isConnected)previous.focus();};
  },[]);
  return ReactDOM.createPortal(
    <div onClick={function(e){e.stopPropagation();onClose();}} style={{position:"fixed",inset:0,zIndex:250,background:"rgba(28,20,8,.25)",padding:12,display:"flex",justifyContent:"flex-end",alignItems:"flex-start"}}>
      <section ref={panel} role="dialog" aria-modal="true" aria-label="メニュー" onClick={function(e){e.stopPropagation();}}
        onKeyDown={function(e){if(e.key==="Escape"){e.stopPropagation();onClose();}if(e.key==="Tab"){var nodes=Array.from(panel.current.querySelectorAll('button,input:not([type="file"]),[tabindex="0"]')).filter(n=>!n.disabled);var first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}}
        style={{width:360,maxWidth:"100%",maxHeight:"calc(100dvh - 24px)",minHeight:0,display:"flex",flexDirection:"column",background:C.paper,border:"1.5px solid "+C.ink,boxShadow:"4px 4px 0 "+C.inkFaint,fontFamily:SERIF,color:C.ink}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 12px",borderBottom:"1px solid "+C.inkLine,flexShrink:0}}><span style={{fontSize:18}}>メニュー</span><button onClick={onClose} style={{minHeight:44,padding:"8px 16px",fontSize:16,background:C.paper,border:"1px solid "+C.inkBorder}}>閉じる</button></div>
        <div tabIndex={0} aria-label="メニュー項目（スクロールできます）" style={{minHeight:0,overflowY:"auto",overflowX:"hidden",overscrollBehavior:"contain",WebkitOverflowScrolling:"touch",touchAction:"pan-y",scrollbarGutter:"stable",paddingBottom:"env(safe-area-inset-bottom, 0px)"}}>
          <div style={{zoom:scale||1}}>{children}</div>
        </div>
      </section>
    </div>,document.body);
}
const UX={
  "unitCell": "1マス",
  "lengths": "主な辺の長さ",
  "edgeAt": "{r}行 {c}列",
  "rightEdge": "右辺",
  "leftEdge": "左辺",
  "upperEdge": "上辺",
  "lowerEdge": "下辺",
  "backup": "バックアップを保存",
  "restore": "バックアップから戻す",
  "download": "ダウンロードを開始しました",
  "conflict": "別の画面で記録が変わりました。未保存の変更があります",
  "changed": "上書きを止めました。この画面の内容はファイルに保存できます。最新の記録を開いたあとで、変更した部分をご確認ください。",
  "reload": "最新の記録を開く",
  "reloadConfirm": "この画面の未保存の変更を破棄し、最新の記録を開きますか？",
  "cells": "使うマス",
  "zoom": "拡大して編集",
  "fit": "全体を見る",
  "addNext": "目印を追加して次へ",
  "beds": "畝 {n}本",
  "discard": "入力した内容を保存せずに閉じますか？",
  "emptyMemo": "メモを書いてください。",
  "saveYear": "{y}年の記録として保存します。",
  "historyOnly": "日付の前後が分かりません。どこに残しますか？",
  "only": "履歴だけに残す",
  "map": "今の畝にも表示",
  "make": "畝を作る",
  "log": "記録する",
  "edit": "編集",
  "savedHistory": "栽培履歴に残しました。今の畝はそのままです。",
  "noEnd": "終了記録なし",
  "combined": "選んだ野菜全体で、同じ科を重ねにくい組み合わせを探しました。",
  "candidates": "候補 {n}本",
  "finished": "栽培中の野菜なし",
  "plant": "野菜を植える",
  "continued": "前年から栽培を継続",
  "carry": "{crop}の栽培を続ける",
  "priority": "前年の野菜に終了記録がない場合は、ほかの畝を優先します。"
};
const LAND_TEXT={
  "history": "この場所の履歴",
  "pick": "図か一覧で畝を選ぶ",
  "land": "野菜の配置案",
  "open": "野菜の配置案を見る",
  "soil": "土づくり",
  "crops": "作付け",
  "all": "すべて",
  "whole": "畑全体の記録",
  "amount": "当時の記録量",
  "total": "畑全体の合計",
  "portion": "今の畝に重なる面積",
  "legend": "小さな図の斜線は、選んだ場所と重なる範囲です。量は当時の記録のままです。",
  "estimate": "当時の畝の図から推定",
  "former": "以前の場所",
  "uncertain": "位置が分からない記録は場所に割り当てていません。",
  "empty": "この場所に該当する記録はありません。",
  "three": "同じ科が3年重なる範囲",
  "two": "前年と同じ科が重なる範囲",
  "choose": "育てたい野菜を選ぶ",
  "free": "空いている畝",
  "clear": "選び直す",
  "find": "野菜を探す",
  "go": "配置案を見る",
  "back": "野菜を選び直す",
  "rule": "今年と過去2年の記録から、同じ科の作付けと重なる面積が少ない組み合わせを探します。",
  "limit": "空いた畝に1種類ずつ。選んだだけでは記録されません。",
  "advice": "記録のない場所や科が不明な野菜は比較できません。土の状態や栽培の適否を示すものではありません。",
  "noData": "比較できる作付け記録がないため、畝の順に並べています。",
  "unknown": "比較できる記録なし",
  "none": "記録上、同じ科の重なりなし",
  "same": "同じ科の記録",
  "plant": "記録画面へ",
  "change": "畝を変更",
  "reset": "提案に戻す",
  "swap": "畝は選び直せます。選んだ畝に別の候補があれば入れ替わります。",
  "selected": "選択中",
  "notFound": "該当する野菜がありません。",
  "max": "空いている畝の数まで選びました。",
  "only": "比較できる畝は1本です。",
  "more": "続きを見る",
  "saved": "記録しました",
  "prior": "前年のこの場所",
  "then": "{y}年のこの場所",
  "yearLabel": "{y}年",
  "blankYear": "{y}年の記録はまだありません。",
  "guide": "記録の見方",
  "otherBeds": "以前の畝を選んで記録を見る",
  "mapPick": "畑の図から選び直す",
  "part": "一部",
  "full": "全面",
  "plus": "ほか",
  "estimateShort": "推定",
  "repeat3": "同じ科が3年",
  "repeat2": "前年と同じ科",
  "seePast": "この畝の履歴を見る",
  "candidate": "配置案",
  "why": "選んだ年とその前の2年で、同じ科の野菜と重なる面積の合計が小さくなるように組み合わせています。",
  "disclaimer": "作付けの記録から分かる範囲です。土や病気の状態を示すものではありません。",
  "bedPrompt": "畝を選ぶ",
  "pickFree": "空き畝から選ぶ",
  "compareBeds": "ほかの空き畝と比べる",
  "useBed": "{bed}を選ぶ",
  "undoBed": "元に戻す",
  "inUse": "いまの野菜",
  "noFree": "この年の空き畝はありません。",
  "basis": "選んだ年と前の2年で、同じ科の作付けが重なる面積を比べています。",
  "mapHint": "図の野菜を押すと、その畝の案を見られます。",
  "how": "配置の考え方",
  "emptyCount": "空き畝 {n}本",
  "chooseMany": "いくつかの野菜を一緒に配置する",
  "different": "野菜を変更",
  "checkPlant": "植えた場所",
  "noMatch": "同じ科の記録なし",
  "lastHere": "{y}年　{crop}",
  "compareAll": "空き畝を比べる",
  "workCrop": "野菜を選ぶ",
  "sameRecord": "同じ科"
};
// Read only the records already present for the year of the form.
function BedChoice({index,farm,available,current,vid,rid,change,allowCompare}){
  const t=LAND_TEXT,crop=VM[vid];
  const [expanded,expand]=useState(false),[undo,setUndo]=useState(null);
  const line=useRef(null);
  const reveal=()=>requestAnimationFrame(()=>{
    const el=line.current;
    if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});}
  });
  const bed=available[rid],hasFamily=!!crop.family;
  const rows=useMemo(()=>Object.values(available).map(r=>{
    const box=landBox(r,index.cell),growing=extractVid(current[r.id]);
    const previous=index.events.find(e=>e.crop&&e.year<index.year&&landClip(box,e.box));
    const known=hasFamily&&index.events.some(e=>e.family&&e.year>=index.year-2&&landClip(box,e.box));
    const overlap=known?landOverlap(index,r,vid):null;
    const cost=overlap?overlap.areas.reduce((sum,a)=>sum+a,0):null;
    return {r,box,growing,previous,known,cost,overlap};
  }),[available,index,current,vid,hasFamily]);
  const free=rows.filter(v=>!v.growing),others=free.filter(v=>v.r.id!==rid);
  const selected=rows.find(v=>v.r.id===rid);
  const known=free.filter(v=>v.known);
  const best=useMemo(()=>{
    if(!hasFamily||!free.length)return null;
    const pick=landPlan(index,free.map(v=>v.r),[vid])[0];
    return free.find(v=>v.r.id===pick.rid);
  },[rows,vid,index,hasFamily]);
  // A blank history is not evidence for preferring a particular bed.
  const tip=!bed&&(free.length===1?free[0]:best&&(known.length||free.some(v=>index.previous?.has(v.r.id)))?best:null);
  const pick=next=>{
    setUndo({before:rid,after:next});change(next);expand(false);
    reveal();
  };
  const revert=()=>{change(undo.before);setUndo(null);expand(false);reveal();};
  const explain=(v,showUnknown=true)=>{
    if(!v||(!winterLabel(index,v.r.id)&&!v.growing&&!v.previous&&!v.known&&(!hasFamily||!showUnknown)))return null;
    const e=v.previous,old=e&&t.lastHere.replace('{y}',e.year).replace('{crop}',()=>e.name);
    return <span className="bc-evidence">
      {winterLabel(index,v.r.id)&&<span>{winterLabel(index,v.r.id)}</span>}
      {v.growing&&<span>{t.inUse} · {VM[v.growing]?.name||v.growing}</span>}
      {v.cost>0?v.overlap.hits.map((hits,i)=>hits.length>0&&<span key={i}>{landYear(index.year-i)}　{Array.from(new Set(hits.map(h=>h.e.name))).join(' / ')} · {t.sameRecord} · {bedArea(v.overlap.areas[i])}{hits.some(h=>h.e.estimated)&&' · '+t.estimateShort}</span>):
        <>{old&&<span>{old}{landSize(landClip(v.box,e.box))<landSize(v.box)-.01?' ('+t.part+')':''}{e.estimated?' · '+t.estimateShort:''}</span>}
        {hasFamily&&(v.known||showUnknown)&&<span>{v.known?t.noMatch:t.unknown}</span>}</>}
    </span>;
  };
  const canBrowse=allowCompare&&(bed?others.length>0:free.length>1);
  return <div className="bed-choice" ref={line} tabIndex={-1}>
    <div className="bc-current" role="status">
      {!crop.custom&&<span aria-hidden="true"><VeggieStamp id={vid} size={31}/></span>}
      <strong>{crop.name}{bed&&<>　<span>→</span>　{bed.name}</>}</strong>
      {undo&&undo.after===rid&&<button type="button" className="bc-link" onClick={revert}>{t.undoBed}</button>}
    </div>
    {bed&&explain(selected,true)}
    {!bed&&tip&&!expanded&&<div className="bc-tip"><div><b>{free.length===1?t.free:t.candidate} · {tip.r.name}</b>{explain(tip,true)}</div>
      <button type="button" className="bc-use" onClick={()=>pick(tip.r.id)}>{t.useBed.replace('{bed}',()=>tip.r.name)}</button>
    </div>}
    {!bed&&!free.length&&<p className="journal-help">{t.noFree}</p>}
    {canBrowse&&<button type="button" className="bc-link bc-toggle" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{bed?t.compareBeds:tip?t.compareAll:t.pickFree}</button>}
    {canBrowse&&expanded&&<div className="bc-fold">
      <div className="journal-help">{t.pick}</div>
      <LandMap labels farm={farm} rows={rows} current={current} target={rows.indexOf(selected)}
        onPick={i=>{if(!rows[i].growing&&rows[i].r.id!==rid)pick(rows[i].r.id);}}
        selectable={v=>!v.growing&&v.r.id!==rid}/>
      {hasFamily&&<p className="journal-help">{known.length?t.basis:t.unknown}</p>}
      {others.map(v=><button className="bc-option" type="button" key={v.r.id} onClick={()=>pick(v.r.id)}>
        <span><strong>{v.r.name}</strong>　{bedArea(landSize(v.box))}{explain(v,known.length>0)}</span><span aria-hidden="true">›</span>
      </button>)}
    </div>}
  </div>;
}

function landYear(y){return LAND_TEXT.yearLabel.replace('{y}',y);}
function bedCoverage(box,area){return area<landSize(box)-.01?LAND_TEXT.part:LAND_TEXT.full;}
function SpotCrop({entry}){
  const e=entry;
  return <>{e.crop&&VM[e.vid]&&!VM[e.vid].custom&&<span aria-hidden="true"><VeggieStamp id={e.vid} size={26}/></span>}
    <b>{e.name||historyEventTitle(e)}</b></>;
}
// Only name a crop in the three-year summary if it touched the common patch.
function spotRotation(index,bed,record){
  const vid=extractVid(record);
  if(!VM[vid]?.family)return null;
  const {hits,level}=landOverlap(index,bed,vid,record);
  if(!level)return null;
  const names=[new Set(),new Set()],clips=[];
  let estimated=false;
  function add(h,i){names[i].add(h.e.name||VM[h.e.vid]?.name);estimated=estimated||h.e.estimated;}
  for(const a of hits[1]){
    if(level==='danger'){
      for(const b of hits[2]){
        const common=landClip(a.clip,b.clip);
        if(common){clips.push(common);add(a,0);add(b,1);}
      }
    }else{clips.push(a.clip);add(a,0);}
  }
  return {clips,level,estimated,years:names.map((set,i)=>set.size?landYear(index.year-1-i)+' '+[...set].join(' / '):'').filter(Boolean)};
}
function SpotRotation({index,box,rotation}){
  const t=LAND_TEXT,area=landArea(rotation.clips);
  return <span className="spot-rotation">
    <span className="spot-shape"><PatchDrawing box={box} clips={rotation.clips}/><span>{bedCoverage(box,area)} · {bedArea(area)}</span></span>
    <span><b>{rotation.level==='danger'?t.three:t.two}</b>
      {rotation.years.map(line=><span key={line}>{line}</span>)}
      {rotation.estimated&&<span>{t.estimate}</span>}
    </span>
  </span>;
}
function PreviousHere({index,bed,open,overview,record}){
  if(!bed)return null;
  const t=LAND_TEXT,box=landBox(bed,index.cell);
  if(!box)return null;
  const rotation=overview&&spotRotation(index,bed,record);
  const past=index.events.filter(e=>e.year<index.year&&!e.shared&&landClip(box,e.box));
  const e=past.find(e=>e.crop)||past[0];
  if(!e&&!rotation&&!(overview&&index.events.some(v=>landClip(box,v.box)||v.shared)))return null;
  let content=t.history;
  if(rotation)content=<SpotRotation index={index} box={box} rotation={rotation}/>;
  else if(e){
    const group=past.filter(v=>v.year===e.year&&v.crop===e.crop);
    const first=group.filter(v=>e.crop?v.vid===e.vid:v.id===e.id);
    const area=landArea(first.map(v=>landClip(box,v.box)));
    content=<><span>{e.year===index.year-1?t.prior:t.then.replace('{y}',e.year)}</span>
      <span className="spot-crop"><SpotCrop entry={e}/>{area<landSize(box)-.01&&<span>({t.part})</span>}
      {group.length>first.length&&<span>{t.plus}</span>}
      {first.some(v=>v.estimated)&&<span>({t.estimateShort})</span>}</span></>;
  }
  return <button type="button" className={'ux-here land-history-link'+(rotation?' ux-rotation':'')} onClick={e=>{e.stopPropagation();open(bed.id);}} aria-haspopup="dialog" title={t.history}>
    {content}<i aria-hidden="true">›</i>
  </button>;
}
function PlacementEvidence({index,bed,vid}){
  const t=LAND_TEXT,box=landBox(bed,index.cell),{hits}=landOverlap(index,bed,vid);
  const known=index.events.some(e=>e.family&&e.year>=index.year-2&&landClip(e.box,box));
  const last=known&&index.events.find(e=>e.crop&&e.year<index.year&&landClip(box,e.box));
  return hits.some(row=>row.length)?<div className="land-note"><b>{t.same}</b>{hits.map((row,j)=>{
    if(!row.length)return null;
    const clips=row.map(h=>h.clip),area=landArea(clips);
    return <div key={j} className="spot-evidence">
      <PatchDrawing box={box} clips={clips}/>
      <span>{landYear(index.year-j)}　{Array.from(new Set(row.map(h=>h.e.name))).join(' / ')}<br/>{bedCoverage(box,area)} · {bedArea(area)}{row.some(h=>h.e.estimated)&&' · '+t.estimateShort}</span>
    </div>;
  })}</div>:<p className="land-note">{last&&<>{t.lastHere.replace("{y}",last.year).replace("{crop}",()=>last.name)}{landSize(landClip(box,last.box))<landSize(box)-.01?" ("+t.part+")":""}<br/></>}{known?t.noMatch:t.unknown}</p>;
}

function landBedList(index,beds){
  const rows=Object.values(beds).map((r,i)=>({r,box:landBox(r,index.cell),number:i+1,title:r.name}));
  const used=new Set(rows.map(v=>landKey(v.box)));
  for(const e of index.events){
    if(!e.box||used.has(landKey(e.box)))continue;
    used.add(landKey(e.box));
    rows.push({box:e.box,number:rows.length+1,title:[e.year,e.place||e.name||LAND_TEXT.former].join(' · ')});
  }
  return rows;
}
function LandMap({farm,rows,target,onPick,places=[],current={},selectable,labels=false}){
  const size=plotSize(farm),sel=rows[target];
  const assignments=new Map(places.map((v,i)=>[v.rid,i]));
  return <div className="land-map bt-diagram">
    <svg aria-hidden="true" viewBox={'0 0 '+size.width+' '+size.height}>
      <PlotPaper farm={farm}/>
      {rows.filter(v=>v.r).map(({box:a,r},i)=>{
        const existing=extractVid(current[r.id]);
        const w=a.r-a.l,h=a.b-a.t,marked=assignments.has(r.id),dim=Math.min(Math.min(w,h)*.86,Math.max(size.width,size.height)*.16);
        const clickable=onPick&&(!selectable||selectable(rows[i],marked));
        const font=labels&&!existing?Math.min(Math.max(size.width,size.height)*.068,h*.63,w*.86/Math.max(1,Array.from(r.name||'').length)):0;
        return <g key={r.id} data-bed={r.id} style={{cursor:clickable?'pointer':'default'}} onClick={()=>clickable&&onPick(i)}>
          <rect x={a.l} y={a.t} width={w} height={h} fill={marked?'#b6caaa':'#cca77e'} stroke={marked?'#244739':'#8f6947'} strokeWidth={marked?2:1} vectorEffect="non-scaling-stroke"/>
          {font>Math.max(size.width,size.height)*.034&&<text x={a.l+w/2} y={a.t+h/2} fill="#283927" textAnchor="middle" dominantBaseline="central" style={{fontSize:font,pointerEvents:"none"}}>{r.name}</text>}
          {(marked||existing&&VM[existing]&&!VM[existing].custom)&&<VegetableImage id={marked?places[assignments.get(r.id)].vid:existing} size={dim} x={a.l+(w-dim)/2} y={a.t+(h-dim)/2}/>}
        </g>;
      })}
      {sel&&<rect x={sel.box.l} y={sel.box.t} width={sel.box.r-sel.box.l} height={sel.box.b-sel.box.t}
        fill="#355b46" fillOpacity=".75" stroke="#163929" strokeWidth="2.5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
    </svg>
  </div>;
}
function PatchDrawing({box,clips}){
  const id=React.useId().replace(/:/g,'');
  const w=box.r-box.l,h=box.b-box.t;
  return <svg className="land-patch" aria-hidden="true" viewBox={'0 0 '+w+' '+h}>
    <defs><pattern id={'lines'+id} width={Math.max(w,h)/24} height={Math.max(w,h)/24} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="100%" height="100%" fill="#c6d8bc"/><path d={'M0 0 V'+Math.max(w,h)} stroke="#244739" strokeWidth={Math.max(w,h)/36}/></pattern></defs>
    <rect width={w} height={h} fill="#f0e3d1" stroke="#836447" vectorEffect="non-scaling-stroke"/>
    {clips.map((b,i)=><rect key={i} x={b.l-box.l} y={b.t-box.t} width={b.r-b.l} height={b.b-b.t} fill={'url(#lines'+id+')'}/>)}
  </svg>;
}
function LandHistory({farm,index,beds,current,initial,candidate,archive,onBack}){
  const t=LAND_TEXT;
  const rows=useMemo(()=>landBedList(index,beds),[index,beds]);
  const [pos,setPos]=useState(()=>Math.max(0,rows.findIndex(v=>archive?!v.r:v.r?.id===initial)));
  const [filter,setFilter]=useState('all'),[limit,show]=useState(18);
  const [mapOpen,setMapOpen]=useState(!initial);
  const pick=n=>{setPos(n);show(18);setMapOpen(false);};
  const target=rows[pos],box=target?.box;
  const suggested=candidate&&target?.r?.id===initial;
  const rotation=target?.r&&spotRotation(index,target.r,current[target.r.id]);
  const list=index.events.filter(e=>(filter==='all'||filter===(e.crop?'crops':'soil'))&&(e.shared||landClip(box,e.box)));
  return <BedPanel kind="land" title={target?target.title+' · '+t.history:t.history} farm={farm} year={index.year} size={plotSize(farm)} onBack={onBack}>
    <div className="land-layout ux-detail">
      <div className="land-side">
        {!!rows.length&&<>
          <button type="button" className="ux-map-toggle" aria-expanded={mapOpen} onClick={()=>setMapOpen(v=>!v)}>{t.mapPick}</button>
          <div className={'ux-map'+(mapOpen?' is-open':'')}>
            <label>{t.pick}<select value={pos} onChange={e=>{setPos(+e.target.value);show(18);}}>
              {rows.map((v,i)=><option key={i} value={i}>{v.r?'':t.former+' · '}{v.title}</option>)}
            </select></label>
            <LandMap farm={farm} rows={rows} target={pos} onPick={pick}/>
          </div>
          {filter!=='soil'&&rotation&&<div className="land-overlap"><SpotRotation index={index} box={box} rotation={rotation}/></div>}
          {filter!=='soil'&&suggested&&<div className="spot-plan"><strong>{t.candidate} · {VM[candidate]?.name}</strong><PlacementEvidence index={index} bed={target.r} vid={candidate}/></div>}
        </>}
      </div>
      <div>
        <div className="land-filters">{['all','crops','soil'].map(k=><button key={k} type="button" aria-pressed={filter===k} onClick={()=>{setFilter(k);show(18);}}>{t[k]}</button>)}</div>
        {!list.length&&<p className="land-pad">{t.empty}</p>}
        {list.slice(0,limit).map((e,i)=>{
          const clip=landClip(box,e.box);
          return <Fragment key={e.id+'-'+i}>
            {(!i||e.year!==list[i-1].year)&&<h3 className="land-year">{landYear(e.year)}</h3>}
            <div className={clip?"land-entry":"land-entry ux-whole"}>
              <div><small>{entryDate(e)}{e.shared||!e.place||e.place===target?.title?'':' · '+e.place}</small>
                <div className="spot-crop"><SpotCrop entry={e}/></div>
                {!e.crop&&e.name&&<small>{WORK_TYPES[e.kind]}</small>}
                {e.shared&&!e.amount&&<small>{t.whole}</small>}
                {e.amount&&<div>{e.shared?t.total:t.amount}　{e.amount}</div>}
                {e.note&&<p>{e.note}</p>}
                {e.estimated&&<small>{t.estimate}</small>}
              </div>
              {clip&&<div className="land-portion"><PatchDrawing box={box} clips={[clip]}/><small title={t.portion}>{bedCoverage(box,landSize(clip))}<br/>{bedArea(landSize(clip))}</small></div>}
            </div>
          </Fragment>;
        })}
        {list.length>limit&&<button type="button" className="land-pad" onClick={()=>show(limit+18)}>{t.more} ({list.length-limit})</button>}
        <p className="land-note">{rows.length>0&&t.legend} {index.unknown.length>0&&t.uncertain} {filter!=='soil'&&rotation&&t.disclaimer}</p>
      </div>
    </div>
  </BedPanel>;
}

function Placement({farm,index,beds,current,draft,onBack,onPlant,onLand}){
  const t=LAND_TEXT;
  const free=useMemo(()=>Object.values(beds).filter(b=>!extractVid(current[b.id])),[beds,current]);
  const [selected,select]=useState(draft.selected||[]);
  const [proposal,setProposal]=useState(draft.proposal||null);
  const [search,searchFor]=useState('');
  const choiceRefs=useRef({});
  const heading=useRef(null);
  const available=useMemo(()=>seasonalVegetables(VEGGIES,new Date().getMonth()+1).filter(v=>v.family&&cropMatches(v,search)),[search]);
  const hasData=proposal&&free.some(r=>index.events.some(e=>e.family&&e.year>=index.year-2&&landClip(e.box,landBox(r,index.cell))));
  function change(next){setProposal(next);requestAnimationFrame(()=>{const el=heading.current;if(el){el.closest('dialog').scrollTop=0;el.focus({preventScroll:true});}});}
  function suggest(){change(landPlan(index,free,selected).map(({vid,rid})=>({vid,rid})));}
  function toggle(vid){select(selected.includes(vid)?selected.filter(v=>v!==vid):selected.concat(vid));}
  function swap(i,rid){
    const old=proposal[i].rid;
    setProposal(proposal.map((v,j)=>j===i?{...v,rid}:v.rid===rid?{...v,rid:old}:v));
  }
  const full=selected.length>=free.length;
  const mapRows=proposal?landBedList({...index,events:[]},beds):[];
  function showChoice(i){
    const node=choiceRefs.current[mapRows[i].r.id];
    if(node){node.focus({preventScroll:true});node.scrollIntoView({block:'nearest'});}
  }
  return <BedPanel kind="land" title={t.land} farm={farm} year={index.year} size={plotSize(farm)} onBack={onBack}>
    <div className={'land-layout'+(proposal?' bc-results':'')}>
      <div className="land-side">
        <h3 tabIndex={-1} ref={heading} className="bc-multi-title">{proposal?(free.some(r=>index.previous.has(r.id))?UX.candidates:t.emptyCount).replace('{n}',free.length):t.choose}</h3>
        {proposal?<><LandMap farm={farm} rows={mapRows} places={proposal} current={current} selectable={(row,marked)=>marked} onPick={showChoice}/>
          {proposal.length>1&&<p className="land-note bc-tipline">{t.mapHint}</p>}
          <details className="bc-info"><summary>{t.how}</summary>
            {free.some(b=>index.previous.has(b.id))&&<p className="land-note">{UX.priority}</p>}
            {hasData&&free.length>1&&<p className="land-note">{t.why}</p>}
            {free.length>1&&<p className="land-note">{t.swap}</p>}
            <p className="land-note">{t.advice}</p></details></>:<>
          <p className="land-note">{t.limit}</p><p className="land-note">{t.basis}</p></>}
      </div>
      {!proposal?<div>
        <label className="land-search"><input type="search" aria-label={t.find} placeholder={t.find} value={search} onChange={e=>searchFor(e.target.value)}/></label>
        <div className="land-options" key={search}>{available.map(v=><button type="button" key={v.id} aria-label={v.name} aria-pressed={selected.includes(v.id)} disabled={full&&!selected.includes(v.id)} onClick={()=>toggle(v.id)}>
          <VeggieStamp id={v.id} size={34}/><span>{selected.includes(v.id)?'✓ ':''}{v.name}</span>
        </button>)}{!available.length&&<p>{t.notFound}</p>}</div>
        <div className="land-selected" role="status"><b>{t.selected}　{selected.length} / {free.length}</b>
          {selected.length>0&&<div>{selected.map(id=><button key={id} type="button" onClick={()=>toggle(id)}>{VM[id].name} ×</button>)}</div>}
          {full&&<small>{t.max}</small>}
        </div>
        <button type="button" className="bt-main" disabled={!selected.length} onClick={suggest}>{t.go}</button>
      </div>:<div>
        {draft.saved&&<p className="land-note" role="status">✓ {VM[draft.saved]?.name}　{t.saved}</p>}
        {(!hasData||free.length===1)&&<p className="land-note">{free.length===1?t.only:t.noData}</p>}
        {proposal.map(({vid,rid},i)=>{
          const bed=beds[rid];

          return <div key={vid} ref={el=>{choiceRefs.current[rid]=el;}} tabIndex={-1} role="group" aria-label={VM[vid].name+" · "+bed.name} className="land-choice">
            <div className="land-choice-head"><VeggieStamp id={vid} size={32}/><strong>{VM[vid].name}</strong></div>
            <select aria-label={VM[vid].name+' · '+t.change} value={rid} disabled={free.length===1} onChange={e=>swap(i,e.target.value)}>
              {free.map(r=><option key={r.id} value={r.id}>{r.name}　{bedArea(landSize(landBox(r,index.cell)))}</option>)}
            </select>

            {winterLabel(index,rid)&&<p className="land-note">{winterLabel(index,rid)}</p>}
            {proposal.length>1&&i===0&&<small>{UX.combined}</small>}
            <PlacementEvidence index={index} bed={bed} vid={vid}/>
            <div className="bc-actions"><button type="button" aria-haspopup="dialog" className="spot-link" aria-label={VM[vid].name+' · '+bed.name+' · '+t.seePast} onClick={()=>onLand(rid,vid)}>{t.seePast}</button>
            <button type="button" className="land-record" onClick={()=>onPlant({selected,proposal},vid,rid)}>{t.plant}　›</button></div>
          </div>;
        })}
        <div className="land-filters"><button type="button" onClick={()=>change(null)}>{t.back}</button><button type="button" onClick={suggest}>{t.reset}</button></div>
      </div>}
    </div>
  </BedPanel>;
}

function FarmMap({ writing,recordRevision,commitRidges,farms, plantings, setPlantings, ridges, setRidges, snapshots, setSnapshots, soil, setSoil, onAddFarm, onDeleteFarm, onRenameFarm, onExport, onImport, onShowFaq, onUpdateFarm, onRestoreImport, onUndo, canUndo, saveError, uiScale, onChangeUiScale, initialFarmId, onActiveFarmChange }) {
  const cy = new Date().getFullYear();
  const [fid, setFid]       = useState(farms.some(function(f){return f.id===initialFarmId;})?initialFarmId:(farms[0]?farms[0].id:""));
  useEffect(function(){if(!farms.some(function(f){return f.id===fid;}))setFid(farms[0]?farms[0].id:"");},[farms,fid]);
  useEffect(function(){if(onActiveFarmChange)onActiveFarmChange(fid);},[fid]);
  const [year, setYear]     = useState(cy);
  const [selRid, setSelRid] = useState(null);
  const [previewRid,setPreviewRid]=useState(null);
  const [viewportWidth,setViewportWidth]=useState(window.innerWidth);
  useEffect(function(){function resize(){setViewportWidth(window.innerWidth);}window.addEventListener("resize",resize);return function(){window.removeEventListener("resize",resize);};},[]);
  const ledgerDesktop=viewportWidth/(uiScale||1)>800;
  function selectLedgerRidge(rid){setPreviewRid(rid);setTab("overview");setSelRid(rid);}
  const [tab, setTab]       = useState("plant");
  const [s1, setS1]         = useState(null);
  const [hov, setHov]       = useState(null);
  const [zoom, setZoom]     = useState(1);
  const [mapZoom, setMapZoom] = useState(1.0); /* 地図表示倍率 */
  const [isPressing, setIsPressing] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const [printSnap, setPrintSnap] = useState(null); /* null=通常印刷, snap=変遷印刷 */
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mainTab, setMainTab] = useState("map"); /* "map" | "history" */
  const [editMode,setEditMode]=useState(false);
  const [workDraft,setWorkDraft]=useState(null);
  const [historyView,setHistoryView]=useState("records");
    useEffect(function(){setShowRidgePicker(false);setLandView(null);setPlacement(null);setEditMode(false);setSelRid(null);setWorkDraft(null);setS1(null);setHov(null);setMapZoom(1);setToast(null);clearTimeout(toastTimer.current);},[fid,year]);
  useEffect(()=>setHistoryView("records"),[fid]);
  const [editFarm,setEditFarm]=useState(false);
  const [editBed,setEditBed]=useState(false);

  const [toast, setToast] = useState(null); /* {msg, undo} */
  const toastTimer = useRef(null);
  useEffect(function(){return function(){clearTimeout(toastTimer.current);};},[]);

  function showToast(msg, undoFn, extra){
    clearTimeout(toastTimer.current);

    setToast({msg:msg, undo:undoFn||null, extra:extra||null});
    if (!undoFn) toastTimer.current = setTimeout(function(){ setToast(null); }, 7000);
  }
  const [showGuide, setShowGuide] = useState(false);
  function closeGuide(){
    setShowGuide(false);
    try { localStorage.setItem("hatakebo_guideSeen", "1"); } catch(e){}
  }
  const [sharedMonth, setSharedMonth] = useState(null);
  const [sharedDay,   setSharedDay]   = useState(null);
  const [showRidgePicker, setShowRidgePicker] = useState(false);
  const [lastAddedRid, setLastAddedRid]     = useState(null); /* 新規追加畝のガイド用 */
  const [pickerVid,   setPickerVid]         = useState(null); /* 畝ピッカーで先行選択した野菜 */
  const [pickerRidgeW, setPickerRidgeW]     = useState(null); /* 畝幅（グリッド単位、nullは自動） */
  const [pickerOri,   setPickerOri]   = useState("H");
  const [pickerA,     setPickerA]     = useState(1);
  const [pickerStart, setPickerStart] = useState(1);
  const [pickerEnd,   setPickerEnd]   = useState(1);
  const isTouchDevice = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const [lastBackup, setLastBackup] = useState(function(){ try { return localStorage.getItem("hatakebo_lastBackup"); } catch(e){ return null; } });
  const totalRidgeCount = Object.values(ridges).reduce(function(s,v){ return s+Object.keys(v||{}).length; }, 0);
  const showBackupNudge = totalRidgeCount >= 3 && (function(){
    if (!lastBackup) return true;
    var daysSince = (Date.now() - new Date(lastBackup).getTime()) / 86400000;
    return daysSince >= 30;
  })();

  const rawFarm = farms.find(function(f){ return f.id===fid; }) || farms[0];
  const farm = geometryAt(rawFarm,year);
  const farmRidges = bedsAt(ridges[fid],year);
  const farmPlant  = (plantings[fid]&&plantings[fid][year]) || {};

  const timeline=useMemo(()=>landTimeline(rawFarm,ridges[fid]||{},plantings[fid]||{}),[rawFarm,fid,ridges,plantings]);
  const land=useMemo(()=>landIndex(rawFarm,ridges[fid]||{},timeline,soil[fid],year),[rawFarm,fid,ridges,timeline,soil,year]);
  const [landView,setLandView]=useState(null);
  const [placement,setPlacement]=useState(null);
  const freeBedCount=Object.values(farmRidges).filter(b=>!extractVid(farmPlant[b.id])).length;
  const availableForPlan=freeBedCount>0;
  function idleLabel(id){
    return winterLabel(land,id)||(gp(id)?.past?.length||land.finished.has(id)?UX.finished:UX.plant);
  }
  function continueCrop(id){
    const old=land.previous.get(id);
    if(!old||extractVid(farmPlant[id]))return;
    sp(id,old.vid,year,null,null,UX.continued,false,true);
    closeSheet();
  }
  function finishProposal(entry){
    if(!placement)return;
    const chosen=placement.proposal.find(item=>item.vid===entry.vid)||placement.proposal.find(item=>item.vid===workDraft.suggestedVid);
    const rest=placement.proposal.filter(item=>item!==chosen).map(item=>item.rid===entry.rid&&chosen?{...item,rid:chosen.rid}:item);
    setPlacement(rest.length&&entry.year===year?{selected:rest.map(item=>item.vid),proposal:rest,saved:entry.vid}:null);
  }
  function openWork(rid,kind){closeSheet();setWorkDraft({rid:rid||null,kind:kind||"fertilizer",year});}
  function saveWork({historyOnly,...entry}){
    if(workDraft?.suggestedVid){if(entry.kind==="plant")finishProposal(entry);else setPlacement(null);}
    if(entry.kind==="plant"){
      sp(entry.rid,entry.vid,entry.year,entry.month,entry.day,[entry.amount?"量："+entry.amount:"",entry.note].filter(Boolean).join("\n"),historyOnly);
    }else{
      var journal=(rawFarm.journal||[]).filter(e=>e.id!==entry.id).concat(entry);
      onUpdateFarm(Object.assign({},rawFarm,{journal}));
      showToast((entry.place||"畑全体")+"に「"+(entry.name||WORK_TYPES[entry.kind]||"作業")+"」を"+(workDraft&&workDraft.id?"訂正しました":"記録しました"),function(){});
    }
    setWorkDraft(null);
  }
  function removeWork(entry){
    if(entry.source==="crop"){
      if(removePlantingEntry(plantings,fid,entry)===plantings)return;
      // A deleted bed may have left a historical mirror in the old soil array.
      // Remove just its matching copy when the user explicitly deletes this crop.
      const old=ridges[fid]?.[entry.rid];
      if(old?.deletedFrom&&soil[fid]?.length){
        const original=landBox(entry.geometry||geometryAt(old,entry.year),1);
        const i=original?soil[fid].findIndex(r=>r.vid===entry.vid&&Number(r.year)===entry.year&&landKey(landBox(r,1))===landKey(original)):-1;
        if(i>=0)setSoil(prev=>({...prev,[fid]:prev[fid].filter((_,j)=>j!==i)}));
      }
      setPlantings(current=>removePlantingEntry(current,fid,entry));
    }else{
      onUpdateFarm(Object.assign({},rawFarm,{journal:(rawFarm.journal||[]).filter(e=>e.id!==entry.id)}));
    }
    showToast("記録を削除しました",function(){});
  }
  function preserveLayout(note){
    var snap={id:"snap_"+Date.now()+"_"+Math.random().toString(36).slice(2,7),ts:Date.now(),year,note,automatic:true,farm:Object.fromEntries(["id","name"].concat(FARM_GEOMETRY).map(k=>[k,farm[k]])),ridges:JSON.parse(JSON.stringify(farmRidges)),plantings:JSON.parse(JSON.stringify(farmPlant))};
    setSnapshots(p=>({...p,[fid]:[snap].concat(p[fid]||[])}));
  }

  function gp(rid){ var rec=farmPlant[rid];return typeof rec==="string"?{vid:rec}:rec||null; }

  function splitBed(rid){
    var r=farmRidges[rid];if(!r||r.gl*(farm.cellCm||100)<60){alert("長さ60cm以上の畝で使えます");return;}
    if(!confirm("畝を長さ方向に半分ずつの2区画に分けます。両方に元の作付け履歴を引き継ぎます。分けた後に各区画の野菜を変更してください。"))return;
    var oldR=ridges,oldP=plantings,id="ridge_"+Date.now(),delta=r.gl/4;
    preserveLayout("畝を2区画に分ける前の図");
    var a={...r,gl:r.gl/2,name:r.name+" A"},b={...r,id,gl:r.gl/2,name:r.name+" B",addedFrom:year};delete b.versions;
    if(r.orientation==="H"){a.gx-=delta;b.gx+=delta;}else{a.gy-=delta;b.gy+=delta;}
    setRidges(p=>({...p,[fid]:{...p[fid],[rid]:geometryVersion(p[fid][rid],a,year,BED_GEOMETRY),[id]:{...b,parentRid:rid}}}));
    setPlantings(p=>{var fd={...p[fid]};Object.keys(fd).forEach(y=>{if(Number(y)>=year&&fd[y][rid])fd[y]={...fd[y],[id]:JSON.parse(JSON.stringify(fd[y][rid]))};});return {...p,[fid]:fd};});
    closeSheet();showToast("2区画に分けました",function(){setRidges(oldR);setPlantings(oldP);});
  }
  function sp(rid, vid, plantYear, month, day, note,historyOnly=false,continued=false){
    const yr = plantYear || year;
    var before=plantings;var recordedBed=bedsAt(ridges[fid],yr)[rid];showToast(historyOnly?UX.savedHistory:(recordedBed?recordedBed.name:"畝")+"に"+(VM[vid]?VM[vid].name:"野菜")+"を記録しました",function(){setPlantings(before);});
    setPlantings(function(prev){
      const fd=prev[fid]||{}, fy=fd[yr]||{};
      var bed=bedsAt(ridges[fid],yr)[rid];
      var incoming={vid,...(continued?{continued:true}:{}),month:month||null,day:day||null,note:note||"",place:bed&&bed.name,geometry:bed&&Object.fromEntries(BED_GEOMETRY.map(k=>[k,bed[k]]))};
      return {...prev,[fid]:{...fd,[yr]:{...fy,[rid]:appendPlanting(fy[rid],incoming,historyOnly)}}};
    });
  }

  function cp(rid){
    var now=new Date(),end={id:"work_"+Date.now()+"_"+Math.random().toString(36).slice(2,7),kind:"end",rid,year,month:year===now.getFullYear()?now.getMonth()+1:null,day:year===now.getFullYear()?now.getDate():null,place:farmRidges[rid].name,name:(VM[extractVid(farmPlant[rid])]||{}).name||"",createdAt:Date.now()};
    onUpdateFarm({...rawFarm,journal:(rawFarm.journal||[]).concat(end)});
    var before=plantings;showToast("栽培を終了しました。履歴は残っています",function(){setPlantings(before);});
    setPlantings(function(prev){
      const fd=prev[fid]||{}, fy=Object.assign({},fd[year]||{});
      var old=fy[rid],rec=typeof old==="string"?{vid:old}:old;
      var previous=rec?{...rec}:null;if(previous)delete previous.past;
      fy[rid]={vid:null,past:((rec&&rec.past)||[]).concat(rec&&rec.vid?[previous]:[])};
      return Object.assign({},prev,{[fid]:Object.assign({},fd,{[year]:fy})});
    });
  }

  function gh(rid){
    const fd=plantings[fid]||{};
    return Object.entries(fd).flatMap(function(e){var rec=e[1][rid];if(!rec)return [];if(typeof rec==="string")rec={vid:rec};return (rec.past||[]).concat(Number(e[0])!==year&&rec.vid?[rec]:[]).filter(r=>r.vid).map(function(r,i){return {year:Number(e[0]),veggieId:r.vid,month:r.month,day:r.day,key:e[0]+"-"+i};});}).sort((a,b)=>b.year-a.year||(b.month||0)-(a.month||0)||(b.day||0)-(a.day||0));
  }


  function clampPt(pt){
    return { x: Math.max(0, Math.min(farm.cols, pt.x)), y: Math.max(0, Math.min(farm.rows, pt.y)) };
  }
  function undoNewRidge(id) {
    setRidges(function(prev){var fd=Object.assign({},prev[fid]||{});delete fd[id];return Object.assign({},prev,{[fid]:fd});});
    setPlantings(function(prev){var f=Object.assign({},prev[fid]||{});if(f[year]){var y=Object.assign({},f[year]);delete y[id];f[year]=y;}return Object.assign({},prev,{[fid]:f});});
    setSelRid(function(current){return current===id?null:current;});
  }
  function ridgeOnInactiveCell(nr){
    /* 畝のbboxが非活性マス（grid=false）と重なる場合はtrue */
    var bb = ridgeBBox(nr);
    var c1=Math.floor(bb.xa), c2=Math.ceil(bb.xb);
    var r1=Math.floor(bb.ya), r2=Math.ceil(bb.yb);
    for(var r=r1;r<r2;r++){
      for(var c=c1;c<c2;c++){
        if(farm.grid[r]&&farm.grid[r][c]===false) return true;
        if(!farm.grid[r]||farm.grid[r][c]===undefined) return true;
      }
    }
    return false;
  }
  function handleFieldTap(pt){
    if(!editMode)return;
    pt = clampPt(pt);
    if (!s1) { setS1(pt); return; }
    const dx=Math.abs(pt.x-s1.x), dy=Math.abs(pt.y-s1.y);
    const dist=Math.sqrt(dx*dx+dy*dy);
    if (dist < 0.25) { setS1(null); setHov(null); return; }
    const orientation = dx >= dy ? "H" : "V";
    const gx=(s1.x+pt.x)/2, gy=(s1.y+pt.y)/2;
    const gl=Math.max(orientation==="H"?dx:dy, 0.5);
    const id="ridge_"+Date.now();
    const n=Object.keys(farmRidges).length+1;
    const defaultRW = 60/(farm.cellCm||100);
    const nr={id:id,gx:gx,gy:gy,gl:gl,orientation:orientation,name:n+"番畝",addedFrom:year,ridgeW:defaultRW};
    var placementError=ridgePlacementError(farm,nr,farmRidges);
    if(placementError){ showToast(placementError); setS1(null); setHov(null); return; }
    setRidges(function(prev){
      const fd=prev[fid]||{};
      return Object.assign({},prev,{[fid]:Object.assign({},fd,{[id]:nr})});
    });
    setS1(null); setHov(null);
    setSelRid(id); setTab("plant");
    showToast("✓ 畝を引きました",function(){undoNewRidge(id);});
  }

  /* ── グリッド選択ピッカー ── */
  function openRidgePicker() {
    setEditMode(true);
    setPickerOri('H');
    setPickerA(Math.ceil(farm.rows / 2));
    setPickerStart(1);
    setPickerEnd(farm.cols);
    setPickerVid(null);
    setPickerRidgeW(60/(farm.cellCm||100));
    setShowRidgePicker(true);
    closeSheet();
    setS1(null); setHov(null);
  }
  function pickerToRidge() {
    var isH = pickerOri === 'H';
    var sc = pickerStart - 1; /* 0-indexed */
    var ec = pickerEnd;       /* 0-indexed exclusive */
    if (isH) return { orientation:'H', gx:(sc+ec)/2, gy:pickerA-1+0.5, gl:ec-sc };
    return            { orientation:'V', gx:pickerA-1+0.5, gy:(sc+ec)/2, gl:ec-sc };
  }
  /* ── ② となりにもう1本（平行畝を複製） ── */
  function addAdjacentRidge(srcId) {
    var src = (ridges[fid]||{})[srcId];
    if (!src) return;
    var rw = src.ridgeW || RWIDTH;
    var gap = 40 / (farm.cellCm||100); /* 新しく追加する畝は通路40cm */
    var offset = rw + gap;
    var maxPerp = src.orientation === "H" ? farm.rows : farm.cols;

    /* +方向 → だめなら −方向 */
    var candidates = [offset, -offset];
    var nr = null;
    for (var i = 0; i < candidates.length; i++) {
      var perp = (src.orientation === "H" ? src.gy : src.gx) + candidates[i];
      if (perp - rw/2 < 0 || perp + rw/2 > maxPerp) continue;
      var cand = src.orientation === "H"
        ? { orientation:"H", gx:src.gx, gy:perp, gl:src.gl }
        : { orientation:"V", gx:perp, gy:src.gy, gl:src.gl };
      if (ridgeOnInactiveCell(Object.assign({ridgeW:rw}, cand))) continue;
      /* 既存のアクティブ畝と重ならないか */
      var overlaps = Object.values(farmRidges).some(function(r){
        return ridgesOverlap(Object.assign({ridgeW:rw}, cand), r);
      });
      if (overlaps) continue;
      nr = cand;
      break;
    }
    if (!nr) { showToast("⚠ となりに引く場所がありません"); return; }

    var id = 'ridge_' + Date.now();
    var n = Object.keys(farmRidges).length + 1;
    var srcVid = extractVid(plantings[fid] && plantings[fid][year] && plantings[fid][year][srcId]);
    setRidges(function(prev){
      var fd = prev[fid] || {};
      return Object.assign({}, prev, {[fid]: Object.assign({}, fd, {[id]: Object.assign({}, nr, {id:id, name:n+'番畝', addedFrom:year, ridgeW:rw})})});
    });
    if (srcVid) sp(id, srcVid, year, null, null);
    showToast("✓ となりに畝を引きました", function(){
      setRidges(function(prev){
        var fd=Object.assign({},prev[fid]||{}); delete fd[id];
        return Object.assign({},prev,{[fid]:fd});
      });
      if (srcVid) setPlantings(function(prev){
        var f=Object.assign({},prev[fid]||{});
        if(f[year]){ var y=Object.assign({},f[year]); delete y[id]; f[year]=y; }
        return Object.assign({},prev,{[fid]:f});
      });
    }, { label:"となりにもう1本", fn:function(){ addAdjacentRidge(id); } });
  }

  /* ── ③ おまかせ一括畝引き ── */
  async function bulkCreateRidges(n, ori, lengthM, pathCm, edgeCm, individual) {
    var rw = pickerRidgeW || 60/(farm.cellCm||100);
    var plan = individual?(readShape(farm,ori,Math.round(rw*(farm.cellCm||100)),individual)?.plan||[]):plannedRidges(farm,ori,rw,n,lengthM,pathCm,edgeCm);
    if(Object.keys(farmRidges).length||plan.length!==n || plan.some(function(r){return !!ridgePlacementError(farm,r,farmRidges);})) return BED_TEXT.bounds;
    var newIds = [];
    var created = {};
    var count = 0;
    for (var i = 0; i < n; i++) {
      var cand = plan[i];
      if (!individual&&ridgeOnInactiveCell(cand)) return BED_TEXT.bounds;
      var id = 'ridge_' + Date.now() + '_' + i;
      while(ridges[fid]?.[id]||created[id])id+="_";
      created[id] = Object.assign({}, cand, {id:id, name:(Object.keys(farmRidges).length + count + 1)+'番畝', addedFrom:year, ridgeW:rw});
      newIds.push(id);
      count++;
    }
    if (newIds.length === 0) { showToast("⚠ 畝を引ける場所がありません"); return; }
    const error=await commitRidges({...ridges,[fid]:{...ridges[fid],...created}});
    if(error)return error;
    setShowRidgePicker(false);
    setPickerVid(null);
    showToast("✓ "+newIds.length+"本の畝を引きました", function(){
      setRidges(function(prev){
        var fd = Object.assign({}, prev[fid] || {});
        newIds.forEach(function(id){ delete fd[id]; });
        return Object.assign({}, prev, {[fid]: fd});
      });
    });
  }

  function confirmRidgePicker() {
    var nr = pickerToRidge();
    nr.ridgeW=pickerRidgeW || 60/(farm.cellCm||100);
    if (nr.gl < 0.5) return;
    var placementError=ridgePlacementError(farm,nr,farmRidges);
    if (placementError) {showToast(placementError);return;}
    var id = 'ridge_' + Date.now();
    var n = Object.keys(farmRidges).length + 1;
    setRidges(function(prev){
      var fd = prev[fid] || {};
      var ridgeW = pickerRidgeW || (farm.cellCm ? (60 / farm.cellCm) : RWIDTH);
      return Object.assign({}, prev, {[fid]: Object.assign({}, fd, {[id]: Object.assign({}, nr, {id:id, name:n+'番畝', addedFrom:year, ridgeW:ridgeW})})});
    });
    if (pickerVid) {
      /* 野菜を先行選択していた場合はそのまま植付記録まで設定 */
      sp(id, pickerVid, year, null, null);
      setShowRidgePicker(false);
      setPickerVid(null);
      showToast("✓ "+(VM[pickerVid]?VM[pickerVid].name+"の":"")+"畝を引きました", function(){
        setRidges(function(prev){
          const fd=Object.assign({},prev[fid]||{}); delete fd[id];
          return Object.assign({},prev,{[fid]:fd});
        });
        setPlantings(function(prev){
          const f=Object.assign({},prev[fid]||{});
          if(f[year]){ const y=Object.assign({},f[year]); delete y[id]; f[year]=y; }
          return Object.assign({},prev,{[fid]:f});
        });
      }, { label:"となりにもう1本", fn:function(){ addAdjacentRidge(id); } });
    } else {
      /* 未選択の場合は従来通りシートを開く */
      setShowRidgePicker(false);
      setSelRid(id); setTab("plant");
      showToast("✓ 畝を引きました",function(){undoNewRidge(id);});
    }
  }
  var pickerRidgePreview = showRidgePicker ? pickerToRidge() : null;
  var pickerInvalid = pickerRidgePreview ? ridgePlacementError(farm,Object.assign({},pickerRidgePreview,{ridgeW:pickerRidgeW||60/(farm.cellCm||100)}),farmRidges) : "";

  function renameRidge(rid, name){
    preserveLayout("畝の名前を変更する前の図");
    setRidges(function(prev){
      const fd=prev[fid]||{};
      const r=fd[rid];
      if (!r) return prev;
      return Object.assign({},prev,{[fid]:Object.assign({},fd,{[rid]:geometryVersion(r,{...geometryAt(r,year),name:name||r.name},year,BED_GEOMETRY)})});
    });
  }

  function delRidge(rid){
    preserveLayout("畝を削除する前の図");
    const ridge = farmRidges[rid];
    if (ridge) {
      /* plantings履歴をsoilに転記 */
      const allPls = plantings[fid] || {};
      const recs = [];
      Object.keys(allPls).forEach(function(yr){
        var rec=allPls[yr]&&allPls[yr][rid];var list=typeof rec==="string"?[{vid:rec}]:rec?[rec].concat(rec.past||[]):[];
        list.filter(r=>r.vid).forEach(function(r){var at=r.geometry||geometryAt(ridges[fid][rid],Number(yr));recs.push({gx:at.gx,gy:at.gy,gl:at.gl,ridgeW:at.ridgeW,orientation:at.orientation,year:parseInt(yr),vid:r.vid});});
      });
      if (recs.length > 0) setSoil(function(prev){
        return Object.assign({},prev,{[fid]:(prev[fid]||[]).concat(recs)});
      });
      /* 物理削除せずdeletedFromをマーク（過去年の表示を維持） */
      const ridgeBefore = ridge; /* deletedFrom なしの状態 */
      const recCount = recs.length;
      setRidges(function(prev){
        const fd=Object.assign({},prev[fid]||{});
        fd[rid]=Object.assign({},fd[rid],{deletedFrom:year});
        return Object.assign({},prev,{[fid]:fd});
      });
      showToast("「"+ridge.name+"」を削除しました", function(){
        /* deletedFrom を外して復元 */
        setRidges(function(prev){
          const fd=Object.assign({},prev[fid]||{});
          fd[rid]=ridgeBefore;
          return Object.assign({},prev,{[fid]:fd});
        });
        /* 転記した soil レコードを末尾から取り除く */
        if (recCount > 0) setSoil(function(prev){
          const arr = (prev[fid]||[]).slice(0, -recCount);
          return Object.assign({},prev,{[fid]:arr});
        });
      });
    }
    setSelRid(null);
  }

  function closeSheet(){ setSelRid(null); setTab("plant"); }

  function saveSnapshot(note) {
    if(hasSavedLayout){if(saveError)setSnapshots(prev=>({...prev}));return;}
    const snap = {
      id: "snap_"+Date.now(),
      ts: Date.now(),
      year: year,
      note: note || "",
      farm: Object.fromEntries(["id","name"].concat(FARM_GEOMETRY).map(k=>[k,farm[k]])),
      ridges: JSON.parse(JSON.stringify(farmRidges)),
      plantings: JSON.parse(JSON.stringify(farmPlant))
    };
    setSnapshots(function(prev){
      const fd = prev[fid] || [];
      return Object.assign({}, prev, {[fid]: [snap].concat(fd)});
    });
    showToast(HISTORY_LABELS.savedNotice,function(){});
  }

  /* 保存済みの図と現在の状態が同じかどうか判定 */
  const hasSavedLayout = (function(){
    var snaps = snapshots[fid] || [];
    return snaps.some(function(last){
    if (Number(last.year) !== Number(year)) return false;
    if (!last.farm || last.farm.name !== farm.name) return false;
    if(!last.farm||JSON.stringify(FARM_GEOMETRY.map(k=>last.farm[k]))!==JSON.stringify(FARM_GEOMETRY.map(k=>farm[k])))return false;
    /* 畝の比較（id・位置・方向・名前） */
    var curRidgeIds = Object.keys(farmRidges).sort();
    var lastRidgeIds = Object.keys(last.ridges || {}).sort();
    if (JSON.stringify(curRidgeIds) !== JSON.stringify(lastRidgeIds)) return false;
    for (var i=0; i<curRidgeIds.length; i++) {
      var rid = curRidgeIds[i];
      var cr = farmRidges[rid], lr = last.ridges[rid];
      if (!lr) return false;
      if (cr.gx!==lr.gx||cr.gy!==lr.gy||cr.gl!==lr.gl||cr.ridgeW!==lr.ridgeW||cr.orientation!==lr.orientation||cr.name!==lr.name) return false;
    }
    /* Include notes and past crops; a changed record must be retainable too. */
    function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==="object")return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]));return value;}
    return JSON.stringify(stable(farmPlant))===JSON.stringify(stable(last.plantings||{}));
    });
  })();

  function delSnapshot(sid) {
    setSnapshots(function(prev){
      const fd = (prev[fid] || []).filter(function(s){ return s.id !== sid; });
      return Object.assign({}, prev, {[fid]: fd});
    });
  }

  const ridgeCount = Object.keys(farmRidges).length;
  const plantedN   = Object.values(farmRidges).filter(function(r){ return extractVid(farmPlant[r.id]); }).length;
  const selRidgeObj = selRid ? farmRidges[selRid] : null;
  const previewRidge=farmRidges[previewRid]||Object.values(farmRidges)[0]||null;
  const previewPlant=previewRidge?gp(previewRidge.id):null;
  const previewVeg=previewPlant&&VM[previewPlant.vid];

  const [menuOpen, setMenuOpen] = useState(false);
  const [renamingFarm, setRenamingFarm] = useState(false);
  const [renameVal, setRenameVal] = useState("");

  /* ── ボトムバーの高さ（畝モード時は高くなる） ── */
  const bottomBarRef=useRef(null),[bottomBarH,setBottomBarH]=useState(80);
  useEffect(()=>{const el=bottomBarRef.current;if(!el)return;const measure=()=>setBottomBarH(el.offsetHeight);measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect();},[]);

  return (
    <div className={"notebook-page ledger-app"+(ledgerDesktop?"":" ledger-compact")+(viewportWidth/(uiScale||1)<350?" ledger-tight":"")+(viewportWidth/(uiScale||1)<260?" ledger-narrow":"")} style={{minHeight:"100vh",fontFamily:SERIF,color:C.ink,userSelect:"none"}}
      onClick={function(){ closeSheet(); if(s1){setS1(null);setHov(null);} setMenuOpen(false); }}>

      {/* ══ ヘッダー（シンプル） ══ */}
      <div className="ledger-header" style={{position:"sticky",top:0,background:C.paper2,zIndex:20,borderBottom:"2px solid "+C.ink}}>
        <header className="ledger-brand"><div className="ledger-brand-copy"><div className="ledger-logo"><BrandMark/></div></div><LanguageSwitch/></header>

        {/* 畑タブ行 */}
        <div className="ledger-farms" style={{display:"flex",alignItems:"stretch",overflowX:"auto",borderBottom:"1px solid "+C.inkLine}}>
          {farms.map(function(f){
            const active=fid===f.id;
            return (
              <button key={f.id}
                onClick={function(e){e.stopPropagation();setFid(f.id);closeSheet();setS1(null);setHov(null);setConfirmDelete(false);setMenuOpen(false);}}
                style={{background:active?C.paper:"transparent",border:"none",borderRight:"1px solid "+C.inkLine,cursor:"pointer",padding:"11px 20px",fontSize:14,fontFamily:SERIF,color:active?C.ink:C.inkFaint,letterSpacing:1,flexShrink:0,fontWeight:active?"bold":"normal",boxShadow:active?"inset 0 -2px 0 "+C.ink:"none"}}>
                {f.name}
              </button>
            );
          })}
          <button onClick={function(e){e.stopPropagation();onAddFarm();}}
            style={{background:"none",border:"none",cursor:"pointer",fontSize:14,color:C.indigo,fontFamily:SERIF,padding:"11px 16px",flexShrink:0,marginLeft:"auto",letterSpacing:1}}>
            ＋ 畑を追加
          </button>
        </div>

        {/* 年ナビ + メニュー */}
        <div className="ledger-navrow" style={{display:"flex",alignItems:"center",padding:"10px 16px",gap:12}}>

          {/* マップ／変遷 セグメント */}
          <div className="ledger-navtabs" style={{display:"flex",border:"1px solid "+C.inkLine,borderRadius:3,overflow:"hidden",flexShrink:0}}>
            {[{id:"map",label:"畑のようす"},{id:"history",label:"これまでの記録"}].map(function(t){
              const active=mainTab===t.id;
              return (
                <button key={t.id} aria-current={active?"page":undefined}
                  onClick={function(e){e.stopPropagation();setMainTab(t.id);closeSheet();setS1(null);setHov(null);}}
                  style={{padding:"12px 16px",border:"none",background:active?C.ink:"transparent",color:active?C.paper:C.inkFaint,fontSize:14,cursor:"pointer",fontFamily:SERIF,letterSpacing:1,fontWeight:active?"bold":"normal"}}>
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* 年ナビ */}
          {<div className="ledger-yearnav" aria-label="表示する年">
            <div><button className="year-arrow" aria-label="前の年" onClick={function(e){e.stopPropagation();setYear(y=>y-1);}}>‹</button></div>
            <div><button className="year-number" aria-label={year===cy?String(year):"今年に戻る"} title="今年に戻る" onClick={function(e){e.stopPropagation();setYear(cy);}}>{year}年</button></div>
            <div><button className="year-arrow" aria-label="次の年" onClick={function(e){e.stopPropagation();setYear(y=>y+1);}}>›</button></div>
          </div>}

          {/* … メニュー */}
          <div className="ledger-menu-wrap">
            <button className="ledger-menu-button" aria-label="メニュー" title="メニュー" aria-haspopup="dialog" aria-expanded={menuOpen} onClick={function(e){e.stopPropagation();setMenuOpen(function(v){return !v;});closeSheet();}}>
              <svg viewBox="0 0 28 28" aria-hidden="true" focusable="false"><path d="M3 6h22M3 14h22M3 22h22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            </button>
            {menuOpen && (
              <ScrollableMenu onClose={function(){setMenuOpen(false);}} scale={uiScale}>
                {canUndo&&<button onClick={function(){onUndo();setToast(null);setMenuOpen(false);}} style={{padding:14,fontSize:16,width:"100%"}}>直前の操作を戻す</button>}
                <button onClick={function(e){e.stopPropagation();onShowFaq();setMenuOpen(false);}}
                  style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"12px 16px",border:"none",background:"transparent",cursor:"pointer",fontSize:14,color:C.ink,borderBottom:"1px solid "+C.inkLine,textAlign:"left"}}>
                  <span>❓</span> よくある質問
                </button>
                
                <div style={{padding:"12px 16px",borderBottom:"1px solid "+C.inkLine}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                    <span>🔍</span>
                    <span style={{fontSize:14,color:C.ink}}>文字の大きさ</span>
                  </div>
                  <div style={{display:"flex",gap:5}}>
                    {[{v:1.0,l:"標準"},{v:1.2,l:"大きめ"}].map(function(o){
                      var sel = Math.abs((uiScale||1.0)-o.v)<0.01;
                      return (
                        <button key={o.v} aria-pressed={sel}
                          onClick={function(e){e.stopPropagation();onChangeUiScale(o.v);}}
                          style={{flex:1,padding:"9px 0",border:"2px solid "+(sel?C.ink:C.inkLine),
                            background:sel?C.ink:"transparent",color:sel?C.paper:C.inkFaint,
                            minWidth:0,minHeight:44,overflowWrap:"anywhere",fontSize:o.v===1?15:17,cursor:"pointer",fontFamily:SERIF}}>
                          {o.l}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button onClick={function(e){e.stopPropagation();setRenameVal(farm.name);setRenamingFarm(true);setMenuOpen(false);}}
                  style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"12px 16px",border:"none",background:"transparent",cursor:"pointer",fontSize:14,color:C.ink,borderBottom:"1px solid "+C.inkLine,textAlign:"left"}}>
                  <span>✎</span> 畑名を変更
                </button>
                <button onClick={function(e){e.stopPropagation();setShowPrint(true);setPrintSnap(null);setMenuOpen(false);}}
                  style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"12px 16px",border:"none",background:"transparent",cursor:"pointer",fontSize:14,color:C.ink,borderBottom:"1px solid "+C.inkLine,textAlign:"left"}}>
                  <span>🖨</span> 印刷する
                </button>
                <button onClick={function(e){e.stopPropagation();showToast(UX.download+" · "+onExport());setLastBackup(localDate());setMenuOpen(false);}}
                  style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"12px 16px",border:"none",background:showBackupNudge?"#fffbe6":"transparent",cursor:"pointer",fontSize:14,color:showBackupNudge?"#7a5800":C.ink,borderBottom:"1px solid "+C.inkLine,textAlign:"left",fontWeight:showBackupNudge?"bold":"normal"}}>
                  <span>💾</span>
                  <span style={{flex:1}}>{UX.backup}</span>
                  {showBackupNudge && <span aria-hidden="true" style={{fontSize:14,background:"#d4a800",color:"#28210b",padding:"2px 6px",borderRadius:10}}>推奨</span>}
                </button>
                <details style={{borderBottom:"1px solid "+C.inkLine}}><summary style={{padding:"12px 16px",minHeight:44,fontSize:14,cursor:"pointer"}}>記録の引き継ぎ・復元</summary>
                <label style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"12px 16px",cursor:"pointer",fontSize:14,color:C.ink,borderBottom:"1px solid "+C.inkLine}}>
                  <span>📂</span> {UX.restore}
                  <input type="file" accept=".json" onChange={function(e){e.stopPropagation();onImport(e);setMenuOpen(false);}} style={{display:"none"}}/>
                </label>
                <button onClick={onRestoreImport} style={{padding:14,fontSize:14,width:"100%"}}>読込前の記録に戻す</button></details>
                <button onClick={function(e){e.stopPropagation();setConfirmDelete(function(v){return !v;});setMenuOpen(false);closeSheet();}}
                  style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"12px 16px",border:"none",background:"transparent",cursor:"pointer",fontSize:14,color:C.red,textAlign:"left"}}>
                  <span>🗑</span> この畑を削除
                </button>
              </ScrollableMenu>
            )}
          </div>
        </div>

        {/* バックアップ催促バナー */}
        {showBackupNudge && (
          <div className="ledger-backup" onClick={function(e){e.stopPropagation();}} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 14px",background:"#fffbe6",borderTop:"1px solid #d4a800",borderBottom:"1px solid #d4a800"}}>
            <span style={{fontSize:16,flexShrink:0}}>💾</span>
            <span style={{flex:1,fontSize:14,color:"#7a5800",fontFamily:HAND,letterSpacing:0.5,lineHeight:1.7}}>
              記録の控えを、ファイルで手元に残せます
            </span>
            <button onClick={function(e){e.stopPropagation();showToast(UX.download+" · "+onExport());setLastBackup(localDate());}}
              style={{padding:"5px 12px",border:"1px solid #d4a800",background:"#d4a800",color:"#28210b",fontSize:14,cursor:"pointer",fontFamily:SERIF,letterSpacing:1,flexShrink:0,whiteSpace:"normal",flexWrap:"wrap"}}>
              {UX.backup}
            </button>
          </div>
        )}

        {/* 削除確認バー */}
        {confirmDelete && farm && (
          <div onClick={function(e){e.stopPropagation();}} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 16px",background:C.redPale,borderTop:"1px solid "+C.red}}>
            <span style={{flex:1,fontSize:14,color:C.red,fontFamily:HAND}}>「{farm.name}」と、この畑の記録を削除しますか？ 大切な記録は先にバックアップしてください。</span>
            <button onClick={function(e){e.stopPropagation();setConfirmDelete(false);}} style={{padding:"6px 14px",border:"1px solid "+C.inkBorder,background:"transparent",fontSize:14,cursor:"pointer",fontFamily:SERIF,color:C.inkFaint}}>やめる</button>
            <button onClick={function(e){e.stopPropagation();const rem=farms.filter(function(f){return f.id!==fid;});onDeleteFarm(fid);setConfirmDelete(false);if(rem.length>0)setFid(rem[0].id);}}
              style={{padding:"6px 14px",border:"1px solid "+C.red,background:C.red,color:"#fff",fontSize:14,cursor:"pointer",fontFamily:SERIF}}>削除する</button>
          </div>
        )}

        {/* 畑名変更バー */}
        {renamingFarm && farm && (
          <div onClick={function(e){e.stopPropagation();}} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 16px",background:C.indigoPale,borderTop:"1px solid "+C.indigo}}>
            <input value={renameVal} onChange={function(e){setRenameVal(e.target.value);}} autoFocus
              style={{flex:1,padding:"6px 10px",border:"1px solid "+C.indigo,background:C.paper,fontSize:14,fontFamily:SERIF,letterSpacing:1,outline:"none"}}/>
            <button onClick={function(e){e.stopPropagation();setRenamingFarm(false);}}
              style={{padding:"6px 12px",border:"1px solid "+C.inkBorder,background:"transparent",fontSize:14,cursor:"pointer",fontFamily:SERIF,color:C.inkFaint}}>やめる</button>
            <button onClick={function(e){e.stopPropagation();if(!renameVal.trim())return;onRenameFarm(fid,renameVal.trim());setRenamingFarm(false);}}
              style={{padding:"6px 12px",border:"1px solid "+C.indigo,background:C.indigo,color:C.paper,fontSize:14,cursor:"pointer",fontFamily:SERIF}}>変更</button>
          </div>
        )}
      </div>

      {/* ══ コンテンツエリア ══ */}
      <div className="ledger-paper-section">
      <div className="ledger-title"><small>{mainTab==="map"?"畑の名前":"これまでの記録"}</small><h1>{farm.name}</h1></div>
      {editMode&&<div className="journal-mode" onClick={e=>e.stopPropagation()}>畑を編集しています。畝を押すと寸法を変更できます。変更前の図は自動で残ります。</div>}
      {year!==cy&&mainTab==="map"&&<div className="journal-mode">{year}年の配置を表示しています。<button onClick={e=>{e.stopPropagation();setYear(cy);}}>今年に戻る</button></div>}
      <div className="ledger-content" style={{padding:"20px 16px",paddingBottom:(bottomBarH+24)+"px",overflowX:"auto",touchAction:(s1||isPressing)?"none":"auto"}} onClick={function(e){e.stopPropagation();}}>

        {/* ── マップビュー ── */}
        {farm && mainTab === "map" && (
          <div className="ledger-spread" style={{display:"inline-block",minWidth:"fit-content"}}>
            <div className="ledger-map">

            {/* フィールドヘッダー */}
            <div className="ledger-maphead" style={{marginBottom:8,display:"flex",alignItems:"center",gap:10}}>
              <span>畑の見取り図</span>
              <span>幅 {Number((farm.cols*(farm.cellCm||100)/100).toFixed(2))}m × 奥行き {Number((farm.rows*(farm.cellCm||100)/100).toFixed(2))}m</span>
              <span>{areaText(farm.grid,farm.cellCm||100)}</span>
              <span>{document.documentElement.lang==="sw"?"Matuta: "+ridgeCount:document.documentElement.lang==="pl"?"Grządki: "+ridgeCount:document.documentElement.lang==="id"?ridgeCount+" bedengan":document.documentElement.lang==="en"?ridgeCount+" beds":UX.beds.replace("{n}",ridgeCount)}</span>
            </div>

            {/* SVGフィールド + ズームコントロール */}
            {(function(){
              var isLarge = farm.rows * farm.cols > 80;
              var ZOOM_STEPS = [0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 4.0];
              var zIdx = ZOOM_STEPS.findIndex(function(s){ return Math.abs(s-mapZoom)<0.01; });
              if (zIdx < 0) zIdx = 2;
              return (
                <div>
                  {isLarge && (
                    <div className="ledger-mapzoom" style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:6,marginBottom:6}}>
                      <span style={{fontSize:14,color:C.inkFaint,fontFamily:HAND,letterSpacing:1}}>表示倍率</span>
                      <button
                        onClick={function(e){e.stopPropagation();if(zIdx>0){var nz=ZOOM_STEPS[zIdx-1];setMapZoom(nz);}}}
                        disabled={zIdx<=0}
                        style={{width:44,height:44,border:"1px solid "+C.inkBorder,background:C.paper2,fontSize:16,cursor:zIdx>0?"pointer":"default",color:zIdx>0?C.ink:C.inkLine,display:"flex",alignItems:"center",justifyContent:"center"}}>－</button>
                      <span style={{fontSize:14,fontFamily:SERIF,minWidth:36,textAlign:"center",color:C.ink}}>{Math.round(mapZoom*100)}%</span>
                      <button
                        onClick={function(e){e.stopPropagation();if(zIdx<ZOOM_STEPS.length-1){var nz=ZOOM_STEPS[zIdx+1];setMapZoom(nz);}}}
                        disabled={zIdx>=ZOOM_STEPS.length-1}
                        style={{width:44,height:44,border:"1px solid "+C.inkBorder,background:C.paper2,fontSize:16,cursor:zIdx<ZOOM_STEPS.length-1?"pointer":"default",color:zIdx<ZOOM_STEPS.length-1?C.ink:C.inkLine,display:"flex",alignItems:"center",justifyContent:"center"}}>＋</button>
                      {mapZoom!==1.0&&<button
                        onClick={function(e){e.stopPropagation();setMapZoom(1.0);}}
                        style={{padding:"4px 8px",border:"1px solid "+C.inkBorder,background:"transparent",fontSize:14,cursor:"pointer",fontFamily:HAND,color:C.inkFaint}}>全体</button>}
                    </div>
                  )}
                  <div className="ledger-fieldbox" style={{border:"2px solid "+C.ink,boxShadow:"4px 4px 0 "+C.inkLine,
                    overflowX:"auto",overflowY:"auto",maxWidth:"100%",
                    maxHeight:isLarge?(typeof window!=="undefined"?Math.min(window.innerHeight*0.55,400)+"px":"380px"):"none",
                    position:"relative"}}>
              <FarmField
                farm={farm} farmRidges={farmRidges} farmPlant={farmPlant} editable={editMode}
                s1={s1} hov={hov} zoom={zoom} mapZoom={mapZoom}
                soil={soil} fid={fid} year={year}
                onLongPressStart={function(pt){ if(editMode){setS1(clampPt(pt)); closeSheet();} }}
                onTap={handleFieldTap}
                onMove={function(pt){ if(s1) setHov(clampPt(pt)); }}
                onZoomChange={setZoom}
                onPressChange={setIsPressing}
                onRidgeTap={function(rid){ if(!s1)selectLedgerRidge(rid); }}
                selRid={selRid||(ledgerDesktop&&previewRidge?previewRidge.id:null)}
              />
                  </div>
                </div>
              );
            })()}



            {/* 畝が0のヒント */}
            {ridgeCount===0 && !s1 && (
              <div style={{marginTop:16,padding:"20px 16px",border:"2px dashed "+C.inkLine,background:C.paper2,textAlign:"center"}}>
                <div style={{fontSize:28,marginBottom:8}}>🌱</div>
                <div style={{fontSize:14,fontFamily:SERIF,letterSpacing:2,color:C.ink,marginBottom:6}}>まだ畝がありません</div>
                  <div>
                    <div style={{fontSize:14,color:C.inkFaint,fontFamily:HAND,letterSpacing:1,lineHeight:2,marginBottom:14}}>
                      まずは畝1本から始められます。<br/>大きさや位置は、あとから直せます。
                    </div>
                    <p style={{fontSize:14,color:C.inkFaint}}>下の「畝を作る」からどうぞ。肥料などは畝を作る前でも記録できます。</p>
                  </div>
                {editMode&&!isTouchDevice&&<div style={{marginTop:10,fontSize:14,color:C.inkFaint}}>編集中は、畑の上でドラッグして作ることもできます。</div>}
              </div>
            )}

            {/* 畝一覧 */}
            {ridgeCount > 0 && (
              <div className="ledger-list" style={{marginTop:20,maxWidth:500}}>
                <div className="land-head"><SectionTitle>畝一覧</SectionTitle>
                  {!editMode&&availableForPlan&&<button type="button" className="land-link land-plan-link" aria-label={LAND_TEXT.open} onClick={()=>setPlacement({})}><span className="bc-count">{(Object.keys(farmRidges).some(id=>land.previous.has(id))?UX.candidates:LAND_TEXT.emptyCount).replace("{n}",freeBedCount)}</span><b>{LAND_TEXT.open}</b></button>}
                </div>
                {Object.values(farmRidges).map(function(ridge){
                  const pl=gp(ridge.id);
                  const vg=VM[extractVid(pl)]||null;
                  const warn=checkRot(fid,ridge.id,year,plantings,soil,farmRidges,land);
                  const isSel=selRid===ridge.id;
                  return (
                    <button key={ridge.id} aria-label={ridge.name+" "+(vg?vg.name:idleLabel(ridge.id))+(warn?" "+(warn==="danger"?LAND_TEXT.repeat3:LAND_TEXT.repeat2):"")} aria-pressed={ledgerDesktop?previewRidge&&previewRidge.id===ridge.id:isSel}
                      onClick={function(e){e.stopPropagation();selectLedgerRidge(ridge.id);}}
                      style={{display:"flex",alignItems:"center",gap:12,padding:"11px 10px",marginBottom:4,cursor:"pointer",background:isSel?C.indigoPale:C.paper2,border:"1px solid "+(isSel?C.indigo:C.inkLine),borderRadius:3,transition:"all .1s"}}>
                      <div style={{width:42,height:42,border:"2px solid "+(vg?C.inkLine:C.indigo),background:vg?C.paper:C.indigoPale,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,borderRadius:2}}>
                        {vg ? <VeggieStamp id={vg.id} size={32}/> : <span style={{fontSize:20,color:C.indigo,fontWeight:"bold"}}>＋</span>}
                      </div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:14,letterSpacing:1,color:isSel?C.indigo:C.ink}}>{ridge.name}</div>
                        {vg ? (
                          <div style={{fontSize:14,color:C.indigo,fontFamily:HAND,marginTop:2}}><span className="ux-word">{vg.name}</span> <span className="ux-word">{vg.family}</span> <span className="ux-word">{pl.continued?UX.continued:pl.month?(document.documentElement.lang!=="ja"?" · "+"植付"+" "+cropDate(null,pl.month,pl.day):"　"+pl.month+"月植付"):""}</span></div>
                        ) : (
                          <div style={{fontSize:14,color:C.indigo,fontFamily:SERIF,marginTop:3,fontWeight:"bold",letterSpacing:1}}>
                            {idleLabel(ridge.id)}
                          </div>
                        )}
                      </div>
                      {warn && (
                        <div className="spot-tag">{warn==="danger"?LAND_TEXT.repeat3:LAND_TEXT.repeat2}</div>
                      )}
                      <span style={{fontSize:20,color:C.inkFaint,flexShrink:0}}>›</span>
                    </button>
                  );
                })}
              </div>
            )}
            </div>
            <aside className="ledger-aside" aria-label="選んだ畝の記録" aria-live="polite">
              {previewRidge?<Fragment><small>{previewRidge.name}の記録</small><h2>{previewVeg?previewVeg.name:idleLabel(previewRidge.id)}</h2>{previewVeg&&<VeggieStamp id={previewVeg.id} size={88}/>}
                <dl><div><dt>植えた日</dt><dd>{previewPlant&&previewPlant.month?cropDate(null,previewPlant.month,previewPlant.day):"未記入"}</dd></div><div><dt>畝の幅</dt><dd>{Number(((previewRidge.ridgeW||RWIDTH)*(farm.cellCm||100)).toFixed(1))}cm</dd></div><div><dt>畝の長さ</dt><dd>{Number((previewRidge.gl*(farm.cellCm||100)/100).toFixed(2))}m</dd></div></dl>
                <button onClick={function(){setSelRid(previewRidge.id);setTab("plant");}}>野菜・記録を開く</button><p>畝や畝一覧を押すと、ここに記録が表示されます。</p>
              </Fragment>:<Fragment><h2>最初の畝を作る</h2><p>「畝を引く」から、向き・幅・位置を選べます。</p><button onClick={openRidgePicker}>＋ 畝を作る</button></Fragment>}
            </aside>
          </div>
        )}

        <HistoryStyle/>
        {farm && mainTab === "history" && <HistoryView key={fid} land={land} active={farmRidges} onLand={rid=>setLandView({initial:rid,archive:!rid})} allBeds={ridges[fid]||{}} entries={timeline} year={year} view={historyView} onView={setHistoryView} snapshots={snapshots[fid]||[]} farm={farm} small={viewportWidth/(uiScale||1)<700} onEdit={setWorkDraft} onRemove={removeWork} onPrint={snap=>{setPrintSnap(snap);setShowPrint(true);}} onRemoveSnapshot={sid=>{delSnapshot(sid);showToast(HISTORY_LABELS.deletedLayout,function(){});}}/>}
      </div>

      </div>
      <div ref={bottomBarRef} className="ledger-bottom" onClick={e=>e.stopPropagation()}>
        {toast && !writing && !showRidgePicker && !workDraft && !editFarm && !editBed && !selRid && <div className="action-notice">
          <span role="status">{saveError&&toast.undo?"この端末に保存できていません。バックアップで記録を残してください。":toast.msg}</span>
          <button aria-label="通知を閉じる" onClick={()=>setToast(null)}>×</button>
          {toast.undo&&canUndo&&<button onClick={()=>{onUndo();setToast(null);clearTimeout(toastTimer.current);}}>もとに戻す</button>}
          {toast.extra&&<button onClick={()=>{var fn=toast.extra.fn;setToast(null);clearTimeout(toastTimer.current);fn();}}>{toast.extra.label}</button>}
        </div>}
        <div className="journal-toolbar">
          {mainTab==="map"&&editMode?<><button className="journal-primary" onClick={openRidgePicker}>＋ 畝を作る</button><button onClick={()=>setEditFarm(true)}>畑の形・目印</button><button onClick={()=>{setEditMode(false);setS1(null);setHov(null);}}>編集を終える</button></>:<>
          {mainTab==="map"&&ridgeCount===0&&<button className="journal-primary" aria-label="＋ 畝を作る" onClick={openRidgePicker}>{viewportWidth/uiScale<350?UX.make:"＋ 畝を作る"}</button>}
          <button aria-label="＋ 作業を記録" className={mainTab==="map"&&ridgeCount===0?"":"journal-primary"} onClick={()=>openWork(null)}>{viewportWidth/uiScale<350&&ridgeCount===0?UX.log:"＋ 作業を記録"}</button>
          {mainTab==="map"&&<button aria-label="畑を編集" onClick={()=>{closeSheet();setEditMode(true);}}>{viewportWidth/uiScale<350&&ridgeCount===0?UX.edit:"畑を編集"}</button>}
          </>}
          <GardenProgress entries={timeline} layoutKey={mainTab+"-"+editMode+"-"+ridgeCount} scale={uiScale}/>
        </div>
      </div>

      {editFarm&&<FarmEdit farm={farm} beds={farmRidges} onSave={function(f){var old=rawFarm;preserveLayout("畑の形・目印を変更する前の図");onUpdateFarm(geometryVersion(rawFarm,f,year,FARM_GEOMETRY));setEditFarm(false);showToast("畑を更新しました",function(){onUpdateFarm(old);});}} onClose={function(){setEditFarm(false);}}/>}
      {editBed&&selRidgeObj&&<BedEdit farm={farm} ridge={selRidgeObj} beds={farmRidges} onSave={function(next){var old=selRidgeObj;preserveLayout("畝の寸法・位置を変更する前の図");setRidges(function(p){return {...p,[fid]:{...p[fid],[old.id]:geometryVersion(p[fid][old.id],next,year,BED_GEOMETRY)}};});setEditBed(false);showToast("畝を更新しました",function(){setRidges(function(p){return {...p,[fid]:{...p[fid],[old.id]:old}};});});}} onClose={function(){setEditBed(false);}}/>}
      <div className="ledger-status" style={{color:saveError?C.red:C.inkFaint}}><div>{saveError&&<div role="status">この端末に保存できていません</div>}<OfflineNotice/></div><button className="faq-link" onClick={function(e){e.stopPropagation();onShowFaq();}}>よくある質問</button></div>
      {/* 畝ボトムシート */}

      {showGuide && <WelcomeGuide onClose={closeGuide} isTouchDevice={isTouchDevice}/>}

      <BedToolStyle/>
      {landView&&<LandHistory farm={farm} index={land} beds={farmRidges} current={farmPlant} initial={landView.initial} archive={landView.archive} candidate={landView.candidate} onBack={()=>setLandView(null)}/>}
      {placement&&!workDraft&&availableForPlan&&<Placement farm={farm} index={land} beds={farmRidges} current={farmPlant} draft={placement} onLand={(initial,candidate)=>setLandView({initial,candidate})}
        onBack={()=>setPlacement(null)} onPlant={(next,vid,rid)=>{setPlacement(next);setWorkDraft({year,kind:"plant",suggestedVid:vid,rid});}}/>}
      {showRidgePicker && farm && (
        <RidgePicker key={fid+":"+year} recordRevision={recordRevision} eligible={!s1&&!editBed&&!editFarm&&!Object.values(ridges[fid]||{}).some(r=>r.addedFrom>year)}
          farm={farm} farmRidges={farmRidges} year={year}
          pickerOri={pickerOri} setPickerOri={setPickerOri}
          pickerA={pickerA} setPickerA={setPickerA}
          pickerStart={pickerStart} setPickerStart={setPickerStart}
          pickerEnd={pickerEnd} setPickerEnd={setPickerEnd}
          pickerVid={pickerVid} setPickerVid={setPickerVid}
          pickerRidgeW={pickerRidgeW} setPickerRidgeW={setPickerRidgeW}
          isInvalid={pickerInvalid}
          onBulkConfirm={bulkCreateRidges}
          onConfirm={confirmRidgePicker}
          onCancel={function(){ setShowRidgePicker(false); setPickerVid(null); setPickerRidgeW(null); }}
        />
      )}

      {workDraft&&<WorkForm multiple={farms.length>1} index={land} timeline={timeline} legacy={soil[fid]} byYear={plantings[fid]} onLand={(initial,candidate)=>setLandView({initial,candidate})}
        onPlan={(next,vid,rid)=>{setPlacement(next);setWorkDraft({...workDraft,kind:"plant",suggestedVid:vid,rid});}} farm={rawFarm} beds={ridges[fid]||{}} initial={workDraft} onSave={saveWork} onClose={()=>setWorkDraft(null)} onSaveLayout={saveSnapshot} canSaveLayout={!hasSavedLayout||saveError} layoutSaveError={saveError} writing={writing} layoutSaveLabel={year===cy?HISTORY_LABELS.save:HISTORY_LABELS.pastSave.replace("{year}",year)}/> }
      {selRid && selRidgeObj && (
        <RidgeSheet idle={idleLabel(selRid)} onContinue={()=>continueCrop(selRid)} key={selRid} land={land}
          editable={editMode} entries={timeline.filter(e=>entryAtBed(e,selRid,ridges[fid]||{}))} onRecord={kind=>openWork(selRid,kind)} onEditEntry={e=>{closeSheet();setWorkDraft(e);}} onRemoveEntry={removeWork}
          ridge={selRidgeObj} year={year} farmId={fid} cellCm={farm&&farm.cellCm} plantings={plantings}
          soil={soil} farmRidges={farmRidges}
          planting={gp(selRid)} history={gh(selRid)}
          onLand={()=>setLandView({initial:selRid})}
          tab={tab} onTabChange={setTab}
          initMonth={sharedMonth} initDay={sharedDay}
          onEdit={function(){setEditBed(true);}} onSplit={function(){splitBed(selRid);}}
          onRename={function(n){ renameRidge(selRid,n); }}
          onSelect={function(vid,plantYear,month,day){
            sp(selRid,vid,plantYear,month,day);
            setSharedMonth(month||null); setSharedDay(day||null);
            closeSheet();
          }}
          onClear={function(){ cp(selRid); closeSheet(); }}
          onDelete={function(){ delRidge(selRid); }}
          onClose={closeSheet}
        />
      )}

      {showPrint && farm && (
        <PrintModal farm={farm} year={year} farms={farms} plantings={plantings} ridges={ridges}
          soil={soil}
          snapOverride={printSnap}
          onClose={function(){ setShowPrint(false); setPrintSnap(null); }}/>
      )}
    </div>
  );
}


/* ══════════════════════════════════════
   よくある質問
══════════════════════════════════════ */
const FAQ_DATA = [
  {
    "cat": "畑の準備をする",
    "items": [
      {
        "q": "初めて使います。畑はどのように登録すればよいですか？",
        "a": [
          "まずは畑の幅と奥行きを選びましょう。最初から細部まで合わせなくても、登録した後に大きさや形を直せます。新しく登録する畑は、各辺50cm〜15m、25cm刻みで設定できます。",
          "四角くない畑は、畑全体が収まる幅と奥行きを選び、使わない場所のマスを外して形を近づけてください。木や物置がある場所も外せます。",
          "畑がいくつかある場合は、画面上部の「畑を追加」から別々に登録できます。「家の裏」「貸し農園」など、分かりやすい名前を付けておくと便利です。"
        ]
      },
      {
        "q": "ドラッグせずに畝を作りたいです",
        "a": [
          "最初の畝は「畝を作る」から作れます。すでに畝がある場合は「畑を編集」→「畝を作る」を選んでください。パソコンでもスマートフォンでも、同じ手順です。",
          "「1本ずつ置く」で向き・幅・長さ・位置を選び、図を確認して確定します。畝がまだないときは「まとめて置く」で本数や通路を指定することもできます。",
          "配置を直し終えたら「編集を終える」を押してください。普段の画面では畝を押して記録を開けるので、図を見ているときに新しい畝ができることはありません。"
        ]
      },
      {
        "q": "畝がうまく収まらず、作成ボタンを押せません",
        "a": [
          "まず図を見ながら、畝を少し短くするか、空いている場所へ動かしてみてください。畑の外や使わない場所にはみ出したり、ほかの畝に重なったりすると、画面に理由が表示されます。",
          "「まとめて置く」では、畝の間の通路と周囲の余白も含めて配置します。畑の外側に歩ける通路がある場合は、「畑の外側に通路がある（余白なし）」を選べます。実際に歩いたり手を伸ばしたりできる広さに合わせてください。"
        ]
      },
      {
        "q": "作った畑や畝を直したり、目印を付けたりできますか？",
        "a": [
          "「畑を編集」から変更できます。「畑の形・目印」では大きさや形を直したり、「入口」「田中さんの家」などの目印を付けたりできます。畑名は「メニュー」→「畑名を変更」で直せます。",
          "畝を直すときは、編集中にその畝を押し、「この畝を編集」→「畝の大きさ・位置を編集」を選びます。変更は表示中の年から反映します。過去の年の配置は残り、後の年に別の配置を保存済みなら、その配置も残ります。",
          "変更前の図は自動で「これまでの記録」→「以前の畑の図」に残ります。上の年を選ぶと、その年の図を見返せます。以前の版ですでに上書きされた配置までは復元できません。"
        ]
      }
    ]
  },
  {
    "cat": "野菜を植える・振り返る",
    "items": [
      {
        "q": "育てている野菜を記録したいです。植えた日を忘れていても大丈夫ですか？",
        "a": [
          "畝を押して「野菜を植えた」を選びます。野菜と日付を選んで「記録を残す」を押してください。「作業を記録」で場所と「野菜を植えた」を選ぶ方法もあります。",
          "今年の記録には、最初に今日の日付が入ります。別の年は、年だけでも記録できます。「月日が分からない」を外すと、日付を指定できます。",
          "前年からまだ育てている野菜は、翌年の畝を押して「栽培を続ける」を選びます。すでに収穫が済んでいれば、そのまま新しい野菜を記録できます。",
          "休ませている畝は、野菜を登録しなくても大丈夫です。分かるところから少しずつ記録していきましょう。"
        ]
      },
      {
        "q": "植えたい野菜が見つかりません",
        "a": [
          "野菜を選ぶ画面で、名前を入力して探せます。検索欄を空にすると51種類すべてが表示されます。",
          "今の月や季節の植え付け候補から並びますが、季節外の野菜も選べます。時期は地域や品種によって違うので、種袋や苗の案内も参考にしてください。",
          "一覧にない野菜も、「野菜を植えた」の画面で「一覧にない野菜を名前で記録」に入力すると植えられます。畑の図・履歴・印刷・バックアップにも名前が残ります。自由入力の野菜は科を特定しないため、連作判定の対象外です。"
        ]
      },
      {
        "q": "収穫が終わった畝に、次の野菜を植えたいです",
        "a": [
          "畝を押して「野菜を植えた」から、次の野菜を記録します。前の野菜は履歴に残るので、同じ年に植え替えても振り返れます。",
          "しばらく畝を休ませるときは、畝を選び、「今のようす」の「栽培を終了する」を押してください。野菜の履歴を残して地図を空欄にします。",
          "以前の作付けや肥料・緑肥の記録は「これまでの記録」で年を選んで見返せます。畝ごとに表示され、畑全体への記録も各畝で確認できます。"
        ]
      },
      {
        "q": "1本の畝で、違う野菜を一緒に育てたいです",
        "a": [
          "「畑を編集」を押し、畝を選んで「2区画に分ける」を押します。長さ60cm以上の畝を、半分ずつのA・B区画に分けられます。",
          "分けた年より前の図と作付けはそのまま残ります。分けた年以降の作付けは両区画に引き継ぎ、それぞれ別の野菜を記録できます。新しい区画でも、元の畝に残した作業を確認できます。",
          "分ける直前の図も自動で残します。「これまでの記録」→「以前の畑の図」から、その年の図を確認してください。"
        ]
      },
      {
        "q": "連作の注意が出ました。この場所には植えないほうがよいですか？",
        "a": [
          "「前年と同じ科です」「同じ科が3年続いています」は、登録した作付けを振り返るための表示です。土が悪い、病気が起きている、という診断ではありません。",
          "「これまでの記録」で、以前に何を植えたか確認してみてください。同じ科かどうかは、登録された過去2年までの作付けをもとにしています。",
          "記録のない作付けや実際の土の状態までは分かりません。表示の有無だけで判断せず、これまでの栽培の様子と合わせて場所を考えてください。"
        ]
      },
      {
        "q": "肥料や堆肥、緑肥を記録できますか？",
        "a": [
          "「作業を記録」で場所と作業を選びます。畑全体への堆肥入れなら、畝を作る前でも「畑全体」に残せます。",
          "肥料・堆肥は名前を書かなくても記録できます。「量・メモを追加」を開けば、「ひと袋」「ひと握り」など分かる範囲の量も残せます。",
          "緑肥は「緑肥の記録」を選ぶだけで残せます。まいた・刈った・土に混ぜたなど、覚えておきたいことがあればメモに添えてください。名前やメモは空欄でも大丈夫です。以前の記録もそのまま残ります。"
        ]
      },
      {
        "q": "作業の記録を間違えたときは、どう直せばよいですか？",
        "a": [
          "「これまでの記録」で年を選び、該当する記録を押して「内容を直す」を選びます。名前・量・日付・場所・メモを直せるので、重ねて新しい記録を作る必要はありません。不要な記録は確認してから「削除する」を押します。畑全体への記録を削除すると、各畝の表示からもなくなります。",
          "間違って登録した野菜は、「これまでの記録」で該当する植え付けを開き、「削除する」を選ぶと1件ずつ消せます。畑の図に表示中の野菜を削除すると、図からも消えます。作付けを直すには、間違った記録を削除したあと、正しい内容で記録し直してください。"
        ]
      }
    ]
  },
  {
    "cat": "畑で使う・記録を残す",
    "items": [
      {
        "q": "電波が届かない畑で使うには、どう準備すればよいですか？",
        "a": [
          "最初に電波のある場所でハタケボを開き、「電波のない場所でも使えます」と表示されるまでお待ちください。準備は自動で行うので、設定やログインは必要ありません。",
          "最初は、開いている言語だけを準備します。別の言語を初めて使うときは通信が必要です。切り替え先でも準備完了の表示を確認すれば、その言語も通信なしで使えます。更新後は、使いたい言語でも準備完了を確認してください。",
          "準備ができれば、電波のない畑でも、いつものハタケボを開き直して、畑の図を見たり、野菜を植え替えたり、記録を保存したりできます。電波が戻るまで画面を開いたままにしておく必要はありません。",
          "畑へ持っていく端末で準備し、同じブラウザ（SafariやChromeなど、ページを見るアプリ）で開いてください。いつものアドレスをお気に入りに入れておくと、探さずに開けます。",
          "初めて使うときや、ブラウザに保存されたデータが消えた後は、電波のある場所で準備が必要です。準備中の表示が出ている間は、そのままお待ちください。お問い合わせの送信や新しい版の受け取りには、インターネット接続が必要です。"
        ]
      },
      {
        "q": "入力した記録は、そのまま閉じても残りますか？",
        "a": [
          "作業は「記録を残す」、訂正は「訂正を保存」で確定します。畑や畝の変更も確定すると自動で保存します。入力途中の内容はまだ保存されていません。",
          "「作業を記録」を開き、画面下の「配置図を保存」を押すと、あとで配置を変えても、その図を見返せます。作業内容の入力は不要です。同じ配置図が保存済みなら、このボタンは表示されません。「これまでの記録」→「以前の畑の図」で年を選んで確認できます。通常の記録は自動保存されます。",
          "「これまでの記録」では、年を選ぶと畝ごとの記録が表示されます。点は記録した時期を示します。図の下の記録を押すと、詳しい内容を確認できます。畑全体への施肥やメモは各畝に表示し、量は全体の合計として扱います。",
          "作付け・作業・畑の図は同じ端末内に保存されます。端末の故障や機種変更に備え、「バックアップを保存」で控えも残しておくと安心です。"
        ]
      },
      {
        "q": "大切な記録をなくさないよう、控えを残したいです",
        "a": [
          "「メニュー」→「バックアップを保存」を押すと、畑と記録をまとめたファイルが保存されます。このファイルが記録の控えになります。中身を開いたり編集したりする必要はありません。",
          "保存先は、端末の「ダウンロード」などで確認できます。ファイル名は「hatakebo_backup_日付.json」です。見つからないときは、ブラウザのダウンロード一覧も見てみてください。",
          "大きな変更や機種変更の前には、ぜひ控えを取っておきましょう。パソコンや外部の保存先にもコピーしておくと、元の端末が使えなくなったときにも役立ちます。"
        ]
      },
      {
        "q": "スマホとパソコンで使いたいです。機種変更のときも引き継げますか？",
        "a": [
          "バックアップのファイルを渡すことで、別の端末へ記録を引き継げます。",
          {
            "type": "ol",
            "items": [
              "今までの端末で「メニュー」→「バックアップを保存」を押す",
              "保存されたファイルを、使いたい端末へコピーする",
              "その端末でハタケボを開き、「メニュー」の「記録の引き継ぎ・復元」を押して項目を開き、「バックアップから戻す」からファイルを選ぶ",
              "置き換えの確認内容を読んで、読み込みを進める"
            ]
          },
          "読み込み先にすでに記録がある場合は、先にそちらもバックアップしてください。読み込みは2つの記録を合わせる操作ではなく、ファイルの内容への置き換えです。",
          "間違えて読み込んだときは「メニュー」→「記録の引き継ぎ・復元」→「読込前の記録に戻す」で、直前の1回分を戻せます。スマホとパソコンは自動では同期しないため、片方で変更した記録は、改めてファイルで渡してください。"
        ]
      },
      {
        "q": "畑の図を紙に印刷して持っていきたいです",
        "a": [
          "「メニュー」→「印刷する」を開きます。畑の名前・年・図を確認して、下の「印刷する」を押してください。",
          "「ハタケボ シンプル」は図と一覧を見比べやすいA4横向き。「ハタケボ ダイアリー」は野菜ごとに書き込める記録欄と畝別の年間記録をまとめたA4縦向きです。どちらも薄い方眼付きで、カラー・白黒は印刷画面で選べます。タイトルとmemoは任意です。",
          "シンプルには選んだ年の図・作付け一覧・連作の目安を載せ、作業履歴は含めません。ダイアリーには選んだ年の作付けと作業履歴を載せ、肥料やメモなどの共通記録も各畝に反映します。連作判定は含めません。どちらも記録が多い場合はページを追加します。",
          "「これまでの記録」に保存した配置も印刷できます。保存時の作付けを使い、現在の連作判定は混ぜません。古い記録に畑の形が残っていない場合は、その年の形を使用し、印刷物に説明を添えます。 保存した配置に含まれる記録だけを印刷します。現在の作業履歴は追加しません。",
          "ブラウザの印刷画面でPDF保存が選べれば、紙の代わりにPDFでも残せます。用紙の向きと改ページを確認してください。画面が開かないときはポップアップを許可し、開いたページの「印刷する」やブラウザの印刷メニューをお試しください。印刷・PDFは閲覧用で、アプリに戻すバックアップとは別です。"
        ]
      },
      {
        "q": "文字や畑の図を、もう少し大きく見たいです",
        "a": [
          "「メニュー」を開き、「文字の大きさ」で「大きめ」を選んでください。選んだ大きさは、次に同じブラウザで使うときも引き継ぎます。",
          "畑の図には、別に表示倍率の調整もあります。見たい場所を大きくして確認してください。「メニュー」の項目が下に隠れているときは、メニューの中を上下にスクロールできます。"
        ]
      }
    ]
  },
  {
    "cat": "困ったとき",
    "items": [
      {
        "q": "操作を間違えました。元に戻せますか？",
        "a": [
          "畑や野菜の記録を変更した後は、「メニュー」→「直前の操作を戻す」で、新しい変更から順に戻せます。案内に「もとに戻す」が出ているときは、そこからも取り消せます。戻せる変更があるときに表示されます。",
          "最近の変更は5回分まで同じ端末・同じブラウザに残るので、ページを開き直した後にも戻せます。畑をすべて削除してしまった場合も、最初の畑を登録する画面に戻すためのボタンが表示されます。",
          "野菜を選び間違えたときは、取り消してから選び直してください。別の野菜で登録し直すと「植え替え」として前の野菜が履歴に残るためです。",
          "空き容量が少ないと、残せる取り消し履歴が少なくなることがあります。もっと前の記録や端末の故障に備えるには、「バックアップを保存」で控えを残しておくと安心です。"
        ]
      },
      {
        "q": "いつもの畑や記録が見当たりません",
        "a": [
          "記録を保存したときと同じ端末・同じブラウザで開いているか、まず確認してみてください。メールなどのアプリ内で開いた場合は、普段のブラウザで開くと見つかることがあります。畑のタブや表示中の年も確認してください。",
          "いつもと違うアドレスや確認用ページでは、保存先が別になります。普段使っているハタケボのアドレスから開いてみてください。",
          "それでも見つからないときは、保存してあるバックアップを「バックアップから戻す」から戻せます。ブラウザのデータ消去やプライベートモードで記録が失われ、控えもない場合は復元できないため、残っている画面やファイルを消さずに確認しましょう。"
        ]
      },
      {
        "q": "「データを保存できません」と出ました。どうすればよいですか？",
        "a": [
          "まず画面を閉じずに、「メニュー」→「バックアップを保存」で今の記録をファイルに残してください。保存先にファイルがあることを確認してから、次の操作へ進みましょう。",
          "端末の空き容量が少ない場合や、ブラウザが保存を制限している場合に起こることがあります。空き容量やブラウザの設定を確認してください。プライベートモードで使っていた場合は、通常の画面で開いて控えを読み込めます。",
          "記録の控えが取れるまでは、ブラウザのデータを消さないようにしてください。"
        ]
      },
      {
        "q": "分からないことや、使いづらいところを相談したいです",
        "a": [
          "この画面の下にある「お問い合わせ」から、お気軽にお知らせください。「ここで止まってしまった」「こう使いたい」というお話だけでも、改善の助けになります。",
          "スマホかパソコンか、どのボタンを押したときに困ったか、画面に何が出たかを、分かる範囲で教えていただけると確認しやすくなります。画面の写真があれば、一緒にお送りください。",
          "住所や畑の詳しい所在地などは不要です。写真に個人情報が写っている場合は、隠してからお送りください。"
        ]
      }
    ]
  }
];

function FaqBlock({ item }) {
  var [open, setOpen] = useState(false);
  return (
    <div className="faq-item">
      <button className="faq-question" aria-expanded={open} onClick={function(e){e.stopPropagation();setOpen(function(v){return !v;});}}>
        <span className="faq-question-text">{item.q}</span>
        <span className="faq-indicator" aria-hidden="true">{open?"−":"＋"}</span>
      </button>
      {open && (
        <div className="faq-answer">
          {item.a.map(function(block, i){
            if (typeof block === "string") return <p key={i} style={{marginBottom:10}}>{block}</p>;
            if (block.type === "note") return (
              <div key={i} style={{display:"flex",gap:8,padding:"10px 12px",background:C.greenPale,borderLeft:"3px solid "+C.green,marginTop:8,fontSize:14,color:C.green,lineHeight:1.8}}>
                {"💡 "+block.text}
              </div>
            );
            if (block.type === "warn") return (
              <div key={i} style={{display:"flex",gap:8,padding:"10px 12px",background:"#fdf2e0",borderLeft:"3px solid #c06000",marginTop:8,fontSize:14,color:"#7a4000",lineHeight:1.8}}>
                {"⚠️ "+block.text}
              </div>
            );
            if (block.type === "ol") return (
              <ol key={i} style={{paddingLeft:18,marginBottom:10}}>
                {block.items.map(function(it,j){return <li key={j} style={{marginBottom:4}}>{it}</li>;})}
              </ol>
            );
            if (block.type === "ul") return (
              <ul key={i} style={{paddingLeft:18,marginBottom:10}}>
                {block.items.map(function(it,j){return <li key={j} style={{marginBottom:4}}>{it}</li>;})}
              </ul>
            );
            return null;
          })}
        </div>
      )}
    </div>
  );
}

function FAQScreen({ onClose }) {
  const faqRef=useRef(null);
  useEffect(function(){const old=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow="hidden";faqRef.current.querySelector('button').focus();return function(){document.body.style.overflow=overflow;if(old&&old.isConnected)old.focus();};},[]);
  function faqKeys(e){if(e.key==="Escape"){e.stopPropagation();onClose();}if(e.key==="Tab"){const nodes=Array.from(faqRef.current.querySelectorAll('button:not([disabled]),input,select,a[href]')).filter(n=>n.getClientRects().length),first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("全て");
  const words=searchText(query.trim()).split(/\s+/).filter(Boolean);
  const results=FAQ_DATA.filter(function(c){return category==="全て"||c.cat===category;}).map(function(c){return {cat:c.cat,items:c.items.filter(function(item){var hay=searchText(item.q+" "+item.a.map(function(b){return typeof b==="string"?b:b.text||(b.items||[]).join(" ");}).join(" "));return words.every(function(w){return hay.includes(w);});})};}).filter(function(c){return c.items.length;});
  const resultCount=results.reduce(function(n,c){return n+c.items.length;},0);
  return (
    <div ref={faqRef} onKeyDown={faqKeys} className="notebook-page faq-screen" role="dialog" aria-modal="true" aria-label="よくある質問"
      onClick={function(e){e.stopPropagation();}}>

      {/* ヘッダー */}
      <div className="faq-header">
        <div className="faq-header-inner">
          <button className="faq-back" onClick={onClose} aria-label="畑の画面に戻る">
            ‹
          </button>
          <h1>よくある質問</h1>
        </div>
      </div>

      {/* コンテンツ */}
      <div className="faq-content">
        <p className="faq-intro">使い方や困ったときのヒントをまとめました。質問を押すと回答が開きます。</p>
        <div className="faq-search">
          <label htmlFor="faq-search">言葉で探す<input id="faq-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="例：畝幅、バックアップ"/></label>
          <label htmlFor="faq-category">分類で探す<select id="faq-category" value={category} onChange={e=>setCategory(e.target.value)}><option value="全て">すべての質問</option>{FAQ_DATA.map(c=><option key={c.cat} value={c.cat}>{c.cat}</option>)}</select></label>
        </div>
        <p role="status" className="faq-count">{resultCount}件の質問{resultCount===0?"：言葉や分類を変えて探してください。":""}</p>
        {(query||category!=="全て")&&<button onClick={function(){setQuery("");setCategory("全て");}} style={{minHeight:44,padding:"8px 12px",fontSize:14,marginBottom:18,cursor:"pointer"}}>検索と分類をリセット</button>}
        {results.map(function(cat, ci){
          return (
            <section key={cat.cat} className="faq-group">
              <h2>
                {cat.cat}
              </h2>
              {cat.items.map(function(item, ii){
                return <FaqBlock key={item.q} item={item}/>;
              })}
            </section>
          );
        })}
      </div>

      {/* フッター */}
      <div className="faq-footer">
        {/* ▼▼▼ お問い合わせフォームのURLをここに設定 ▼▼▼ */}
        {(function(){
          var FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSdlE3jPEoKjx_ILFNv6nvAr2SWC1GheFMEGl7f71iV2-_cVMA/viewform?usp=dialog";
          return (
            <div style={{marginBottom:24}}>
              <div style={{fontSize:14,color:C.ink,fontFamily:SERIF,letterSpacing:2,marginBottom:6}}>
                お問い合わせ・ご要望
              </div>
              <div style={{fontSize:14,color:C.inkFaint,fontFamily:HAND,letterSpacing:1,marginBottom:14,lineHeight:1.9}}>
                不具合・使い方のご質問はもちろん、<br/>
                「この野菜を追加してほしい」「こんな機能があると便利」<br/>
                といったご要望もお気軽にどうぞ。
              </div>
              <a href={FORM_URL} target="_blank" rel="noopener noreferrer"
                style={{display:"inline-flex",alignItems:"center",gap:8,padding:"12px 28px",border:"2px solid "+C.ink,background:C.ink,color:C.paper,fontSize:14,fontFamily:SERIF,letterSpacing:2,textDecoration:"none",boxShadow:"3px 3px 0 "+C.inkFaint}}>
                <span>✉</span>
                <span>お問い合わせ</span>
              </a>
            </div>
          );
        })()}
        {/* ▲▲▲ */}
        <div style={{fontSize:14,color:C.inkFaint,fontFamily:HAND,letterSpacing:1}}>
          ハタケボ — 畑の帳簿
        </div>
        <a href="./disclaimer.html" target="_blank" rel="noopener noreferrer"
          style={{display:"inline-block",marginTop:10,fontSize:14,color:C.inkFaint,fontFamily:HAND,letterSpacing:1,textDecoration:"underline"}}>
          免責事項
        </a>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   スナップショット用ミニマップ
══════════════════════════════════════ */
function SnapMiniMap({ farm, ridges, plantings }) {
  var miniCS = Math.min(32, Math.max(0.1, 240 / Math.max(farm.cols, farm.rows)));
  var lm = farm.landmarks || {};
  var PAD = Math.round(miniCS * 0.7);
  var padT=0, padB=0, padL=0, padR=0;
  for (var c=0; c<farm.cols; c++) { if(lm["top-"+c]){padT=PAD;break;} }
  for (var c=0; c<farm.cols; c++) { if(lm["bot-"+c]){padB=PAD;break;} }
  for (var r=0; r<farm.rows; r++) { if(lm["lft-"+r]){padL=PAD;break;} }
  for (var r=0; r<farm.rows; r++) { if(lm["rgt-"+r]){padR=PAD;break;} }
  var W = farm.cols * miniCS;
  var H = farm.rows * miniCS;
  var SVG_W = padL + W + padR;
  var SVG_H = padT + H + padB;
  var LF = Math.min(PAD * 0.55, 16);
  var LLF = Math.min(PAD * 0.22, 7);
  return (
    <svg viewBox={"0 0 "+SVG_W+" "+SVG_H} width={SVG_W} height={SVG_H} style={{display:"block"}}>
      <rect width={SVG_W} height={SVG_H} fill={C.paper2}/>
      <rect x={padL} y={padT} width={W} height={H} fill="#e9dcc7"/>
      {farm.grid.flatMap(function(row,r){
        return row.map(function(active,c){
          if (active) return null;
          return <rect key={"m"+r+"-"+c} x={padL+c*miniCS} y={padT+r*miniCS} width={miniCS} height={miniCS} fill={C.paper} opacity={0.88}/>;
        });
      }).filter(Boolean)}
      {/* 非活性区画の目印 */}
      {farm.grid.flatMap(function(row,r){
        return row.map(function(active,c){
          if(active) return null;
          var it=lm["inner-"+r+"-"+c]; if(!it) return null;
          var cx2=padL+c*miniCS+miniCS/2, cy2=padT+r*miniCS+miniCS/2;
          return <LandmarkImage key={"lmI"+r+"-"+c} item={it} x={cx2} y={cy2} size={Math.min(miniCS*0.6,18)}/>;
        });
      }).filter(Boolean)}
      {farm.grid.flatMap(function(row,r){
        var lines=[];
        row.forEach(function(active,c){
          if(!active) return;
          var x1=padL+c*miniCS,y1=padT+r*miniCS,x2=padL+(c+1)*miniCS,y2=padT+(r+1)*miniCS;
          if(r===0||!farm.grid[r-1][c]) lines.push(<line key={"t"+r+"-"+c} x1={x1} y1={y1} x2={x2} y2={y1} stroke={C.inkBorder} strokeWidth={1.5}/>);
          if(r===farm.rows-1||!farm.grid[r+1]||!farm.grid[r+1][c]) lines.push(<line key={"b"+r+"-"+c} x1={x1} y1={y2} x2={x2} y2={y2} stroke={C.inkBorder} strokeWidth={1.5}/>);
          if(c===0||!farm.grid[r][c-1]) lines.push(<line key={"l"+r+"-"+c} x1={x1} y1={y1} x2={x1} y2={y2} stroke={C.inkBorder} strokeWidth={1.5}/>);
          if(c===farm.cols-1||!farm.grid[r][c+1]) lines.push(<line key={"r"+r+"-"+c} x1={x2} y1={y1} x2={x2} y2={y2} stroke={C.inkBorder} strokeWidth={1.5}/>);
        });
        return lines;
      }).flat().filter(Boolean)}
      {Object.values(ridges).map(function(ridge){
        var rr;
        var RWm = ridge.ridgeW||RWIDTH;
        if(ridge.orientation==="H"){
          rr={x:padL+(ridge.gx-ridge.gl/2)*miniCS,y:padT+(ridge.gy-RWm/2)*miniCS,w:ridge.gl*miniCS,h:RWm*miniCS};
        } else {
          rr={x:padL+(ridge.gx-RWm/2)*miniCS,y:padT+(ridge.gy-ridge.gl/2)*miniCS,w:RWm*miniCS,h:ridge.gl*miniCS};
        }
        var pl=plantings[ridge.id];
        var vg=VM[extractVid(pl)]||null;
        var cx=rr.x+rr.w/2, cy=rr.y+rr.h/2;
        return (
          <g key={ridge.id}>
            <rect x={rr.x} y={rr.y} width={rr.w} height={rr.h} fill="#cda77d" stroke={C.inkBorder} strokeWidth={1} rx={2}/>
            {vg && <VegetableImage id={vg.id} size={Math.min(rr.w,rr.h)} x={cx-Math.min(rr.w,rr.h)/2} y={cy-Math.min(rr.w,rr.h)/2}/>}
          </g>
        );
      })}
      {/* 外周目印 */}
      {padT>0&&Array.from({length:farm.cols},function(_,c){var it=lm["top-"+c];if(!it)return null;var cx2=padL+c*miniCS+miniCS/2;return(<g key={"lmT"+c}><LandmarkImage item={it} x={cx2} y={padT/2} size={LF}/>{LLF>5&&<text x={cx2} y={padT/2+LF*0.62} textAnchor="middle" fontSize={LLF} fill={C.inkFaint} fontFamily={SERIF}>{it.memo||it.label}</text>}</g>);}).filter(Boolean)}
      {padB>0&&Array.from({length:farm.cols},function(_,c){var it=lm["bot-"+c];if(!it)return null;var cx2=padL+c*miniCS+miniCS/2,cy2=padT+H+padB/2;return(<g key={"lmB"+c}><LandmarkImage item={it} x={cx2} y={cy2} size={LF}/>{LLF>5&&<text x={cx2} y={cy2+LF*0.62} textAnchor="middle" fontSize={LLF} fill={C.inkFaint} fontFamily={SERIF}>{it.memo||it.label}</text>}</g>);}).filter(Boolean)}
      {padL>0&&Array.from({length:farm.rows},function(_,r){var it=lm["lft-"+r];if(!it)return null;var cy2=padT+r*miniCS+miniCS/2;return(<g key={"lmL"+r}><LandmarkImage item={it} x={padL/2} y={cy2} size={LF}/>{LLF>5&&<text x={padL/2} y={cy2+LF*0.62} textAnchor="middle" fontSize={LLF} fill={C.inkFaint} fontFamily={SERIF}>{it.memo||it.label}</text>}</g>);}).filter(Boolean)}
      {padR>0&&Array.from({length:farm.rows},function(_,r){var it=lm["rgt-"+r];if(!it)return null;var cx2=padL+W+padR/2,cy2=padT+r*miniCS+miniCS/2;return(<g key={"lmR"+r}><LandmarkImage item={it} x={cx2} y={cy2} size={LF}/>{LLF>5&&<text x={cx2} y={cy2+LF*0.62} textAnchor="middle" fontSize={LLF} fill={C.inkFaint} fontFamily={SERIF}>{it.memo||it.label}</text>}</g>);}).filter(Boolean)}
      {/* 区切り線 */}
      {padT>0&&<line x1={padL} y1={padT} x2={padL+W} y2={padT} stroke={C.inkLine} strokeWidth={0.8} strokeDasharray="3 2"/>}
      {padB>0&&<line x1={padL} y1={padT+H} x2={padL+W} y2={padT+H} stroke={C.inkLine} strokeWidth={0.8} strokeDasharray="3 2"/>}
      {padL>0&&<line x1={padL} y1={padT} x2={padL} y2={padT+H} stroke={C.inkLine} strokeWidth={0.8} strokeDasharray="3 2"/>}
      {padR>0&&<line x1={padL+W} y1={padT} x2={padL+W} y2={padT+H} stroke={C.inkLine} strokeWidth={0.8} strokeDasharray="3 2"/>}
    </svg>
  );
}

/* ══════════════════════════════════════
   畝ボトムシート
══════════════════════════════════════ */
function RidgeSheet({ idle,onContinue,land,onLand, editable, entries, onRecord, onEditEntry, onRemoveEntry, ridge, year, farmId, cellCm, plantings, soil, farmRidges, planting, history, tab, onTabChange, initMonth, initDay, onEdit, onSplit, onRename, onSelect, onClear, onDelete, onClose }) {
  const sheetRef=useRef(null);
  useEffect(function(){var old=document.activeElement;sheetRef.current.focus();return function(){if(old&&old.isConnected)old.focus();};},[]);
  var cm = cellCm || 100;
  function ridgeSizeLabel(r) {
    var lenCm = Math.round(r.gl * cm);
    var widCm = Math.round((r.ridgeW || RWIDTH) * cm);
    var len = lenCm >= 100 ? (lenCm/100).toFixed(lenCm%100===0?0:1)+"m" : lenCm+"cm";
    var wid = widCm >= 100 ? (widCm/100).toFixed(widCm%100===0?0:1)+"m" : widCm+"cm";
    return (r.orientation==="H"?"横畝":"縦畝")+"　長さ"+len+"　幅"+wid;
  }
  const vg = planting && planting.vid ? VM[planting.vid] : null;
  const [editName,  setEditName]  = useState(false);
  const [nameVal,   setNameVal]   = useState(ridge.name);
  const [pendingVid,setPendingVid]= useState(null);
  const [cfmClear,  setCfmClear]  = useState(false);
  const [cfmDel,    setCfmDel]    = useState(false);
  const [seasFilter, setSeasFilter] = useState("all");
  const [selMonth,  setSelMonth]  = useState(function(){
    if(planting&&planting.month) return planting.month;
    return initMonth||null;
  });
  const [selDay,    setSelDay]    = useState(function(){
    if(planting&&planting.day) return planting.day;
    return initDay||null;
  });

  return (
    <div className="ux-sheet" ref={sheetRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={ridge.name+"の記録"} onKeyDown={function(e){if(e.key==="Escape"){e.stopPropagation();onClose();}if(e.key==="Tab"){var nodes=Array.from(sheetRef.current.querySelectorAll('button:not([disabled]),input,summary')).filter(n=>n.getClientRects().length),first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===sheetRef.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===sheetRef.current)){e.preventDefault();first.focus();}}}} onClick={function(e){e.stopPropagation();}}
      style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:720,zIndex:40,background:C.paper,border:"2px solid "+C.ink,borderRadius:"14px 14px 0 0",boxShadow:"0 -8px 40px rgba(28,20,8,0.18)",maxHeight:"calc(85dvh / var(--ui-scale, 1))",overflowY:"auto",display:"flex",flexDirection:"column",fontFamily:SANS}}>

      <div style={{padding:"12px 24px 0"}}>
        <div style={{width:36,height:3,background:C.inkLine,borderRadius:2,margin:"0 auto 14px"}}/>

        {/* 畝名＋野菜ヘッダー */}
        <div className="ux-header" style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
          <div className="ux-name" style={{display:"flex",alignItems:"center",gap:12}}>
            {vg ? (
              <div style={{width:52,height:52,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,border:"1px solid "+C.inkLine,background:C.paper2}}>
                <VeggieStamp id={vg.id} size={44}/>
              </div>
            ) : (
              <div style={{width:52,height:52,display:"flex",alignItems:"center",justifyContent:"center",border:"1px dashed "+C.inkLine,color:C.inkFaint,fontSize:22}}>{land.previous.has(ridge.id)?"—":"空"}</div>
            )}
            <div>
              {editName ? (
                <div style={{display:"flex",gap:6,alignItems:"center"}}>
                  <input autoFocus value={nameVal} onChange={function(e){setNameVal(e.target.value.slice(0,12));}}
                    style={{fontSize:15,border:"none",borderBottom:"1.5px solid "+C.ink,outline:"none",fontFamily:SERIF,background:"transparent",color:C.ink,width:120,padding:"2px 0"}}/>
                  <button onClick={function(){onRename(nameVal);setEditName(false);}}
                    style={{padding:"3px 10px",border:"1px solid "+C.ink,background:C.ink,color:C.paper,fontSize:14,cursor:"pointer",fontFamily:SERIF}}>保存</button>
                </div>
              ) : (
                <div style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer"}} onClick={function(){setEditName(true);}}>
                  <div style={{fontSize:16,letterSpacing:2,fontFamily:HAND}}>{ridge.name}</div>
                  <span style={{fontSize:14,color:C.inkFaint}}>✎</span>
                </div>
              )}
              <div style={{fontSize:14,color:C.inkFaint,marginTop:3,fontFamily:HAND}}>
                {vg ? vg.name+(vg.family?"（"+vg.family+"）":"") : idle}
              </div>
              <div style={{fontSize:14,color:C.inkFaint,marginTop:2,fontFamily:HAND}}>{ridgeSizeLabel(ridge)}</div>
              {vg && planting && planting.month && (
                <div style={{fontSize:14,color:C.indigo,marginTop:2,fontFamily:HAND,letterSpacing:1}}>
                  {cropDate(year,planting.month,planting.day)} 植付
                </div>
              )}
            </div>
          </div>
          <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6}}>
            <button aria-label="畝の記録を閉じる" onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",fontSize:16,color:C.ink,lineHeight:1}}>閉じる</button>
          </div>
        </div>

        {editable&&<details open style={{marginBottom:12}}><summary style={{minHeight:44,padding:"10px 0",fontSize:14,cursor:"pointer",color:C.inkFaint}}>この畝を編集</summary><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button onClick={onEdit} style={{minHeight:44,fontSize:16}}>畝の大きさ・位置を編集</button><button onClick={onSplit} style={{minHeight:44,fontSize:16}}>2区画に分ける</button></div></details>}
      </div>

      {/* タブ */}
      <div className="ux-tabs" style={{display:"flex",borderBottom:"2px solid "+C.ink,padding:"0 24px"}}>
        {[{id:"overview",label:"今のようす"},{id:"history",label:"これまでの記録"}].map(function(t){
          return (
            <button key={t.id} onClick={function(){onTabChange(t.id);}}
              style={{padding:"8px 0",marginRight:24,border:"none",background:"none",cursor:"pointer",fontFamily:SERIF,fontSize:14,letterSpacing:2,color:tab===t.id?C.ink:C.inkFaint,borderBottom:tab===t.id?"3px solid "+C.ink:"3px solid transparent"}}>
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="ux-sheet-body" style={{padding:"14px 24px 24px"}}>

        <PreviousHere overview index={land} bed={ridge} open={onLand} record={planting}/>
        {tab!=="history"&&<div className="work-overview">
          
          {vg&&vg.custom&&<p className="journal-help">名前だけで残せます。自由入力の野菜は連作判定の対象外です。</p>}
          {!vg&&land.previous.has(ridge.id)&&<button className="journal-primary" type="button" style={{...EDIT_STYLE,marginBottom:12}} onClick={onContinue}>{UX.carry.replace("{crop}",()=>land.previous.get(ridge.id).name)}</button>}
          <div className="journal-actions"><button className="journal-primary" onClick={()=>onRecord("plant")}>野菜を植えた</button><button onClick={()=>onRecord("fertilizer")}>作業を記録</button></div>
          {vg&&<section className="finish-growing" style={{marginTop:20}}><h3 style={{fontSize:16,margin:"0 0 8px"}}>栽培を終える</h3><p>前の野菜を履歴に残し、地図を空欄にします。</p><button style={{minHeight:44,padding:"10px 16px",fontSize:16,cursor:"pointer"}} onClick={onClear}>栽培を終了する</button></section>}
        </div>}
        {tab==="history"&&<div><p>年をまたいだ作付けと作業の記録です。畑全体の作業も含みます。</p><WorkTimeline entries={entries||[]} onEdit={onEditEntry} onRemove={onRemoveEntry}/></div>}
        
        <div className="ridge-delete" style={{marginTop:24,paddingTop:16,borderTop:"1px solid "+C.inkLine}}><h3 style={{fontSize:16,margin:"0 0 8px"}}>この畝を削除</h3><p>この年以降の図から畝を外します。過去の記録と変更前の図は残ります。</p><button style={{minHeight:44,padding:"10px 16px",fontSize:16,border:"1px solid "+C.red,background:C.paper,color:C.red,cursor:"pointer"}} onClick={()=>{if(confirm("この年以降の図から畝を削除しますか？"))onDelete();}}>畝を削除する</button></div>

      </div>
    </div>
  );
}

function HistRow({ year, month, day, veggieId, isCurrent }) {
  const v = veggieId ? VM[veggieId] : null;
  const dateStr = cropDate(year,month,day);
  return (
    <div style={{display:"flex",alignItems:"center",gap:14,padding:"10px 0",borderBottom:"1px solid "+C.inkLine}}>
      <div style={{width:72,flexShrink:0}}>
        <div style={{fontSize:14,color:isCurrent?C.indigo:C.inkFaint,fontFamily:HAND,letterSpacing:1}}>{dateStr}</div>
        {isCurrent && <span style={{fontSize:14,background:C.indigo,color:"#fff",padding:"1px 4px",fontFamily:HAND}}>本年</span>}
      </div>
      {v ? (
        <Fragment>
          <div style={{width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",border:"1px solid "+C.inkLine}}>
            <VeggieStamp id={v.id} size={32}/>
          </div>
          <div>
            <div style={{fontSize:14,letterSpacing:1}}>{v.name}</div>
            <div style={{fontSize:14,color:C.inkFaint,fontFamily:HAND}}>{v.family}</div>
          </div>
        </Fragment>
      ) : (
        <span style={{fontSize:14,color:C.inkFaint,fontFamily:HAND}}>— 記録なし</span>
      )}
    </div>
  );
}

function RotSummary({ year, veggieId, history }) {
  const entries=(veggieId?[{year:year,veggieId:veggieId}]:[]).concat(history).sort(function(a,b){return b.year-a.year;});
  const fams=entries.map(function(e){return VM[e.veggieId]&&VM[e.veggieId].family;}).filter(Boolean);
  let maxC=1,cur=1;
  for(let i=1;i<fams.length;i++){
    if(fams[i]===fams[i-1]){cur++;if(cur>maxC)maxC=cur;}else cur=1;
  }
  if(entries.length<2) return null;
  return (
    <div style={{marginTop:16,padding:"14px 16px",borderLeft:"4px solid "+(maxC>=3?C.red:maxC>=2?C.orange:C.green),background:maxC>=3?C.redPale:maxC>=2?C.orangePale:C.greenPale}}>
      <div style={{fontSize:14,color:C.inkFaint,letterSpacing:3,marginBottom:6,fontFamily:HAND}}>連作チェック</div>
      {maxC>=3&&<div style={{fontSize:14,color:C.red,fontFamily:HAND,letterSpacing:.5}}>同じ科が{maxC}年連続。土の休養が必要です。</div>}
      {maxC===2&&<div style={{fontSize:14,color:C.orange,fontFamily:HAND,letterSpacing:.5}}>2年連続。来年は別の科をお勧めします。</div>}
      {maxC<2&&<div style={{fontSize:14,color:C.green,fontFamily:HAND,letterSpacing:.5}}>登録された履歴では、同じ科の連続は見つかりません。</div>}
    </div>
  );
}

/* ══════════════════════════════════════
   印刷モーダル（畝テーブル方式）
══════════════════════════════════════ */
function printFieldInfo(farm) {
  var metres = (farm.cellCm || 100) / 100;
  var cells = farm.grid.reduce(function(total,row){return total+row.filter(Boolean).length;},0);
  function format(value){return String(Math.round(value*100)/100);}
  return {width:format(farm.cols*metres),height:format(farm.rows*metres),area:format(cells*metres*metres)};
}

/* One local document is shared by the embedded preview and browser printing. */
const PRINT_LABELS = {
  scope:"畑の図と、選んだ年の作付け一覧を印刷します。作業の履歴や肥料の記録は含みません。",
  options:"タイトル・memoを添える（任意）", title:"印刷のタイトル", memo:"memo", year:"印刷する年",
  dimensions:"幅 × 奥行き", details:"畑の情報", area:"畑の面積", beds:"畝・区画の数",
  numbers:"図の番号と、一覧の番号が対応しています。",
  number:"番号", bed:"畝名", crop:"作物", family:"科", date:"植付日", rotation:"連作", list:"畝一覧",
  handwriting:"書き込み欄", empty:"まだ畝がありません。図を印刷して、これからの配置を書き込めます。",
  snapshot:"保存した配置", snapshotNote:"保存当時の配置です。連作判定は再計算せず「—」で表示します。",
  legacyNote:"この古い記録には畑の形が保存されていないため、図にはその年の畑の形を使用しています。",
  preview:"印刷プレビュー", previewNote:"用紙はA4横向きです。改ページはブラウザの印刷画面で確認できます。",
  open:"大きく見る", print:" 印刷する", close:"とじる", popup:"印刷用のウィンドウを開けませんでした。このサイトのポップアップを許可して、もう一度お試しください。アプリ内ブラウザで開いている場合は、ChromeやEdgeなど通常のブラウザでお試しください。",
  fallback:"印刷画面が開かない場合は、このページの「印刷する」か、ブラウザの印刷メニューをお使いください。",
  unknown:"判定対象外", danger:"同じ科が連続", caution:"前年と同じ科", created:"印刷日", saved:"記録日"
};

function printMapSVG(farm, beds, width, height) {
  const e=escapePrint, pad=32, scale=Math.min((width-pad*2)/farm.cols,(height-pad*2)/farm.rows);
  const ox=(width-farm.cols*scale)/2, oy=(height-farm.rows*scale)/2;
  const ground="#e9dcc7", soil="#cda77d";
  let p=['<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+e(farm.name)+'" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="white"/>'];
  const line=(x1,y1,x2,y2)=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="#353c36" stroke-width="1.2"/>';
  farm.grid.forEach((row,r)=>row.forEach((active,c)=>{
    if(!active)return;
    const x=ox+c*scale,y=oy+r*scale;
    p.push('<rect x="'+x+'" y="'+y+'" width="'+(scale+.15)+'" height="'+(scale+.15)+'" fill="'+ground+'"/>');
  }));
  farm.grid.forEach((row,r)=>row.forEach((active,c)=>{
    if(!active)return;const x=ox+c*scale,y=oy+r*scale;
    if(!farm.grid[r-1]||!farm.grid[r-1][c])p.push(line(x,y,x+scale,y));
    if(!farm.grid[r+1]||!farm.grid[r+1][c])p.push(line(x,y+scale,x+scale,y+scale));
    if(!row[c-1])p.push(line(x,y,x,y+scale));
    if(!row[c+1])p.push(line(x+scale,y,x+scale,y+scale));
  }));
  beds.forEach(b=>{
    const rw=b.ridgeW||RWIDTH, w=(b.orientation==="H"?b.gl:rw)*scale, h=(b.orientation==="H"?rw:b.gl)*scale;
    p.push('<rect x="'+(ox+b.gx*scale-w/2)+'" y="'+(oy+b.gy*scale-h/2)+'" width="'+w+'" height="'+h+'" rx="2" fill="'+soil+'" stroke="#484439" stroke-width="1"/>');
  });
  /* Readable numbers, with leader lines when adjacent labels need room. */
  const placed=[];
  function placeLabel(cx,cy,label){
    const bw=Math.max(25,String(label).length*10+10),bh=25;
    let x=cx,y=cy;
    const candidates=[[0,0]];
    for(let d=29;d<=174;d+=29)for(let j=0;j<16;j++)candidates.push([Math.cos(j*Math.PI/8)*d,Math.sin(j*Math.PI/8)*d]);
    const remaining=[];for(let ty=16;ty<height-16;ty+=29)for(let tx=bw/2+3;tx<width-bw/2-3;tx+=bw+5)remaining.push([tx-cx,ty-cy]);
    remaining.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]);candidates.push(...remaining);
    for(const [dx,dy]of candidates){const tx=cx+dx,ty=cy+dy;if(tx-bw/2<2||tx+bw/2>width-2||ty-bh/2<2||ty+bh/2>height-2)continue;if(placed.every(a=>Math.abs(a.x-tx)>(a.w+bw)/2+2||Math.abs(a.y-ty)>bh+2)){x=tx;y=ty;break;}}
    placed.push({x,y,w:bw});
    if(x!==cx||y!==cy)p.push(line(cx,cy,x,y),'<circle cx="'+cx+'" cy="'+cy+'" r="2" fill="#252b27"/>');
    return {x,y,bw,bh};
  }
  beds.forEach((b,i)=>{
    const {x,y,bw,bh}=placeLabel(ox+b.gx*scale,oy+b.gy*scale,i+1);
    p.push('<g class="bed-number" data-bed-number="'+(i+1)+'"><rect x="'+(x-bw/2)+'" y="'+(y-bh/2)+'" width="'+bw+'" height="'+bh+'" rx="5" fill="white" stroke="#303b32"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="#17231b">'+(i+1)+'</text></g>');
  });
  /* Landmarks use stable letter keys; their full user names remain in the legend. */
  Object.entries(farm.landmarks||{}).forEach(([key,item],i)=>{
    const a=key.split('-'), n=Number(a[1]),v=Number(a[2]);let x,y;
    if(a[0]==="top"){x=ox+(n+.5)*scale;y=oy-16;}
    else if(a[0]==="bot"){x=ox+(n+.5)*scale;y=oy+farm.rows*scale+16;}
    else if(a[0]==="lft"){x=ox-16;y=oy+(n+.5)*scale;}
    else if(a[0]==="rgt"){x=ox+farm.cols*scale+16;y=oy+(n+.5)*scale;}
    else if(a[0]==="inner"){x=ox+(v+.5)*scale;y=oy+(n+.5)*scale;}else return;
    const letter=String.fromCharCode(65+i%26)+(i>=26?Math.floor(i/26):''),point=placeLabel(x,y,letter);
    p.push('<g class="landmark-key"><rect x="'+(point.x-point.bw/2)+'" y="'+(point.y-point.bh/2)+'" width="'+point.bw+'" height="'+point.bh+'" fill="white" stroke="#596359" stroke-dasharray="2 2"/><text x="'+point.x+'" y="'+(point.y+5)+'" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="16" fill="#303b32">'+letter+'</text></g>');
  });
  return p.join('')+'</svg>';
}

const DIARY_LABELS = {
  "simple": "ハタケボ シンプル",
  "diary": "ハタケボ ダイアリー",
  "choose": "印刷のデザイン",
  "simpleHint": "図と一覧を見比べる · A4横",
  "diaryHint": "野菜ごとに書き込む · A4縦",
  "scope": "畑の図、野菜ごとの記録欄、畝ごとの年間記録を印刷します。肥料やメモなどの共通の記録は各畝に掲載します。連作判定は含みません。",
  "previewNote": "用紙はA4縦向きです。記録が多い場合はページを追加します。カラー・白黒は印刷画面で選べます。",
  "snapshotScope": "保存した配置に含まれる記録だけを印刷します。現在の作業履歴は追加しません。",
  "loading": "印刷の準備をしています…",
  "error": "印刷の準備ができませんでした。シンプルを選ぶか、もう一度お試しください。",
  "retry": "もう一度試す",
  "mapPage": "畑のページ",
  "map": "畑の見取り図",
  "beds": "畝・区画",
  "mapHint": "図の番号で、野菜を植えた畝を確認できます。",
  "crops": "野菜の記録",
  "crop": "野菜名",
  "bed": "畝",
  "date": "日付",
  "record": "記録",
  "plant": "植え付け",
  "fertilizerGreen": "肥料・緑肥",
  "fertilizer": "肥料",
  "green": "緑肥",
  "harvest": "収穫",
  "end": "栽培の終了",
  "note": "メモ",
  "continued": "続き",
  "shared": "共通",
  "whole": "畑全体",
  "amount": "量",
  "total": "全区画合計",
  "unknownDate": "月日不明",
  "unknownDay": "日不明",
  "missingPlace": "場所未記入",
  "blank": "未記入",
  "yearHelp": "下線は記録した時点です。栽培期間は推測せず、記録のある月に表示しています。",
  "chartLabel": "1月から12月の記録。下線は記録した時点を示します。",
  "verbs": {
    "plant": "植付",
    "fertilizer": "肥料",
    "green": "緑肥",
    "harvest": "収穫",
    "end": "終了",
    "weed": "草抜き",
    "note": "メモ"
  }
};

/* Local-only Diary renderer. No storage writes or external services. */
const PRINT_SECURITY_META = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; style-src \'unsafe-inline\'; img-src data: blob:; base-uri \'none\'; form-action \'none\'">';
async function buildHatakeboDiary(model, helpers, title="", memo="") {
  const t=DIARY_LABELS, lang=document.documentElement.lang||"ja", safeTitle=title.trim()||model.farm.name;
  const monthName=m=>new Intl.DateTimeFormat(lang,{month:"short"}).format(new Date(2024,m-1,1));
  const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const farm=model.farm, year=Number(model.year), beds=Object.values(model.ridges), info=helpers.fieldInfo(farm);
  const landmarkKey=i=>String.fromCharCode(65+i%26)+(i>=26?Math.floor(i/26):'');
  const images=new Map();
  function icon(id,size=40,x=0,y=0){return helpers.icon(id,size,x,y).replace(/<image href="([^"]+)" width="([^"]+)" height="([^"]+)"\/>/g,(_,src,w,h)=>{if(!images.has(src))images.set(src,{id:'diary-art-'+images.size,w,h});return '<use href="#'+images.get(src).id+'"/>';});}
  const crop=b=>{const p=model.plantings[b.id],id=helpers.vid(p),v=id?helpers.vegetable(id):null;return {id,name:v?v.name:id||'',plant:p};};
  const knownEntries=helpers.timeline(farm,model.allRidges||model.ridges,model.history||{}).filter(x=>x.year===year).map((x,i)=>({...x,_order:i}));
  const entryOrder=(a,b)=>(a.month||13)-(b.month||13)||(a.day||32)-(b.day||32)||(a.createdAt||0)-(b.createdAt||0)||a._order-b._order;
  knownEntries.sort(entryOrder);
  function date(x){if(!x.month)return t.unknownDate;return cropDate(null,x.month,x.day)+(x.day?'':' ('+t.unknownDay+')');}
  const logDate=x=>x.month&&!x.day?'<span>'+e(monthName(x.month))+'</span><small>'+e(t.unknownDay)+'</small>':'<span>'+e(date(x))+'</span>';
  function map(){
    const w=beds.length>10?650:380,h=beds.length>10?490:235;
    const doc=new DOMParser().parseFromString(helpers.mapSVG(farm,beds,w,h),'image/svg+xml'),svg=doc.documentElement;
    const bg=svg.querySelector('rect');if(bg&&bg.getAttribute('width')==='100%')bg.remove();
    // Use the same ground and bed colors as Simple and the application map.
    const scale=Math.min((w-64)/farm.cols,(h-64)/farm.rows),ox=(w-farm.cols*scale)/2,oy=(h-farm.rows*scale)/2;
    // Sparse maps carry one crop illustration per bed, not a claim about plant counts.
    if(beds.length<=6){
      beds.forEach((b,i)=>{
        const rw=b.ridgeW||.6,bw=(b.orientation==='H'?b.gl:rw)*scale,bh=(b.orientation==='H'?rw:b.gl)*scale;
        const p=crop(b),cx=ox+b.gx*scale,cy=oy+b.gy*scale;
        if(bw<125||bh<32)return; // Small beds retain their readable number and full legend.
        const badge=svg.querySelector('[data-bed-number="'+(i+1)+'"]');if(badge)badge.remove();
        const group=doc.createElementNS('http://www.w3.org/2000/svg','g');group.setAttribute('class','diary-bed-crop');group.setAttribute('data-bed',b.id);
        const short=Array.from(p.name).length<=12?p.name:'',size=Math.min(44,bh-4),art=icon(p.id,size,cx-(short?64:size/2),cy-size/2);
        group.innerHTML='<circle cx="'+(cx-bw/2+15)+'" cy="'+cy+'" r="10" fill="white" stroke="#86917c"/><text x="'+(cx-bw/2+15)+'" y="'+(cy+4)+'" font-size="12" text-anchor="middle" font-family="sans-serif">'+(i+1)+'</text>'+art+(short?'<text x="'+(cx-9)+'" y="'+(cy+5)+'" font-family="sans-serif" font-size="16" fill="#294334">'+e(short)+'</text>':'');svg.append(group);
      });
    }
    return new XMLSerializer().serializeToString(svg);
  }
  const mapHTML=map();
  const landmarks=Object.values(farm.landmarks||{}).map((v,i)=>'<span><b>'+landmarkKey(i)+'</b> '+e(v.memo||v.label||'')+'</span>').join('');
  const plantingIds=new Map();
  for(const [rid,raw] of Object.entries((model.history||{})[year]||model.plantings||{})){
    const rec=typeof raw==='string'?{vid:raw}:raw;if(!rec)continue;
    (rec.past||[]).concat(rec.vid?[rec]:[]).forEach((p,i)=>{if(p.vid)plantingIds.set('crop-'+year+'-'+rid+'-'+i,p.vid);});
  }
  const planted=knownEntries.filter(x=>x.kind==='plant').map(x=>({...x,art:icon(plantingIds.get(x.id)||x.vid,46),bedNumber:beds.findIndex(b=>b.id===x.rid)+1}));
  const grid='<svg class="grid" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><pattern id="squares" width="5mm" height="5mm" patternUnits="userSpaceOnUse"><path d="M18.89764 0H0V18.89764" fill="none" stroke="#d5ddcd" stroke-width="0.55"/></pattern></defs><rect width="100%" height="100%" fill="url(#squares)"/></svg>';
  const style=`
    *{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#e7ebe4;color:#294334;font:11pt/1.5 "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif}h1,h2,p,figure,ol{margin:0}h1,h2{font-family:"Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif;font-weight:600}h1{font-size:25pt;line-height:1.35;overflow-wrap:anywhere}h2{font-size:14pt}button{font:inherit;cursor:pointer}
    .toolbar{padding:18px 24px;background:white;display:flex;align-items:center;justify-content:space-between;gap:16px}.toolbar p{font-size:14px}.toolbar button{padding:12px 22px;background:#294334;color:white;border:0;border-radius:5px}.spread{display:block;padding:0}.paper{margin:0 auto 18px}.screen-hidden{display:none!important}.memo-text{background:white;white-space:pre-wrap;overflow-wrap:anywhere;font-size:10pt}
    .paper{position:relative;isolation:isolate;flex:none;width:210mm;height:297mm;padding:17mm 16mm 15mm 24mm;background:white;display:flex;flex-direction:column;break-after:page;overflow:hidden}.paper:last-child{break-after:auto}.grid{position:absolute;left:24mm;top:17mm;width:170mm;height:265mm;z-index:-1;pointer-events:none}
    .pagehead{flex:none;background:white;padding-bottom:5mm;border-bottom:1px solid #82937d;margin-bottom:5mm}.overline{font-size:10pt;letter-spacing:.07em;display:flex;justify-content:space-between;gap:4mm;margin-bottom:2mm}.overline span:last-child{font-size:9pt;color:#53634d;letter-spacing:0}.pagebody{flex:1;min-height:0;position:relative}.pagefoot{flex:none;display:flex;justify-content:space-between;align-items:baseline;gap:4mm;padding-top:3mm;border-top:1px solid #a7b29c;background:white;font-size:8.5pt;color:#53634d}.pagefoot .folio{font:italic 12pt "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif}
    .meta{display:flex;gap:7mm;flex-wrap:wrap;font-size:10pt;padding:0 0 2mm;background:white}.garden-map{margin:2mm 0 1mm}.garden-map svg{display:block;width:100%;height:auto}.landmarks{display:flex;flex-wrap:wrap;gap:2mm 5mm;font-size:9pt}.landmarks span{background:white}.landmarks b{font-weight:600}.map-caption{font-size:9pt;color:#53634d;margin-top:2mm;display:table;background:white}
    .plant-key{list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4mm;margin-top:6mm;background:white}.plant-key li{display:flex;gap:2mm;overflow-wrap:anywhere}.plant-key b{font:italic 18pt "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif;line-height:1.2}.plant-key strong{display:block;font-size:10pt;font-weight:600}.plant-key span span{display:block;font-size:9pt}.map-writing{margin-top:7mm;min-height:36mm}.map-writing h2{display:table;background:white;padding-right:3mm;font:italic 16pt "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif}.map-writing p{display:table;background:white;margin-top:2mm;font-size:9pt;color:#53634d}
    .log-head,.log-row{display:grid;grid-template-columns:22mm minmax(0,1fr) 48mm;column-gap:4mm}.log-head{background:white;padding:0 0 3mm;font-size:10pt;border-bottom:1px solid #82937d}.log-row{border-bottom:1px solid #b6c0ae;min-height:24mm;padding:3mm 0;break-inside:avoid}.log-date{font-family:"Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif;font-size:13pt;line-height:1.4}.log-date span{background:white}.log-date small{display:table;background:white;font:9pt/1.4 sans-serif;margin-top:1mm}.log-text{white-space:pre-wrap;overflow-wrap:anywhere;font-size:10pt;line-height:1.55;align-self:start}.log-text span{background:white;box-decoration-break:clone;-webkit-box-decoration-break:clone}.log-place{display:table;background:white;font-size:9pt;margin-top:1mm;color:#53634d;overflow-wrap:anywhere}.blank-date{font:12pt "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif;color:#7b8870}.blank-row{height:28mm}.empty-note{font-size:10pt;background:white;padding:3mm 0}.continued{font-size:9pt;color:#53634d}.free-note{margin-top:5mm}.free-note h2{display:table;background:white;padding-right:4mm;font:italic 15pt "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif}.free-note p{font-size:9pt;display:table;background:white;color:#53634d}.legend-page .plant-key{grid-template-columns:repeat(2,minmax(0,1fr));gap:5mm}.legend-page li{min-height:12mm}
    .plant-key b{flex:none;white-space:nowrap}.plant-key li>span{min-width:0}
    .year-key{display:flex;gap:4mm;flex-wrap:wrap;background:white;font-size:9pt;margin-bottom:2mm}.year-key span{border-bottom:2mm solid var(--mark);line-height:1.3}.year-help{font-size:8.5pt;background:white;margin-bottom:4mm;color:#53634d}
    .bed-year{margin-bottom:4mm}.bed-year h2{font-size:12pt;background:white;padding:1mm 0;border-bottom:1px solid #82937d;display:flex;align-items:baseline;gap:3mm}.bed-year h2 em{font:italic 15pt "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif}.bed-year h2 small{font:9pt sans-serif;color:#53634d}.year-chart{display:block;width:100%;height:auto;background:#fff}.year-details{background:white;padding:1mm 0 2mm}.year-details .log-row{display:grid;grid-template-columns:18mm minmax(0,1fr);gap:2mm;min-height:0;padding:1mm 0;border:0}.year-details .log-date{font:9pt/1.5 sans-serif}.year-details .log-date small{font-size:8.5pt;margin:0}.year-details .log-text{font-size:9pt;line-height:1.5}.calendar-memo{margin-top:4mm}.calendar-memo h2{font:italic 15pt "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif;background:white;display:table;padding-right:3mm}
    .bed-year{margin-bottom:2mm}.year-help{margin-bottom:3mm}
    .map-page .pagehead{padding-bottom:3mm;margin-bottom:3mm}.map-page h1{font-size:23pt}.garden-overview{display:grid;grid-template-columns:100mm minmax(0,1fr);gap:6mm;margin-bottom:4mm;background:white;align-items:center}.garden-overview .garden-map{margin:0}.garden-overview .garden-map svg{max-height:63mm}.overview-info{font-size:10pt;line-height:1.65;min-width:0;overflow-wrap:anywhere}.overview-info h2{font-size:12pt;margin-bottom:2mm}.overview-size{font:14pt "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif;margin-bottom:1mm}.overview-info .landmarks{margin-top:3mm;font-size:9pt}.overview-info .map-caption{font-size:8.5pt;margin-top:3mm}
    .crop-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:3mm;background:white;padding-bottom:2mm;margin-bottom:2mm;border-bottom:1px solid #82937d}.crop-section-head h2{font-size:13pt}.crop-section-head p{font-size:8.5pt;color:#53634d}.crop-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3mm}.crop-card{height:72mm;min-width:0;border:1px solid #a7b29c;padding:3mm;background:white;display:flex;flex-direction:column;overflow:hidden}.crop-card-head{display:flex;align-items:center;gap:2mm;min-height:12mm;flex:none}.crop-card-head>svg{flex:none;width:12mm;height:12mm}.crop-card h3{font:600 12pt/1.4 "Yu Gothic","Hiragino Kaku Gothic ProN","Meiryo",Arial,sans-serif;margin:0;overflow-wrap:anywhere;min-width:0}.crop-card .crop-location{font-size:8.5pt;line-height:1.4;overflow-wrap:anywhere;margin:1mm 0}.crop-card .crop-planted{font-size:8.5pt;margin-bottom:2mm}.crop-card .crop-note{font-size:9pt;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;margin-bottom:2mm}.crop-card .crop-continued{font-size:8pt;color:#53634d}.crop-writing{flex:1;min-height:22mm;position:relative}.crop-writing svg{position:absolute;inset:0;width:100%;height:100%}.crop-writing-head{display:grid;grid-template-columns:12mm 1fr;font-size:8.5pt;line-height:5mm;color:#53634d;background:white;position:relative}.crop-writing-head span:last-child{padding-left:2mm}.crop-card.blank h3{font-size:10pt;font-weight:400;color:#53634d}.crop-page .crop-grid{margin-top:2mm}
    .crop-card{height:47mm;padding:2.5mm}.crop-card-head{min-height:7mm;gap:2mm}.crop-card-head>svg{width:7mm;height:7mm;background:#f4ecd4}.crop-card h3{font-size:10.5pt}.crop-card.blank h3{font-size:9pt}.crop-writing{min-height:16mm}.crop-card .crop-planted{margin-bottom:1mm}.crop-card.tall{height:110mm}.crop-note,.crop-location,.crop-planted{flex:none}
    .garden-overview.dense-map{grid-template-columns:1fr;gap:2mm}.dense-map .garden-map svg{max-height:none}.dense-map .overview-info h2{display:none}.dense-map .overview-info{display:flex;align-items:baseline;gap:3mm;flex-wrap:wrap}.dense-map .landmarks,.dense-map .map-caption{margin-top:0}
    @page{size:A4 portrait;margin:0}@media print{html,body{background:white}.toolbar{display:none}.spread{display:block;padding:0}.paper{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;box-shadow:none}}
    @media screen and (max-width:830px){.toolbar{flex-wrap:wrap}.spread{display:block;padding:0;overflow-x:auto}.paper{margin-bottom:18px}}
  `;
  const artDefs=()=>'<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+Array.from(images,([src,a])=>'<image id="'+a.id+'" href="'+src+'" width="'+a.w+'" height="'+a.h+'"/>').join('')+'</defs></svg>';
  const htmlStart=()=>'<html lang="'+e(lang)+'"><head><meta charset="utf-8">'+PRINT_SECURITY_META+'<meta name="viewport" content="width=device-width, initial-scale=1"><title>'+e(safeTitle)+' | '+e(t.diary)+'</title><style>'+style+'</style></head><body>'+artDefs();
  const paper=(heading,kind,content)=>'<section class="paper '+kind+'">'+grid+'<header class="pagehead"><div class="overline"><span>'+year+'</span><span>'+e(kind==='map-page'?t.mapPage:farm.name)+'</span></div>'+(heading?'<h1>'+e(heading)+'</h1>':'')+'</header><main class="pagebody">'+content+'</main><footer class="pagefoot"><span>Hatakebo</span><span class="folio"></span></footer></section>';
  const pages=[];
  const overview=(model.snapshot?'<p class="empty-note">'+e(t.snapshotScope)+(model.snapshot.farm?'':' '+e(PRINT_LABELS.legacyNote))+'</p>':'')+'<section class="garden-overview'+(beds.length>10?' dense-map':'')+'"><figure class="garden-map">'+mapHTML+'</figure><div class="overview-info"><h2>'+e(t.map)+'</h2><p class="overview-size">'+info.width+' m × '+info.height+' m</p><p>'+info.area+' m² · '+beds.length+' '+e(t.beds)+'</p><div class="landmarks">'+landmarks+'</div>'+(beds.length?'<p class="map-caption">'+e(t.mapHint)+'</p>':'')+'</div></section>';
  const cropHeading='<div class="crop-section-head"><h2>'+e(t.crops)+'</h2></div>';
  const writing='<div class="crop-writing"><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><pattern id="crop-lines" width="100%" height="6mm" patternUnits="userSpaceOnUse"><path d="M0 22.677H1000" stroke="#d5ddcd" stroke-width=".7"/></pattern></defs><rect width="100%" height="100%" fill="url(#crop-lines)"/><path d="M45.35 0V1000" stroke="#c8d2c0" stroke-width=".7"/></svg><div class="crop-writing-head"><span>'+e(t.date)+'</span><span>'+e(t.record)+'</span></div></div>';
  function cropCard(entry,note='',part=0){const tall=entry&&(Array.from(entry.name||'').length>28||Array.from(entry.place||'').length>28);return '<article class="crop-card'+(entry?'':' blank')+(tall?' tall':'')+'"'+(entry?' data-planting="'+e(entry.source+':'+entry.id)+'" data-card-part="'+part+'"':'')+'><div class="crop-card-head">'+(entry?entry.art:'')+'<h3>'+e(entry?entry.name:t.crop)+'</h3></div><p class="crop-location">'+(entry?(entry.bedNumber?String(entry.bedNumber).padStart(2,'0')+' · ':'')+e(entry.place||t.missingPlace):(t.bed+':'))+'</p><p class="crop-planted">'+(entry?(t.plant+' · ')+e(date(entry)):(t.plant+':　　 /　　 '))+(part?' <span class="crop-continued">'+e(t.continued)+'</span>':'')+'</p>'+(note?'<p class="crop-note">'+e(note)+'</p>':'')+writing+'</article>';}
  // Measure real typography on A4; paginate records instead of shrinking or losing them.
  const frame=document.createElement('iframe');frame.setAttribute('sandbox','allow-same-origin');frame.setAttribute('aria-hidden','true');frame.setAttribute('tabindex','-1');frame.style.cssText='position:fixed;left:-10000px;top:0;width:1200px;height:1400px;border:0';document.body.append(frame);
  const fd=frame.contentDocument;fd.open();fd.write(htmlStart()+'<div id="measure"></div></body></html>');fd.close();await fd.fonts.ready;
  const host=fd.getElementById('measure');
  function fits(content,title='',kind='log-page') {host.innerHTML=paper(title,kind,content);const body=host.querySelector('.pagebody');return body.scrollHeight<=body.clientHeight+1;}
  function logRow(entry,bodyText,part){return '<article class="log-row" data-entry="'+e(entry.source+':'+entry.id)+'" data-shared="'+!!entry.shared+'" data-part="'+part+'"><div class="log-date">'+logDate(entry)+(entry.shared?'<small>'+e(t.shared)+'</small>':'')+(part?'<small>'+e(t.continued)+'</small>':'')+'</div><p class="log-text"><span>'+e(bodyText)+'</span></p></article>';}
  const colors={plant:'#b5d7ae',fertilizer:'#efd18d',green:'#efd18d',harvest:'#efb4a8',end:'#d0d0cb',note:'#bcd4e4'};
  const category=x=>x.kind.startsWith('green')?'green':x.kind;
  function yearChart(parts){
    const width=640,step=width/12,top=23,lane=26,height=top+Math.max(1,parts.length)*lane+5;
    let svg='<svg class="year-chart" viewBox="0 0 '+width+' '+height+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+e(t.chartLabel)+'">';
    for(let m=0;m<=12;m++){const x=m*step;svg+='<path d="M'+x+' 0V'+height+'" stroke="#d9dfd3" stroke-width="0.8"/>';if(m<12)svg+='<text x="'+(x+step/2)+'" y="15" font-size="11" text-anchor="middle" fill="#53634d">'+e(monthName(m+1))+'</text>';}
    for(let i=0;i<=Math.max(1,parts.length);i++)svg+='<path d="M0 '+(top+i*lane)+'H640" stroke="#e3e7de" stroke-width="0.7"/>';
    parts.forEach((p,i)=>{
      const x=p.entry,cat=category(x),y=top+i*lane+17,col=colors[cat]||colors.note;
      const verb=x.continued?UX.continued:t.verbs[cat]||t.record;
      const name=x.name?Array.from(x.name).slice(0,10).join('')+(Array.from(x.name).length>10?'…':''):'';
      const label=(name?name+' · ':'')+verb+(p.part?' ('+t.continued+')':'');
      const tw=Array.from(label).reduce((n,c)=>n+(/[\x00-\x7f]/.test(c)?6:11),0);
      if(!x.month){svg+='<rect x="0" y="'+(y-15)+'" width="640" height="24" fill="white"/><text x="5" y="'+y+'" font-size="11" fill="#53634d">'+e(t.unknownDate)+' · '+e(label)+'</text>';return;}
      const days=new Date(year,x.month,0).getDate(),pos=(x.month-1+(x.day?(x.day-.5)/days:.5))*step;
      const tx=Math.max(4,Math.min(pos+7,width-tw-4));
      svg+='<path d="M'+tx+' '+(y+4)+'h'+tw+'" stroke="'+col+'" stroke-width="5"/><circle cx="'+pos+'" cy="'+(y+4)+'" r="3" fill="#294334"/><text x="'+tx+'" y="'+y+'" font-size="11" fill="#294334">'+e(label)+'</text>';
    });return svg+'</svg>';
  }
  const isWhole=place=>!place||[t.whole,String.fromCharCode(30033,20840,20307),"Whole garden","Seluruh kebun","Ca\u0142y ogr\u00f3d","Bustani nzima"].includes(place);
  const groups=beds.map((b,i)=>({key:'bed:'+b.id,name:b.name,num:String(i+1).padStart(2,'0'),entries:[]}));
  const sharedEntries=[];
  for(const entry of knownEntries){
    if(!entry.rid&&isWhole(entry.place)){sharedEntries.push({...entry,shared:true});continue;}
    // Resolve real bed IDs first. A legacy name is grouped only when unambiguous.
    const matches=entry.rid?groups.filter(g=>g.key==='bed:'+entry.rid):!isWhole(entry.place)?groups.filter(g=>g.name===entry.place):[];
    let group=matches.length===1?matches[0]:null;
    if(!group){const key=entry.rid?'past:'+entry.rid:!isWhole(entry.place)?'place:'+entry.place:'whole';group=groups.find(g=>g.key===key);if(!group){group={key,name:entry.place||t.whole,num:'',entries:[]};groups.push(group);}}
    group.entries.push(entry);
  }
  // Print shared events alongside every bed; never duplicate or rewrite stored records.
  // With no beds yet, retain the events without inventing a bed or an extra heading.
  if(!groups.length&&sharedEntries.length)groups.push({key:'unassigned',name:'',num:'',entries:[]});
  for(const group of groups)group.entries=group.entries.concat(sharedEntries).sort(entryOrder);
  function groupHTML(group,parts,continued){return '<section class="bed-year" data-group="'+e(group.key)+'">'+(group.name?'<h2>'+(group.num?'<em>'+group.num+'</em>':'')+e(group.name)+(continued?'<small>'+e(t.continued)+'</small>':'')+'</h2>':'')+yearChart(parts)+'<div class="year-details">'+parts.map(p=>logRow(p.entry,p.text,p.part)).join('')+'</div></section>';}
  try {
    // A separate writing card per planting instance; previous crops are not collapsed.
    function cardFits(html){host.innerHTML='<div class="crop-grid" style="width:170mm">'+html+'</div>';const card=host.querySelector('.crop-card');return card.scrollHeight<=card.clientHeight+1;}
    const cards=[];
    for(const entry of planted){
      let rest=Array.from(entry.note||''),part=0;
      do{
        if(cardFits(cropCard(entry,rest.join(''),part))){cards.push(cropCard(entry,rest.join(''),part));break;}
        let lo=1,hi=rest.length,best=0;
        while(lo<=hi){const mid=(lo+hi)>>1;if(cardFits(cropCard(entry,rest.slice(0,mid).join(''),part))){best=mid;lo=mid+1;}else hi=mid-1;}
        if(!best)throw Error('Planting heading is too large for a writing card: '+entry.id);
        cards.push(cropCard(entry,rest.slice(0,best).join(''),part++));rest=rest.slice(best);
      }while(rest.length);
    }
    // Keep spare writable cards on the first sheet without adding empty pages.
    while(cards.length<9||cards.length%3)cards.push(cropCard(null));
    let cardContent='',firstCardPage=true;
    const cardPageBody=items=>(firstCardPage?overview:'')+cropHeading+'<div class="crop-grid">'+items+'</div>';
    const flushCards=()=>{pages.push(paper(firstCardPage?safeTitle:'',firstCardPage?'map-page':'crop-page',cardPageBody(cardContent)));cardContent='';firstCardPage=false;};
    for(let i=0;i<cards.length;i+=3){const row=cards.slice(i,i+3).join('');if(cardContent&&!fits(cardPageBody(cardContent+row),firstCardPage?safeTitle:'',firstCardPage?'map-page':'crop-page'))flushCards();if(firstCardPage&&!cardContent&&!fits(cardPageBody(row),safeTitle,'map-page')){pages.push(paper(safeTitle,'map-page',overview));firstCardPage=false;}if(!fits(cardPageBody(cardContent+row),firstCardPage?safeTitle:'',firstCardPage?'map-page':'crop-page'))throw Error('Crop row overflow');cardContent+=row;}
    if(cardContent)flushCards();
    const head='<div class="year-key"><span style="--mark:#b5d7ae">'+e(t.plant)+'</span><span style="--mark:#efd18d">'+e(t.fertilizerGreen)+'</span><span style="--mark:#efb4a8">'+e(t.harvest)+'</span><span style="--mark:#bcd4e4">'+e(t.note)+'</span><span style="--mark:#d0d0cb">'+e(t.end)+'</span></div><p class="year-help">'+e(t.yearHelp)+'</p>';
    let content=head;
    const flush=()=>{pages.push(paper('','log-page',content));content=head;};
    for(const group of groups){
      let parts=[],continued=false;
      const appendGroup=()=>{content+=groupHTML(group,parts,continued);parts=[];continued=true;};
      for(const entry of group.entries){
        const full=(entry.continued?UX.continued:helpers.workTypes[entry.kind]||t.record)+(entry.name?'：'+entry.name:'')+(entry.amount?' （'+(entry.shared?t.total:t.amount)+'：'+entry.amount+'）':'')+(!entry.continued&&entry.note?'\n'+entry.note:'');
        let rest=Array.from(full),part=0;
        while(rest.length){
          const next={entry,text:rest.join(''),part};
          if(fits(content+groupHTML(group,parts.concat(next),continued))){parts.push(next);break;}
          if(parts.length){appendGroup();flush();continue;}
          if(content!==head){flush();continue;}
          let lo=1,hi=rest.length,best=0;
          while(lo<=hi){const mid=(lo+hi)>>1;if(fits(content+groupHTML(group,[{entry,text:rest.slice(0,mid).join(''),part}],continued))){best=mid;lo=mid+1;}else hi=mid-1;}
          if(!best)throw Error('Record cannot fit on A4: '+entry.id);
          parts.push({entry,text:rest.slice(0,best).join(''),part:part++});rest=rest.slice(best);appendGroup();flush();
        }
      }
      if(!parts.length&&group.entries.length)continue;
      if(!fits(content+groupHTML(group,parts,continued)))flush();
      appendGroup();
    }
    if(memo.trim()){
      let rest=Array.from(memo.trim());
      while(rest.length){let lo=1,hi=rest.length,best=0;while(lo<=hi){const mid=(lo+hi)>>1;if(fits(content+'<section class="calendar-memo"><h2>memo</h2><p class="memo-text">'+e(rest.slice(0,mid).join(''))+'</p></section>')){best=mid;lo=mid+1;}else hi=mid-1;}
        if(!best){if(content===head)throw Error('Memo overflow');flush();continue;}
        content+='<section class="calendar-memo"><h2>memo</h2><p class="memo-text">'+e(rest.slice(0,best).join(''))+'</p></section>';rest=rest.slice(best);if(rest.length)flush();
      }
    }
    if(!memo.trim()&&fits(content+'<section class="calendar-memo" style="min-height:18mm"><h2>memo</h2></section>'))content+='<section class="calendar-memo"><h2>memo</h2></section>';
    if(content!==head)flush();
    const numbered=pages.map((s,i)=>s.replace('<span class="folio"></span>','<span class="folio">'+(i+1)+' / '+pages.length+'</span>'));
    // Final strict overflow check, including the map and legends.
    for(const s of numbered){host.innerHTML=s;const body=host.querySelector('.pagebody');if(body.scrollHeight>body.clientHeight+1)throw Error('Page overflow');}
    return '<!doctype html>'+htmlStart()+'<nav class="toolbar screen-hidden"><button type="button" id="print-again">'+e(PRINT_LABELS.print.trim())+'</button><p>'+e(PRINT_LABELS.fallback)+'</p></nav><div class="spread">'+numbered.join('')+'</div></body></html>';
  } finally {frame.remove();}
}

function printDocument(model, title, memo) {
  const source=model.landSource||model.farm,all=model.allRidges||model.ridges;
  const landPrint=model.snapshot||!model.landSource?null:landIndex(source,all,landTimeline(source,all,model.history?.[source.id]||{}),model.soil?.[source.id],model.year);
  const t=PRINT_LABELS,e=escapePrint,farm=model.farm,beds=Object.values(model.ridges),info=printFieldInfo(farm),wide=true;
  const compact=wide&&beds.length<=6&&beds.every(b=>String(b.name).length<80&&String((model.plantings[b.id]||{}).note||'').length<160);
  const dense=beds.length>12;
  const lang=document.documentElement.lang||"ja",width=compact?520:wide?790:650,height=dense?500:compact?380:wide?235:240;
  const imageDefs=new Map();
  function icon(id){return vegetableMarkup(id,28).replace(/<image href="([^"]+)" width="([^"]+)" height="([^"]+)"\/>/g,function(_,src,w,h){if(!imageDefs.has(src))imageDefs.set(src,{id:"print-image-"+imageDefs.size,w,h});const ref=imageDefs.get(src);return '<use href="#'+ref.id+'"/>';});}
  const head='<tr>'+[t.number,t.bed,t.crop,t.date,t.rotation].map((s,i)=>'<th scope="col"'+(i===0?' class="number"':'')+'>'+e(s)+'</th>').join('')+'</tr>';
  const rows=beds.map((b,i)=>{
    const pl=model.plantings[b.id],vid=extractVid(pl),vg=vid?VM[vid]:null;
    const warn=model.snapshot?null:checkRot(farm.id,b.id,model.year,model.history,model.soil,model.ridges,landPrint);
    const warning=model.snapshot?"—":vg&&vg.custom?t.unknown:warn==="danger"?t.danger:warn==="caution"?t.caution:"—";
    const crop=vg?icon(vg.id)+'<span>'+e(vg.name)+'<small>'+e(vg.family||'')+'</small>'+(pl&&pl.note?'<small class="crop-note">'+e(pl.note)+'</small>':'')+'</span>':vid?e(vid):'—';
    return '<tr class="bed-row" data-bed="'+e(b.id)+'"><td class="number">'+(i+1)+'</td><td>'+e(b.name)+'</td><td><div class="crop">'+crop+'</div></td><td>'+e(pl&&pl.month?cropDate(null,pl.month,pl.day):'—')+'</td><td>'+e(warning)+'</td></tr>';
  }).join('');
  const landmarkLegend=Object.entries(farm.landmarks||{}).map(([k,item],i)=>'<li><b>'+String.fromCharCode(65+i%26)+(i>=26?Math.floor(i/26):'')+'</b> '+e(item.memo||item.label||'')+'</li>').join('');
  const stats='<aside class="field-info"><h2>'+e(t.details)+'</h2><dl><div><dt>'+e(t.dimensions)+'</dt><dd>'+info.width+' m × '+info.height+' m</dd></div><div><dt>'+e(t.area)+'</dt><dd>'+info.area+' m²</dd></div><div><dt>'+e(t.beds)+'</dt><dd>'+beds.length+'</dd></div></dl></aside>';
  const safeTitle=(title.trim()||farm.name),recordDate=model.snapshot?new Date(model.snapshot.ts):new Date();
  const stamp=(model.snapshot?t.saved:t.created)+' · '+recordDate.toLocaleDateString('ja-JP');
  return '<!doctype html><html lang="'+e(lang)+'"><head><meta charset="utf-8">'+PRINT_SECURITY_META+'<meta name="viewport" content="width=device-width, initial-scale=1"><title>'+e(safeTitle)+' — Hatakebo</title><style>'+`
    *{box-sizing:border-box}html,body{margin:0;padding:0}body{font:11pt/1.4 Arial,"Yu Gothic","Hiragino Kaku Gothic ProN",sans-serif;color:#26382e;background:#e9ece8}h1,h2,p,dl,dd,figure{margin:0}button{font:inherit;cursor:pointer}h1{font-size:25pt;line-height:1.3;font-weight:600;overflow-wrap:anywhere;white-space:pre-wrap}h2{font-size:12pt;font-weight:700}small{display:block;font-size:10pt;color:#4c564e}.sheet{width:${wide?'297':'210'}mm;min-height:${wide?'210':'297'}mm;padding:${wide?'12mm':'18mm 16mm 18mm 28mm'};margin:0 auto;background:white}.toolbar{padding:12px;position:sticky;top:0;background:white;border-bottom:1px solid #748477;z-index:1;max-width:100%;overflow-wrap:anywhere}.toolbar button{padding:10px 24px;background:#263f31;color:white;border:0;border-radius:4px}.toolbar p{font-size:14px;margin-top:8px}.eyebrow{display:flex;justify-content:space-between;gap:12px;font-size:10pt;letter-spacing:.03em;margin-bottom:8px}.document-header{border-bottom:2px solid #506551;padding-bottom:14px;margin-bottom:12px}.subtitle{margin-top:8px;overflow-wrap:anywhere;white-space:pre-wrap}.field-area{display:${wide?'grid':'block'};${wide?'grid-template-columns:minmax(0,3.4fr) minmax(0,1fr);gap:7mm;':''}break-inside:avoid;margin-bottom:16px}.map svg{display:block;width:100%;height:auto}.north{font-size:10pt;margin-bottom:4px}.field-info h2{margin-bottom:6px}.field-info dl{display:${wide?'block':'flex'};gap:20px;flex-wrap:wrap}.field-info dl>div{margin-bottom:8px}dt{font-size:10pt;color:#4c564e}dd{font-size:13pt;font-weight:600}.field-info{${wide?'padding-top:24px;':'border-bottom:1px solid #89958a;padding:10px 0 4px;margin-bottom:12px;'}}.legend{padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:4px 18px;margin:6px 0 10px;font-size:10pt}.legend li{overflow-wrap:anywhere;max-width:100%}.legend b{border:1px solid #687669;padding:0 4px}.notes{font-size:10pt;color:#4c564e;margin-bottom:18px}.notes p+p{margin-top:3px}.section-heading{display:flex;align-items:baseline;justify-content:space-between;gap:16px;border-bottom:1px solid #506551;padding:0 0 7px;margin-bottom:4px;break-after:avoid}.section-heading p{font-size:10pt}.crop{display:flex;align-items:center;gap:7px}.crop>svg{flex:0 0 28px}.crop span{min-width:0}.crop-note{white-space:pre-wrap}.crop small{margin-top:2px}table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:11pt}thead{display:table-header-group}th{font-size:10pt;text-align:left;border-bottom:1.5px solid #516452;padding:8px 6px}td{padding:7px 6px;border-bottom:1px solid #b4bcb4;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}tr{break-inside:avoid}th.number,td.number{width:10%;font-weight:bold;text-align:center}th:nth-child(2){width:21%}th:nth-child(3){width:31%}th:nth-child(4){width:18%}th:nth-child(5){width:20%}.memo{margin-top:14px;border-top:1.5px solid #516452;padding:12px 0;break-inside:avoid}.memo p{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:8px}.writing-row td{padding:1px 6px 10px;font-size:10pt;color:#4c564e}.writing-line{height:6mm;border-bottom:1px solid #919b91}footer{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #919b91;margin-top:20px;padding-top:8px;font-size:9pt;color:#4c564e;overflow-wrap:anywhere;break-inside:avoid}.empty{padding:16px 0}.screen-hidden{display:none}.compact .overview{float:left;width:46%;padding-right:4mm}.compact .field-area{display:block}.compact .field-info{padding-top:6px}.compact .field-info dl{display:flex;gap:16px}.compact footer{clear:both}.compact .section-heading{display:flex;align-items:baseline;gap:12px}.section-heading h2{flex-shrink:0}.compact .section-heading p{margin:0;text-align:right}.compact .notes{font-size:10pt}

    .sheet{position:relative;isolation:isolate}.paper-grid{position:absolute;top:${wide?'12mm':'18mm'};left:${wide?'12mm':'28mm'};width:calc(100% - ${wide?'24mm':'44mm'});height:calc(100% - ${wide?'24mm':'36mm'});z-index:-1;pointer-events:none}
    .document-header,.field-info,.section-heading,.bed-row,thead,footer{background:white}
    .compact .records{margin-left:50%}
    .notes:empty{display:none}.memo h2{display:table;background:white;padding-right:4mm}.memo p{background:white;padding:2mm 0}.legend li,.notes p{background:white}
    @page{size:A4 ${wide?'landscape':'portrait'};margin:12mm}
    @media print{html,body{background:white}.toolbar{display:none!important}.sheet{width:auto;min-height:0;padding:0;margin:0}.paper-grid{position:fixed;inset:0;width:100%;height:100%;z-index:-1}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.document-header{break-inside:avoid}a{color:inherit;text-decoration:none}footer{margin-top:3px;padding-top:2px;font-size:8.5pt;line-height:1.2;break-before:avoid}}
  `+'</style></head><body>'+('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+Array.from(imageDefs.entries()).map(([src,a])=>'<image id="'+a.id+'" href="'+src+'" width="'+a.w+'" height="'+a.h+'"/>').join('')+'</defs></svg>')+'<div class="toolbar screen-hidden"><button type="button" id="print-again">'+e(t.print.trim())+'</button><p>'+e(t.fallback)+'</p></div><main class="sheet '+'practical'+(compact?' compact':'')+(dense?' dense':'')+'"><svg class="paper-grid" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><pattern id="paper-squares" width="5mm" height="5mm" patternUnits="userSpaceOnUse"><path d="M18.89764 0H0V18.89764" fill="none" stroke="#d9ded5" stroke-width="0.6"/></pattern></defs><rect width="100%" height="100%" fill="url(#paper-squares)"/></svg><header class="document-header"><div class="eyebrow"><span>'+model.year+'</span></div><h1>'+e(safeTitle)+'</h1>'+(safeTitle!==farm.name?'<p class="subtitle">'+e(farm.name)+'</p>':'')+'</header><div class="overview"><section class="field-area"><figure><div class="map">'+printMapSVG(farm,beds,width,height)+'</div></figure>'+stats+'</section>'+(landmarkLegend?'<ul class="legend">'+landmarkLegend+'</ul>':'')+'<div class="notes">'+(model.snapshot?'<p>'+e(t.snapshotNote)+'</p>':'')+(model.snapshot&&!model.snapshot.farm?'<p>'+e(t.legacyNote)+'</p>':'')+'</div></div><div class="records">'+(beds.length?'<section><div class="section-heading"><h2>'+e(t.list)+'</h2><p>'+e(t.numbers)+'</p></div><table><thead>'+head+'</thead><tbody>'+rows+'</tbody></table></section>':'<p class="empty">'+e(t.empty)+'</p>')+(memo.trim()?'<section class="memo"><h2>'+e(t.memo)+'</h2><p>'+e(memo.trim())+'</p></section>':'')+'</div><footer><span>Hatakebo</span><span>'+e(stamp)+'</span></footer></main></body></html>';
}

function diaryPrintDocument(model,title,memo) {
  const diaryModel={...model,history:model.snapshot?{[model.year]:model.plantings}:model.history[model.farm.id]||{},farm:model.snapshot?{...model.farm,journal:model.snapshot.farm?.journal||[]}:model.farm};
  return buildHatakeboDiary(diaryModel,{fieldInfo:printFieldInfo,mapSVG:printMapSVG,icon:vegetableMarkup,vid:extractVid,vegetable:id=>VM[id],timeline:landTimeline,workTypes:WORK_TYPES},title,memo);
}

function PrintDocumentPreview({html,wide}) {
  const frame=useRef(null),host=useRef(null),[box,setBox]=useState({scale:1,height:500});
  const width=(wide?297:210)*96/25.4;
  function measure(){if(!host.current||!frame.current||!frame.current.contentDocument)return;const scale=Math.min(1,host.current.clientWidth/width),sheet=frame.current.contentDocument.querySelector('.sheet,.spread');if(sheet)setBox({scale,height:Math.ceil(sheet.scrollHeight*scale)+2});}
  useEffect(()=>{const ro=new ResizeObserver(measure);if(host.current)ro.observe(host.current);return()=>ro.disconnect();},[width,html]);
  return <div ref={host} style={{width:"100%",overflow:"hidden",height:box.height,background:"white",border:"1px solid #abb7ac"}}><iframe ref={frame} title={PRINT_LABELS.preview} srcDoc={html} sandbox="allow-same-origin" onLoad={measure} style={{display:"block",border:0,width:width,height:Math.max(1200,box.height/box.scale),transform:"scale("+box.scale+")",transformOrigin:"top left",pointerEvents:"none"}} tabIndex={-1}/></div>;
}



function PrintModal({farm,year,farms,plantings,ridges,soil,snapOverride,onClose}) {
  const t=PRINT_LABELS,d=DIARY_LABELS,[selYear,setSelYear]=useState(snapOverride?snapOverride.year:year),[title,setTitle]=useState(""),[memo,setMemo]=useState(snapOverride?snapOverride.note||"":""),[design,setDesign]=useState("practical"),[retry,setRetry]=useState(0),[prepared,setPrepared]=useState(null),dialog=useRef(null);
  const source=farms.find(f=>f.id===farm.id)||farm,activeFarm=snapOverride&&snapOverride.farm?snapOverride.farm:geometryAt(source,selYear);
  const model=useMemo(()=>({landSource:source,farm:activeFarm,year:selYear,ridges:snapOverride?snapOverride.ridges||{}:bedsAt(ridges[farm.id],selYear),allRidges:snapOverride?snapOverride.ridges||{}:ridges[farm.id]||{},plantings:snapOverride?snapOverride.plantings||{}:(plantings[farm.id]||{})[selYear]||{},snapshot:snapOverride,history:plantings,soil}),[source,selYear,snapOverride,ridges,plantings,soil]);
  const years=Array.from(new Set([year,selYear,...Object.keys(plantings[farm.id]||{}).map(Number),...(source.journal||[]).map(entry=>Number(entry.year)).filter(y=>Number.isInteger(y)&&y>=1900),...Object.keys(source.versions||{}).map(Number).filter(y=>y>=1900)])).sort((a,b)=>b-a);
  const request=useMemo(()=>({model,design,title,memo,retry}),[model,design,title,memo,retry]);
  const html=prepared?.request===request?prepared.html:"",failed=prepared?.request===request&&prepared.error;
  useEffect(()=>{  let cancelled=false;const timer=setTimeout(async()=>{try{if(window.hatakeboLoadArt&&!await window.hatakeboLoadArt())throw Error('art');
    if(cancelled)return;
    const html=design==="diary"?await diaryPrintDocument(model,title,memo):printDocument(model,title,memo);if(!cancelled)setPrepared({request,html});}catch(error){if(!cancelled)setPrepared({request,html:"",error:true});}},80);return()=>{cancelled=true;clearTimeout(timer);};},[request]);
  useEffect(()=>{  const old=document.activeElement;dialog.current.focus();function keys(e){if(e.key==="Escape")onClose();if(e.key!=="Tab")return;const list=Array.from(dialog.current.querySelectorAll('button,input,select,textarea,summary')).filter(el=>el.getClientRects().length);const first=list[0],last=list[list.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialog.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}const el=dialog.current;el.addEventListener('keydown',keys);return()=>{el.removeEventListener('keydown',keys);if(old&&old.isConnected)old.focus();};},[]);
  async function openPrint(autoPrint){
    if(!html)return;
    const w=window.open('','_blank','width=1120,height=800');if(!w){alert(t.popup);return;}
    w.document.open();w.document.write(html);w.document.close();
    w.document.querySelector('.toolbar').classList.remove('screen-hidden');
    const print=()=>{try{w.focus();w.print();}catch(err){w.document.querySelector('.toolbar p').textContent=t.fallback;}};
    w.document.getElementById('print-again').addEventListener('click',print);
    /* Embedded SVG images are data URLs. Wait for decoding before invoking print. */
    await Promise.all(Array.from(w.document.querySelectorAll('svg image')).map(el=>new Promise(resolve=>{const img=new w.Image();img.onload=img.onerror=resolve;img.src=el.getAttribute('href')||el.getAttribute('xlink:href');if(img.complete)resolve();})));
    if(w.document.fonts)await w.document.fonts.ready;
    if(!w.closed){w.document.documentElement.dataset.printReady='true';if(autoPrint)w.requestAnimationFrame(()=>w.requestAnimationFrame(print));}
  }
  
  const button={minHeight:44,padding:"10px 18px",border:"1px solid "+C.inkBorder,background:"white",color:C.ink,fontSize:16,cursor:"pointer",borderRadius:5};
  return <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:100,background:"rgba(28,32,26,.55)",display:"flex",justifyContent:"center",alignItems:"center",padding:"12px"}}>
    <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="print-heading" tabIndex={-1} onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:1000,maxHeight:"calc(96dvh / var(--ui-scale, 1))",display:"flex",flexDirection:"column",background:C.paper,color:C.ink,borderRadius:8,boxShadow:"0 12px 45px #0004",minHeight:0}}>
      <header style={{padding:"14px 18px",display:"flex",alignItems:"center",gap:12,borderBottom:"1px solid "+C.inkLine,flexShrink:0}}><h2 id="print-heading" style={{fontSize:20,margin:0,flex:1}}>{t.preview}</h2><button style={button} onClick={onClose} aria-label={t.close}>×</button></header>
      <div style={{overflowY:"auto",padding:"16px 18px",minHeight:0}}>
        <fieldset style={{border:0,padding:0,margin:"0 0 14px",minWidth:0}}><legend style={{fontSize:16,marginBottom:8}}>{d.choose}</legend><div style={{display:"flex",flexWrap:"wrap",gap:10}}>{["practical","diary"].map(value=><label key={value} style={{flex:"1 1 230px",minWidth:0,display:"flex",alignItems:"center",gap:10,padding:12,border:"2px solid "+(design===value?C.ink:C.inkLine),borderRadius:6,background:"white",cursor:"pointer"}}><input type="radio" name="print-design" value={value} checked={design===value} onChange={()=>setDesign(value)} style={{width:20,height:20,flexShrink:0}}/><svg width="56" height="52" viewBox="0 0 64 56" aria-hidden="true" style={{flexShrink:0}}><rect x={value==="diary"?14:3} y="3" width={value==="diary"?36:58} height="48" fill="#faf9f3" stroke="#85917d"/>{value==="diary"?<g stroke="#a7b29c" fill="none"><rect x="18" y="8" width="13" height="12"/>{[25,33,41].map(y=>[18,28,38].map(x=><rect key={x+":"+y} x={x} y={y} width="8" height="6"/>))}</g>:<g stroke="#a7b29c" fill="none"><rect x="8" y="10" width="24" height="30"/>{[15,24,33].map(y=><path key={y} d={"M11 "+y+"h18 M37 "+y+"h18"}/>)}</g>}</svg><span style={{minWidth:0,overflowWrap:"anywhere"}}><strong style={{display:"block",fontSize:16}}>{value==="diary"?d.diary:d.simple}</strong><span style={{display:"block",fontSize:13,lineHeight:1.5,marginTop:4}}>{value==="diary"?d.diaryHint:d.simpleHint}</span></span></label>)}</div></fieldset>
        <p style={{margin:"0 0 14px",fontSize:15,lineHeight:1.7}}>{design==="diary"?(snapOverride?d.snapshotScope:d.scope):t.scope}</p>
        <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",marginBottom:12}}><span style={{fontSize:16,overflowWrap:"anywhere"}}>{activeFarm.name}</span>{!snapOverride?<label style={{display:"flex",alignItems:"center",gap:8,fontSize:15}}>{t.year}<select aria-label={t.year} style={{...button,padding:"8px"}} value={selYear} onChange={e=>setSelYear(Number(e.target.value))}>{years.map(y=><option key={y} value={y}>{y}</option>)}</select></label>:<span>{selYear} · {t.snapshot}</span>}</div>
        <details style={{borderTop:"1px solid "+C.inkLine,borderBottom:"1px solid "+C.inkLine,padding:"12px 0",marginBottom:16}}><summary style={{cursor:"pointer",fontSize:16}}>{t.options}</summary><label style={{display:"block",fontSize:15,marginTop:12}}>{t.title}<input maxLength={100} value={title} placeholder={activeFarm.name} onChange={e=>setTitle(e.target.value)} style={{display:"block",width:"100%",fontSize:16,padding:10,marginTop:4}}/></label><label style={{display:"block",fontSize:15,marginTop:12}}>{t.memo}<textarea aria-label={t.memo} maxLength={400} rows={3} value={memo} onChange={e=>setMemo(e.target.value)} style={{display:"block",width:"100%",fontSize:16,padding:10,marginTop:4,resize:"vertical"}}/></label></details>
        <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:12,marginBottom:12}}><p style={{flex:"1 1 150px",minWidth:0,fontSize:14,lineHeight:1.6,margin:0}}>{design==="diary"?d.previewNote:t.previewNote}</p><button style={{...button,opacity:html?1:.5}} disabled={!html} onClick={()=>openPrint(false)}>{t.open}</button></div>
        {html?<PrintDocumentPreview key={design} html={html} wide={design==="practical"}/>:<div role={failed?"alert":"status"} style={{padding:20}}>{failed?d.error:d.loading}{failed&&<button style={{...button,display:"block",marginTop:12}} onClick={()=>setRetry(x=>x+1)}>{d.retry}</button>}</div>}
      </div>
      <footer style={{padding:"12px 18px",borderTop:"1px solid "+C.inkLine,display:"flex",gap:10,flexShrink:0}}><button style={{...button,flex:1}} onClick={onClose}>{t.close}</button><button style={{...button,flex:2,background:C.ink,color:"white",fontWeight:"bold",opacity:html?1:.5}} disabled={!html} onClick={()=>openPrint(true)}>{t.print}</button></footer>
    </div>
  </div>;
}


    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(<RecordBoundary><SecureRecordApp /></RecordBoundary>);
  
