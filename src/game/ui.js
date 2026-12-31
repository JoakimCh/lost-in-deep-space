import { helpPage, keysOf } from './help.js'
import { BUILD } from '../build.js'
import { Gfx, DIALS, PRESETS } from '../render/gfx.js'
import { SEEDS } from './grow.js'
import { book } from './sketch.js'
import { SIGNS } from './chalk.js'
import { NEWS } from './news.js'
import { TAPES } from './tapes.js'
import { hours } from './death.js'
import { GUNS } from '../ship/guns.js'
import { EASY, MAX, kilos } from './pack.js'
import { zone, setZone } from './input.js'

const icon = shapes => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes}</svg>`

export const ICON = {
  hand: icon(
    '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2 6.500-5.500 6.500S7 18.500 5.300 15l-1.500-3a1.400 1.400 0 0 1 2.400-1.400L8 13"/>'
  ),
  gun: icon('<path d="M3 7h17v4h-8l-1.500 3H8l-1.500 5.500H3L4.500 11H3zM11.500 14l1.500-3"/>'),
  lamp: icon('<path d="M3 9.500h9l3.500-2.500v10L12 14.500H3zM18.500 12H22m-4-5 2.500-2M18 17l2.500 2"/>'),
  jump: icon('<path d="m6 12 6-6 6 6M12 6v9M5 20h14"/>'),
  duck: icon('<path d="m6 7 6 5 6-5M6 13l6 5 6-5"/>')
}

const CSS = `
  :root {
    --ink: #d9d6c8;
    --dim: #8d8c80;
    --grn: #8dffb0;
    --rust: #c8703a;
    --pad: max(14px,env(safe-area-inset-left))
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent }
  html,body {
    margin: 0;
    height: 100%;
    background: #050605;
    overflow: hidden;
    overscroll-behavior: none;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    font: 15px/1.5 "Avenir Next Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif;
    color: var(--ink)
  }
  #c { position: fixed; inset: 0; width: 100%; height: 100%; display: block }
  button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer }
  button:focus-visible { outline: 2px solid var(--grn); outline-offset: 2px }
  .full { position: fixed; inset: 0 }
  .hide { display: none!important }
  #title {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 7vh var(--pad) 8vh max(7vw,var(--pad));
    background: linear-gradient(transparent 20%,rgba(3,4,3,.82));
    gap: 14px;
    z-index: 9
  }
  #build { font-size: 13px; color: #a3a295 }
  #build .btn { margin-left: 8px }
  #key { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 14px }
  #key span { display: flex; align-items: center; gap: 6px }
  #near #key i { width: 14px; height: 14px; border-radius: 3px; border: 1px solid #8a897c }
  #title.boot { background: #050605 }
  #title h1 {
    font-size: clamp(38px,8.5vw,104px);
    line-height: .92;
    font-weight: 300;
    letter-spacing: .01em;
    margin: 0;
    text-wrap: balance
  }
  #title p { max-width: 46ch; margin: 0; color: #b7b5a7 }
  #title .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 8px }
  .btn { border: 1px solid #6a6a5e; padding: 11px 20px; min-height: 44px; background: rgba(10,12,10,.55) }
  @media (hover:hover) {
    .btn:hover { background: #d9d6c8; color: #111 }
  }
  .btn.pri { background: #d9d6c8; color: #0b0c0a; border-color: #d9d6c8 }
  .btn[disabled] { opacity: .4 }
  #bar { position: relative; overflow: hidden; height: 42px; width: min(340px,70vw) }
  #bar canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100% }
  #bar .line { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: #2a2c28 }
  #bar.ship .line { background: none }
  #bar.ship .line i { display: none }
  #bar i { display: block; height: 100%; background: var(--ink) }
  #bar i,#bar .on { transform: translateX(-100%); transition: transform linear 0s }
  #bar .on { position: absolute; inset: 0; overflow: hidden }
  #bar .on canvas { transform: translateX(100%); transition: transform linear 0s }
  #status { color: var(--dim) }
  select {
    font: inherit;
    background: #111310;
    color: var(--ink);
    border: 1px solid #6a6a5e;
    padding: 9px;
    min-height: 44px
  }
  #dead {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    text-align: center;
    padding: max(5vh,env(safe-area-inset-top)) var(--pad) max(6vh,env(safe-area-inset-bottom));
    z-index: 8;
    opacity: 0;
    transition: opacity 1.6s;
    background: linear-gradient(rgba(3,4,3,.55),transparent 22%,transparent 62%,rgba(3,4,3,.8));
    text-shadow: 0 1px 8px #000,0 0 2px #000
  }
  #dead.on { opacity: 1 }
  #dead b { display: block; font-size: 40px; font-weight: 600; line-height: 1.1 }
  #dead p { font-size: 21px; line-height: 1.35; max-width: 34ch; margin: 0 auto 8px; text-wrap: balance }
  #dead small { display: block; color: #c9c6b8 }
  #dead .btn { margin-top: 18px; text-shadow: none }
  .dying #hud { opacity: 0; transition: opacity .4s; visibility: hidden }
  #goals {
    position: absolute;
    left: var(--pad);
    top: max(14px,env(safe-area-inset-top));
    display: grid;
    gap: 8px;
    max-width: min(60vw,320px);
    text-shadow: 0 1px 6px #000,0 0 2px #000
  }
  #goals div {
    display: flex;
    gap: 10px;
    align-items: center;
    opacity: 0;
    transform: translateX(-10px);
    transition: opacity .8s,transform .8s
  }
  #goals .on { opacity: 1; transform: none }
  #goals i {
    flex: none;
    width: 12px;
    height: 12px;
    border: 1.5px solid #d9d6c8;
    border-radius: 2px;
    position: relative
  }
  #goals .done i::after {
    content: '';
    position: absolute;
    left: 2px;
    top: -4px;
    width: 5px;
    height: 11px;
    border: solid var(--grn);
    border-width: 0 2px 2px 0;
    transform: rotate(40deg)
  }
  #goals .done span { color: #b7b5a7; text-decoration: line-through; text-decoration-thickness: 1px }
  #hud { pointer-events: none; z-index: 3 }
  #dot {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 4px;
    height: 4px;
    margin: -2px;
    border-radius: 50%;
    background: #fff;
    opacity: .35
  }
  #dot.on { opacity: .95; transform: scale(1.6) }
  #prompt {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(50% + 26px);
    text-align: center;
    text-shadow: 0 1px 6px #000,0 0 2px #000
  }
  #prompt b { font-weight: 600 }
  #prompt small { display: block; color: #b7b5a7 }
  #msg {
    position: absolute;
    left: 50%;
    bottom: 21%;
    transform: translateX(-50%);
    width: min(90vw,54ch);
    text-align: center;
    font-size: 17px;
    text-shadow: 0 1px 8px #000,0 0 2px #000;
    opacity: 0;
    transition: opacity .8s;
    text-wrap: balance
  }
  #msg.on { opacity: 1 }
  #vit div { transition: opacity .9s }
  #vit .off { display: none!important }
  #vit {
    position: absolute;
    left: var(--pad);
    bottom: max(16px,env(safe-area-inset-bottom));
    display: grid;
    gap: 5px;
    transition: opacity 1.2s
  }
  #vit div {
    display: grid;
    grid-template-columns: 62px 92px;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    line-height: 1.1;
    text-shadow: 0 0 4px #000
  }
  #vit i { height: 3px; background: rgba(255,255,255,.16); display: block }
  #vit i u { display: block; height: 100%; background: var(--ink) }
  #vit .low { color: #ffb08a }
  #vit .low u { background: var(--rust) }
  #top {
    position: absolute;
    right: max(14px,env(safe-area-inset-right));
    top: max(12px,env(safe-area-inset-top));
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    pointer-events: auto
  }
  #top button { border: 1px solid rgba(217,214,200,.25) }
  #top #mini {
    width: 148px;
    height: 148px;
    padding: 0;
    border-radius: 50%;
    overflow: hidden;
    background: rgba(6,8,6,.55)
  }
  #place {
    font-size: 13px;
    line-height: 1.3;
    text-align: right;
    text-shadow: 0 0 4px #000,0 0 2px #000;
    color: var(--ink);
    text-transform: capitalize;
    white-space: pre-line
  }
  #stops { display: grid; gap: 0; max-width: 640px }
  #stops button {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 16px;
    text-align: left;
    padding: 12px 0;
    min-height: 52px;
    border-bottom: 1px solid #2b2d28
  }
  #stops small { color: #a3a295 }
  #stops button:hover b { text-decoration: underline }
  #mini canvas { width: 100%; height: 100%; display: block }
  .touchui #top #mini { width: 104px; height: 104px }
  .scope #hud::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle closest-side,transparent 88%,rgba(2,3,2,.75) 95%,#020302 99%)
  }
  .scope :is(#dot,#vit,#top,#prompt,#ammo) { opacity: 0!important }
  .post { max-width: 640px }
  .post .scr {
    background: #010402;
    border: 1px solid #1c5a35;
    border-radius: 12px;
    padding: 14px 18px;
    color: var(--grn);
    font-family: "VT323","IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace;
    white-space: pre;
    text-shadow: 0 0 7px rgba(90,255,150,.6)
  }
  .post .scr b { display: block; font-weight: 400; font-size: clamp(30px,8vw,46px); line-height: 1.25 }
  .post .scr small { display: block; font-size: 17px; min-height: 1.4em }
  .post .keys { display: grid; grid-template-columns: repeat(7,1fr); gap: 6px; margin: 12px 0 }
  .post .keys .btn { padding: 8px 0 }
  .post .btn:disabled { opacity: .3 }
  .post .row { display: flex; flex-wrap: wrap; gap: 10px }
  .in>.row { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0 }
  .book figure.big { grid-column: 1/-1 }
  .book button { all: unset; display: block; cursor: pointer }
  .book button:focus-visible { outline: 2px solid var(--ink) }
  .chalk { display: flex; gap: 6px; flex-wrap: wrap; margin: 6px 0 }
  .chalk .btn { min-width: 46px; min-height: 46px; padding: 0; font-size: 20px }
  .chalk [aria-pressed] { background: var(--ink); color: #111 }
  #flash { position: fixed; inset: 0; z-index: 5; pointer-events: none; background: #d8fff4; opacity: 0 }
  #flash.on { animation: flash 1.5s ease-out }
  @keyframes flash {
    0% { opacity: 0 }
    18% { opacity: 1 }
    100% { opacity: 0 }
  }
  .dev .row { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin: 10px 0 }
  .dev .chips { display: flex; flex-wrap: wrap; gap: 6px }
  .dev .chips .btn { padding: 8px 12px }
  .dev p { margin: 4px 0 10px; color: #b7b5a7; max-width: 64ch }
  .dev input:not([type=checkbox]),.dev textarea {
    font: inherit;
    font-size: 16px;
    background: #111310;
    color: var(--ink);
    border: 1px solid #6a6a5e;
    padding: 9px 12px;
    min-height: 44px;
    width: min(100%,420px);
    user-select: text;
    -webkit-user-select: text
  }
  .dev textarea { width: 100%; font-size: 14px }
  .dev input[type=checkbox] { width: 22px; height: 22px; accent-color: #d9d6c8 }
  .dev label { display: flex; align-items: center; gap: 10px; min-height: 44px }
  .dials {
    display: grid;
    grid-template-columns: repeat(auto-fit,minmax(min(100%,270px),1fr));
    gap: 4px 40px;
    margin-top: 14px
  }
  .dials label { justify-content: space-between }
  .decks {
    display: grid;
    grid-template-columns: repeat(auto-fill,minmax(52px,1fr));
    gap: 6px;
    max-width: 640px;
    margin: 14px 0
  }
  .decks .btn { padding: 8px 0; color: #8d8c80 }
  .decks .been { color: var(--ink); border-color: #a3a295 }
  .decks .here { background: #d9d6c8!important; color: #111; opacity: 1!important }
  #crt .cam {
    display: block;
    width: min(100%,780px,96vh);
    aspect-ratio: 8/5;
    margin: 0 0 14px;
    border: 1px solid #1c5a35;
    border-radius: 14px
  }
  #crt .cam+pre { display: none }
  #crt .pad { margin: 0 0 14px }
  #crt .pad button { flex: 1; min-height: clamp(48px,9vh,76px); font-size: 20px; touch-action: none }
  #crt[data-hue=amber] { color: #ffc163; text-shadow: 0 0 7px rgba(255,170,60,.6) }
  #crt[data-hue=white] { color: #d5e9ff; text-shadow: 0 0 7px rgba(150,200,255,.6) }
  #mapbox { display: grid; grid-template-columns: minmax(0,1fr) 270px; gap: 24px; height: 100% }
  #mapview { position: relative; min-height: 0; background: #0b0d0a; border: 1px solid #2b2d28 }
  #bigmap { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: grab }
  #mapctl {
    position: absolute;
    left: 10px;
    top: 10px;
    right: 10px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    pointer-events: none
  }
  #mapctl .btn { padding: 0 12px; min-width: 44px; pointer-events: auto }
  #mapctl b { font-weight: 600; margin-right: 8px; text-shadow: 0 0 4px #000 }
  .panel.map { overflow: hidden; padding-bottom: max(14px,env(safe-area-inset-bottom)) }
  .map .in { max-width: 1500px; height: 100%; display: flex; flex-direction: column }
  .map header { margin-bottom: 10px }
  #mapbox { flex: 1; min-height: 0 }
  #near { overflow: auto; touch-action: pan-y }
  #near h3 { margin-top: 0 }
  #near button {
    display: grid;
    grid-template-columns: 26px 1fr auto;
    gap: 8px;
    align-items: center;
    width: 100%;
    min-height: 44px;
    text-align: left;
    border-bottom: 1px solid #2b2d28
  }
  #near i {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    color: #0b0c0a;
    font: 700 12px/22px system-ui;
    text-align: center
  }
  #near small,#near p { color: #a3a295; font-size: 14px }
  @media (max-width:640px) {
    #mapbox {
      grid-template-columns: minmax(0,1fr);
      grid-template-rows: minmax(0,1.5fr) minmax(0,1fr);
      gap: 14px
    }
  }
  @media (max-height:480px) {
    .panel.map { padding-top: 10px }
    .map header { margin-bottom: 6px }
    #mapbox { grid-template-columns: minmax(0,1fr) 230px }
  }
  .touch { position: absolute; pointer-events: auto; touch-action: none }
  #look { inset: 0 }
  #act {
    right: max(16px,env(safe-area-inset-right));
    bottom: max(18px,env(safe-area-inset-bottom));
    width: 210px;
    height: 210px;
    pointer-events: none
  }
  #act button {
    position: absolute;
    display: grid;
    place-items: center;
    pointer-events: auto;
    touch-action: none;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: rgba(8,10,8,.34);
    border: 1px solid rgba(217,214,200,.26);
    transition: opacity .16s,background .16s
  }
  #act svg {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: .85
  }
  #b-jump { right: 0; bottom: 0 }
  #act #b-jump { width: 76px; height: 76px }
  #b-jump svg { width: 32px; height: 32px }
  #b-jump svg+svg,.low #b-jump svg:first-child { display: none }
  .low #b-jump svg+svg { display: block }
  .hop #act #b-jump { border-color: rgba(217,214,200,.8); background: rgba(217,214,200,.2) }
  #act #b-use {
    right: 0;
    bottom: 92px;
    width: 70px;
    height: 70px;
    background: rgba(217,214,200,.2);
    border-color: rgba(217,214,200,.6)
  }
  #b-use svg { width: 31px; height: 31px }
  #b-lamp { right: 92px; bottom: 0 }
  #act #b-gun { right: 86px; bottom: 70px; width: 58px; height: 58px }
  #act #b-use { opacity: 0; pointer-events: none }
  .aim #act #b-use { opacity: 1; pointer-events: auto }
  .sights #dot { opacity: 0!important }
  .sights.mp7 #dot { width: 4px; height: 4px; margin: -2px; background: #ff3a22; border: 0; opacity: .95!important }
  #b-gun { display: none!important }
  .armed #b-gun { display: grid!important }
  .sights #act #b-gun { box-shadow: 0 0 0 4px rgba(217,214,200,.4) }
  .lit #b-lamp,.low #act #b-jump,.drawn #act #b-gun { background: rgba(217,214,200,.82); color: #111 }
  #nub {
    position: absolute;
    width: 112px;
    height: 112px;
    margin: -56px;
    border-radius: 50%;
    border: 1px solid rgba(217,214,200,.28);
    display: none
  }
  #nub i {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 46px;
    height: 46px;
    margin: -23px;
    border-radius: 50%;
    background: rgba(217,214,200,.28)
  }
  #page {
    position: absolute;
    left: 50%;
    top: 39%;
    width: min(74vw,460px,82vh);
    transform: translate(-50%,-44%) rotate(-1.2deg);
    opacity: 0;
    transition: opacity .9s,transform 1.2s;
    box-shadow: 0 10px 40px #000c
  }
  #page.on { opacity: 1; transform: translate(-50%,-50%) rotate(-1.2deg) }
  .book { display: grid; grid-template-columns: repeat(auto-fill,minmax(150px,1fr)); gap: 14px; margin: 0 0 22px }
  .book figure { margin: 0 }
  .book img { display: block; width: 100%; height: auto }
  .book figcaption { font-size: 14px; line-height: 1.35; margin-top: 6px }
  .book small { display: block; color: var(--dim) }
  #ammo {
    position: absolute;
    right: 28px;
    bottom: 24px;
    font: 600 17px/1 ui-monospace,Menlo,Consolas,monospace;
    text-shadow: 0 0 4px #000
  }
  #foe {
    position: absolute;
    left: 50%;
    top: max(26px,env(safe-area-inset-top));
    width: min(180px,34vw);
    height: 3px;
    transform: translateX(-50%);
    background: rgba(255,255,255,.14);
    opacity: 0;
    transition: opacity .8s
  }
  #foe.on { opacity: 1; transition: opacity .1s }
  #foe u { display: block; height: 100%; background: #b3241a; transition: width .15s }
  .hid #hud::before { content: ''; position: absolute; inset: 0 }
  .hatch #hud::before {
    background: linear-gradient(#010101 9%,transparent 24%,transparent 80%,#010101),linear-gradient(90deg,#010101 5%,transparent 24%,transparent 76%,#010101 95%)
  }
  .locker #hud::before {
    background: repeating-linear-gradient(#020202 0 4.4vh,rgba(2,2,2,.25) 5vh 5.6vh,transparent 6vh 9vh,rgba(2,2,2,.25) 9.4vh 10vh),linear-gradient(90deg,#020202 12%,transparent 22%,transparent 78%,#020202 88%)
  }
  .bed #hud::before { background: linear-gradient(#010101 34%,rgba(1,1,1,.55) 42%,transparent 50%) }
  .hid :is(#ammo,#dot) { opacity: 0!important }
  .hid #prompt { top: auto; bottom: max(24px,env(safe-area-inset-bottom)) }
  #hurt { opacity: 0; background: radial-gradient(transparent 35%,rgba(150,12,4,.75)) }
  #hurt.on { animation: hurt .7s ease-out }
  @keyframes hurt {
    0% { opacity: 1 }
    100% { opacity: 0 }
  }
  .drawn #dot { width: 7px; height: 7px; margin: -3.5px; background: none; border: 1px solid #fff; opacity: .7 }
  @media (max-height:480px) {
    .touchui #top { flex-direction: row-reverse; align-items: flex-start }
    .touchui #msg { max-width: 46vw }
  }
  .touchui.drawn #ammo {
    pointer-events: auto;
    padding: 14px 12px;
    right: calc(max(16px,env(safe-area-inset-right)) + 150px);
    bottom: max(20px,env(safe-area-inset-bottom))
  }
  .touchui #vit { bottom: auto; top: max(12px,env(safe-area-inset-top)) }
  #perf {
    position: absolute;
    left: var(--pad);
    top: max(70px,calc(env(safe-area-inset-top) + 60px));
    margin: 0;
    font: 12px/1.4 ui-monospace,Menlo,Consolas,monospace;
    color: #d9d6c8;
    background: rgba(6,7,6,.6);
    padding: 6px 9px
  }
  .panel {
    z-index: 10;
    background: rgba(6,7,6,.97);
    overflow: auto;
    touch-action: pan-y;
    padding: max(20px,env(safe-area-inset-top)) max(5vw,var(--pad)) 40px;
    user-select: text
  }
  .panel .in { max-width: 940px; margin: 0 auto }
  .panel header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px }
  .panel h2 { font-weight: 400; font-size: 26px; margin: 0 }
  .panel h3 { font-weight: 600; font-size: 15px; margin: 22px 0 8px; color: #b7b5a7 }
  .gfx .due { position: sticky; top: 0; z-index: 2 }
  .gfx .due .btn { width: 100%; margin: 6px 0 }
  .rec { max-width: 900px }
  .rec h3 { white-space: pre }
  .heads { display: grid; grid-template-columns: repeat(20,1fr); gap: 6px 3px }
  .heads>* { background: none; border: 0; padding: 0; min-width: 0; min-height: 44px }
  .heads svg { width: 100%; max-width: 54px; display: block; margin: auto }
  .marks { display: grid; grid-template-columns: repeat(auto-fill,minmax(min(100%,250px),1fr)); gap: 12px 28px }
  .marks>div { opacity: .6 }
  .marks>.got { opacity: 1 }
  .marks .got b::before { content: '✓ ' }
  .marks small { display: block; color: #a3a295 }
  .rec table { border-collapse: collapse; width: 100%; max-width: 620px; font-variant-numeric: tabular-nums }
  .rec td,.rec th { padding: 7px 0; border-bottom: 1px solid #2b2d28; text-align: right; font-weight: 400 }
  .rec th { color: #a3a295 }
  .rec td:first-child { text-align: left }
  .tabs { display: flex; gap: 2px; overflow-x: auto; scrollbar-width: none }
  .tabs button {
    padding: 0 14px;
    min-height: 44px;
    font-size: 18px;
    color: #a3a295;
    border-bottom: 2px solid transparent
  }
  .tabs [aria-current] { color: var(--ink); border-color: var(--ink) }
  .set label {
    display: grid;
    grid-template-columns: minmax(0,1fr) minmax(0,220px);
    gap: 16px;
    align-items: center;
    min-height: 56px;
    border-bottom: 1px solid #2b2d28;
    max-width: 640px
  }
  .set input { width: 100%; height: 32px; accent-color: #d9d6c8; touch-action: pan-x }
  .set .row { display: flex; flex-wrap: wrap; gap: 10px; margin: 18px 0 }
  .set p { color: #a3a295; max-width: 64ch }
  @media (max-width:480px) {
    .tabs button { padding: 0 6px; font-size: 15px }
    .panel header .btn { padding: 0 12px }
  }
  .cols { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,300px),1fr)); gap: 10px 44px }
  .life { border-bottom: 1px solid #2b2d28; padding: 10px 0 }
  .life summary {
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    gap: 12px;
    min-height: 28px;
    align-items: center
  }
  .life small { color: var(--dim) }
  .life p small { display: block; margin-top: 3px }
  .it {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 12px;
    padding: 9px 0;
    border-bottom: 1px solid #2b2d28;
    align-items: center
  }
  .it small { color: var(--dim); grid-column: 1 }
  .it button { grid-row: 1/3; grid-column: 2 }
  .note { border-left: 0; padding: 10px 0; border-bottom: 1px solid #2b2d28 }
  .note small { color: var(--dim); display: block }
  .sys { display: grid; grid-template-columns: 70px 1fr 40px; gap: 12px; align-items: center; padding: 4px 0 }
  .sys i { height: 4px; background: #2b2d28 }
  .sys u { display: block; height: 100%; background: var(--ink) }
  #crt {
    z-index: 7;
    background: #010402;
    color: var(--grn);
    font: clamp(13px,1.75vw,18px)/1.42 "VT323","IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace;
    padding: max(20px,4vh) max(16px,5vw);
    text-shadow: 0 0 7px rgba(90,255,150,.65);
    overflow: auto;
    touch-action: pan-y
  }
  #crt:after {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    background: repeating-linear-gradient(rgba(0,0,0,0) 0 2px,rgba(0,0,0,.32) 2px 4px),radial-gradient(transparent 55%,rgba(0,0,0,.75))
  }
  #crt pre { font: inherit; white-space: pre-wrap; margin: 0 0 18px; max-width: 78ch; min-height: 46vh }
  #crt .row { display: flex; flex-wrap: wrap; gap: 8px; position: relative; z-index: 1 }
  #crt button { border: 1px solid currentColor; padding: 8px 14px; min-height: 44px; text-shadow: inherit }
  @media (hover:hover) {
    #crt button:hover { box-shadow: inset 0 0 0 1px,inset 0 0 14px -2px }
  }
  /* the menu */ .btn {
    border-radius: 9px;
    border-color: rgba(217,214,200,.26);
    background: rgba(217,214,200,.11);
    transition: background .15s,color .15s,border-color .15s
  }
  .btn:active { background: rgba(217,214,200,.3) }
  select,.dev input:not([type=checkbox]),.dev textarea {
    border-radius: 9px;
    border-color: rgba(217,214,200,.26)
  }
  select {
    appearance: none;
    -webkit-appearance: none;
    padding: 9px 34px 9px 13px;
    text-overflow: ellipsis;
    background: #151713 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8' fill='none' stroke='%23b7b5a7' stroke-width='1.6'%3E%3Cpath d='m1.500 1.500 4.500 4.500 4.500-4.500'/%3E%3C/svg%3E") no-repeat right 13px center/11px
  }
  .panel {
    --ink: #efede2;
    --dim: #b9b8aa;
    color: var(--ink);
    background: rgba(35,40,37,.97);
    padding-top: 0;
    padding-bottom: 0;
    scrollbar-width: thin;
    scrollbar-color: #7a7d72 transparent;
    animation: pn .16s ease-out
  }
  #near,#stops { scrollbar-width: thin; scrollbar-color: #7a7d72 transparent }
  .panel.still { animation: none }
  @keyframes pn {
    from { opacity: 0 }
  }
  .panel .in { display: flex; flex-direction: column; min-height: 100% }
  .panel header {
    position: sticky;
    top: 0;
    z-index: 3;
    gap: 10px;
    margin: 0 0 18px;
    padding-top: max(10px,env(safe-area-inset-top));
    background: linear-gradient(#232825 82%,transparent);
    box-shadow: inset 0 -1px rgba(217,214,200,.2)
  }
  .panel h2 { font-size: 22px; line-height: 52px }
  .panel h3 { margin: 24px 0 6px; font-size: 14px; color: #c0bfb1 }
  .tabs { flex: 1; gap: 4px }
  .tabs::-webkit-scrollbar { display: none }
  .tabs button {
    min-height: 52px;
    font-size: 17px;
    white-space: nowrap;
    border-radius: 9px 9px 0 0;
    transition: color .15s
  }
  .tabs [aria-current] { font-weight: 600 }
  @media (hover:hover) {
    .tabs button:hover { color: var(--ink) }
  }
  .x {
    flex: none;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: rgba(217,214,200,.08);
    transition: background .15s
  }
  .x svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round }
  @media (hover:hover) {
    .x:hover { background: rgba(217,214,200,.22) }
  }
  body:has(.panel) #hud { visibility: hidden }
  .panel .foot { position: sticky; bottom: 0; z-index: 2; background: linear-gradient(transparent,#232825 45%) }
  .foot {
    margin-top: auto;
    padding: 26px 0 max(12px,env(safe-area-inset-bottom));
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 4px 18px;
    font-size: 13px;
    color: #c0bfb1
  }
  .foot .btn { min-height: 36px; padding: 4px 14px; color: var(--ink) }
  .panel.map { padding-bottom: 0 }
  .map .foot { padding-top: 10px }
  .it { padding: 11px 0; min-height: 60px; border-color: rgba(217,214,200,.17) }
  .it small { line-height: 1.35 }
  .it .btn { min-width: 84px; padding: 8px 14px }
  .it .acts { grid-row: 1/3; grid-column: 2; display: flex; gap: 8px }
  .it .acts .drop { min-width: 0; padding: 8px 12px; opacity: .72 }
  .load { margin: 6px 0 4px }
  .load i {
    display: block;
    position: relative;
    height: 5px;
    border-radius: 3px;
    background: rgba(217,214,200,.14)
  }
  .load u { display: block; height: 100%; border-radius: 3px; background: #a9b39a }
  .load.much u { background: var(--rust) }
  .load s { position: absolute; top: -3px; bottom: -3px; width: 1px; background: #c0bfb1 }
  .load small { display: block; margin-top: 6px; color: var(--dim) }
  .loader { max-width: 66ch }
  .phone {
    position: relative;
    border: 2px solid rgba(217,214,200,.5);
    border-radius: 10px;
    overflow: hidden;
    margin: 6px 0 14px
  }
  .phone i {
    position: absolute;
    left: 0;
    bottom: 0;
    box-sizing: border-box;
    border-top-right-radius: 8px;
    background: rgba(217,214,200,.3)
  }
  .phone .gun { background: none; border-top: 2px solid #e07a45; border-right: 2px solid #e07a45 }
  .loader .row { display: flex; flex-wrap: wrap; gap: 8px }
  .panel :is(.loader,.dev) .btn[aria-pressed] { color: #111 }
  .it b { font-weight: 400; color: #c0bfb1; margin-left: 6px }
  .sys { grid-template-columns: 70px 1fr 44px; padding: 6px 0; font-variant-numeric: tabular-nums }
  .sys i,.sys u { border-radius: 3px }
  .sys i { height: 5px }
  .set label { border-color: rgba(217,214,200,.17); min-height: 60px }
  .gfx>div:not(.due) { max-width: 640px; border-bottom: 1px solid rgba(217,214,200,.17); padding-bottom: 10px }
  .gfx>div>label { border: 0; min-height: 52px }
  .gfx>div>p { margin: 0; font-size: 14px; line-height: 1.4 }
  .set>p { margin: 6px 0 }
  .set input[type=range] { appearance: none; -webkit-appearance: none; background: none }
  .set input[type=range]::-webkit-slider-runnable-track { height: 5px; border-radius: 3px; background: #565b52 }
  .set input[type=range]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 24px;
    height: 24px;
    margin-top: -9.500px;
    border-radius: 50%;
    background: var(--ink)
  }
  .ctl {
    display: grid;
    grid-template-columns: repeat(auto-fit,minmax(min(100%,280px),1fr));
    gap: 0 44px;
    max-width: 940px
  }
  .ctl div {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    min-height: 42px;
    border-bottom: 1px solid rgba(217,214,200,.17)
  }
  .ctl span:last-child { color: #d3d1c4; text-align: right }
  .set .fold { max-width: 640px }
  .subs { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 12px 0 2px }
  .subs::-webkit-scrollbar { display: none }
  .subs button {
    flex: none;
    min-height: 40px;
    padding: 0 16px;
    border-radius: 20px;
    color: #d3d1c4;
    background: rgba(217,214,200,.11);
    transition: background .15s,color .15s
  }
  .subs [aria-current] { background: var(--ink); color: #111; font-weight: 600 }
  @media (hover:hover) {
    .subs button:not([aria-current]):hover { background: rgba(217,214,200,.18) }
  }
  .panel header { flex-wrap: wrap; box-shadow: none }
  .panel .bar {
    display: flex;
    flex: 1 1 100%;
    align-items: center;
    gap: 10px;
    box-shadow: inset 0 -1px rgba(217,214,200,.2)
  }
  .panel .bar h2 { flex: 1 }
  .fold { border-bottom: 1px solid rgba(217,214,200,.2); max-width: 940px }
  .fold>summary {
    list-style: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 54px;
    font-weight: 600;
    font-size: 16px;
    white-space: pre-wrap
  }
  .fold>summary::-webkit-details-marker { display: none }
  .fold>summary::after {
    content: '';
    margin-left: auto;
    margin-right: 6px;
    width: 8px;
    height: 8px;
    border: solid #c0bfb1;
    border-width: 0 1.6px 1.6px 0;
    transform: rotate(45deg) translate(-2px,-2px);
    transition: transform .15s
  }
  .fold[open]>summary::after { transform: rotate(225deg) translate(-2px,-2px) }
  .fold>summary small { font-weight: 400; color: #c0bfb1 }
  .fold>div { padding-bottom: 16px }
  .fold :is(.it,.gfx>div,.ctl div):last-child { border-bottom: 0 }
  #near .fold>summary { min-height: 44px; font-size: 15px }
  .strip {
    display: grid;
    grid-template-columns: repeat(auto-fit,minmax(min(46%,190px),1fr));
    gap: 2px 28px;
    margin-bottom: 10px
  }
  .strip .sys { grid-template-columns: 56px 1fr 40px; gap: 10px }
  .kit { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,300px),1fr)); gap: 0 44px }
  .tag {
    font-size: 12px;
    color: #c0bfb1;
    border: 1px solid rgba(217,214,200,.22);
    border-radius: 6px;
    padding: 0 6px;
    margin-left: 8px;
    white-space: nowrap
  }
  .foot .lnk {
    padding: 6px 0;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(217,214,200,.35)
  }
  .dev .find { margin-bottom: 12px }
  .panel :is(p,small,h3,.tabs button:not([aria-current])) { color: #c6c5b8 }
  .panel :is(select,input:not([type=range]):not([type=checkbox]),textarea) {
    background-color: #171b18;
    border-color: rgba(217,214,200,.34)
  }
  .panel .btn:not(.pri) { background: rgba(217,214,200,.13) }
  .panel .btn[aria-pressed] { background: var(--ink) }
  @media (hover:hover) {
    .panel .btn:not(.pri):hover { background: var(--ink); color: #111 }
  }
  .sys i { background: rgba(217,214,200,.22) }
  #title .go { display: grid; gap: 10px; width: min(100%,340px); margin-top: 10px }
  #title .go .pri { min-height: 58px; font-size: 20px; font-weight: 600 }
  #title .go>div { display: grid; grid-template-columns: repeat(auto-fit,minmax(96px,1fr)); gap: 10px }
  #title .go .btn { padding-left: 8px; padding-right: 8px }
  #title { gap: 12px; padding-bottom: max(5vh,env(safe-area-inset-bottom)) }
  #title .foot { margin: 0; padding: 8px 0 0; justify-content: flex-start }
  @media (max-width:640px) {
    .tabs { gap: 0; justify-content: space-between }
    .tabs button { padding: 0 6px; font-size: 15px }
    .panel { padding-left: 14px; padding-right: 14px }
    #title .go { width: 100% }
  }
  @media (max-width:640px) {
    #title { padding-left: 20px; padding-right: 20px }
  }
  @media (max-width:640px) {
    .heads { grid-template-columns: repeat(10,1fr); gap: 8px 2px }
  }
  @media (prefers-reduced-motion:reduce) {
    #msg,#vit { transition: none }
    .panel { animation: none }
    #flash.on { animation: none }
  }
`

const $ = (tag, props = {}, ...children) => {
  const element = document.createElement(tag)
  for (const i in props) i in element ? element[i] = props[i] : element.setAttribute(i, props[i])
  element.append(...children)
  return element
}

export const ITEMS = {
  tracker: ['Motion tracker', '', 0],
  tape: ['Tape', 'Somebody recorded this', 0],
  seeds: ['Packet of seeds', '', 0],
  soup: ['Soup', 'Hot, and made by you', 'Eat'],
  tomato: ['Tomato', 'Red all the way round', 'Eat'],
  strawberry: ['Strawberry', 'Smell it first', 'Eat'],
  bean: ['Beans', 'Good raw', 'Eat'],
  radish: ['Radish', 'It bites back', 'Eat'],
  fuse: ['Fuse', 'Restores a power machine', 0],
  filter: ['Air filter', 'Restores an air scrubber', 0],
  gasket: ['Gasket', 'Restores a water pump', 0],
  coil: ['Heater coil', 'Restores a heat exchanger', 0],
  crisp: ['Crispbread', 'Packed dry, stayed dry', 'Eat'],
  choc: ['Chocolate', 'White with age. Still chocolate', 'Eat'],
  seds: ['Sedatives', 'Stop the shaking for twelve hours. Never with alcohol', 'Take'],
  vits: ['Vitamin B1', 'For somebody who has been drinking instead of eating', 'Take'],
  clothes: ['Clean clothes', 'Folded by somebody who cared', 'Put on'],
  pills: ['Antibiotics', 'For whatever is growing in you', 'Take'],
  booze: ['Bottle of spirits', 'Made on board. Warms, and more', 'Drink'],
  can: ['Ration can', 'Decades old. Still sealed', 'Eat'],
  bottle: ['Water bottle', 'Clean enough', 'Drink'],
  meds: ['Med kit', 'Closes wounds, stops venom', 'Use'],
  battery: ['Battery cell', 'Fills the lamp, or a tracker', 'Load the lamp'],
  drum: ['Drum magazine', 'Fifty rounds for the submachine gun. Good for one time', 0],
  rounds: ['Magazine', 'For one of the guns', 0],
  r_colt: ['Rounds, old pistol', 'Fat and slow. For that one only', 0],
  r_beretta: ['Rounds, service pistol', 'The guards wore out their pockets with these', 0],
  r_mac: ['Rounds, machine pistol', 'Long magazines, soon gone', 0],
  r_mp7: ['Rounds, submachine gun', 'Thin and sharp. They go through things', 0],
  pistol: ['Pistol', 'Slow and accurate', 0],
  smg: ['Submachine gun', 'Fast, loud and hungry', 0],
  crowbar: ['Crowbar', 'Opens what is stuck. Also breaks things', 0],
  fish: ['Blind carp', 'Raw. A hot plate would help', 'Eat raw'],
  grilled: ['Grilled carp', 'Better than you remember food', 'Eat'],
  rat: ['Rat', 'Raw. A hot plate would help', 'Eat raw'],
  cooked: ['Roast rat', 'Better than it should be', 'Eat'],
  algae: ['Algae', 'Green, wet and filling', 'Eat']
}

// The menu: tabs, and the pages under two of them. A new page gets a line here and a case in game.menu (or `options`
// for settings)
const OPTIONS = [['set', 'Game'], ['gfx', 'Graphics'], ['keys', 'Controls'], ['dev', 'Test']]

export const TABS = [['map', 'Map'], ['bag', 'Bag'], ['book', 'Journal', [['now', 'Today'], ['notes', 'Notes'], [
  'sketch',
  'Sketches'
], ['record', 'Record']]], ['opt', 'Settings', OPTIONS], ['help', 'Help']]

// the groups on the graphics page
const PARTS = { Picture: ['sharp', 'auto', 'edge', 'last', 'surf', 'tex', 'slant'],
  'Light and shadow': ['lights', 'glow', 'beam', 'shade', 'bounce', 'rays', 'fog'],
  'The ship': ['ahead', 'view', 'paint', 'shape', 'plants', 'life'] }
const tag = () => $('small', { className: 'tag' }, 'restarts')
const opened = new Map()

// a section that opens and closes, and remembers which while the game runs
export function fold(name, open, small, body) {
  const section = $('details', { className: 'fold', open: opened.get(name) ?? open },
    $('summary', {}, name, small || ''), $('div', {}, body))
  section.addEventListener('toggle', () => opened.set(name, section.open))
  return section
}

// turns a page written as headings with things under them into such sections. open: the names that start open
export function folds(box, open) {
  const out = []
  let cur = null
  for (const element of [...box.childNodes]) {
    if (element.tagName === 'H3') {
      const [name, thisName] = element.textContent.split('  ')
      out.push(fold(name, open.includes(name), $('small', {}, thisName || ''), cur = $('div')))
    } else {
      cur ? cur.append(element) : out.push(element)
    }
  }
  box.replaceChildren(...out)
  return box
}

export class UI {
  constructor() {
    document.head.append($('style', { textContent: CSS }))
    this.touch = matchMedia('(pointer:coarse)').matches
    if (this.touch) document.body.classList.add('touchui')
    this.dot = $('div', { id: 'dot' })
    this.prompt = $('div', { id: 'prompt' })
    this.msg = $('div', { id: 'msg', role: 'status' })
    this.vitalsBox = $('div', { id: 'vit' })
    this.top = $('div', { id: 'top' })
    this.ammoBox = $('div', { id: 'ammo' })
    this.hurtFrame = $('div', { id: 'hurt', className: 'full' })
    this.flashBox = $('div', { id: 'flash' })
    this.look = $('div', { id: 'look', className: 'touch' })
    this.nub = $('div', { id: 'nub' }, $('i'))
    this.act = $('div', { id: 'act', className: 'touch' })
    this.hud = $('div', { id: 'hud', className: 'full hide' }, ...(this.touch ? [this.look, this.nub] : []),
      this.hurtFrame, this.ammoBox, this.dot, this.prompt, this.msg, this.vitalsBox, ...(this.touch ? [this.act] : []),
      this.top)
    document.body.append(this.hud, this.flashBox)
    this.bars = {}
    for (const [key, name] of [['health', 'Health'], ['breath', 'Breath'], ['hold', 'Hold it'], ['food', 'Hunger'], [
      'water',
      'Thirst'
    ], ['warmth', 'Warmth'], ['rest', 'Rest'], ['lamp', 'Lamp']]) {
      const u = $('u')
      const row = $('div', {}, name, $('i', {}, u))
      this.vitalsBox.append(row)
      this.bars[key] = [row, u]
    }
  }

  say(textContent, seconds = 4.5) {
    this.msg.textContent = textContent
    this.msg.classList.add('on')
    clearTimeout(this.messageTimer)
    this.messageTimer = setTimeout(() => this.msg.classList.remove('on'), seconds * 1000)
  }

  ammo(rounds, own) {
    this.ammoBox.textContent = rounds?.length ? `${rounds[0]} / ${rounds[1]}` : ''
    document.body.classList.toggle('armed', !!own)
    document.body.classList.toggle('drawn', !!rounds)
  }

  sights(sightKind) {
    if (sightKind === (this.sightKind || '')) return
    const classList = document.body.classList
    if (this.sightKind) classList.remove('sights', this.sightKind)
    if (this.sightKind = sightKind) classList.add('sights', sightKind)
  }

  perf(ms, cpu, game) { // frame times on screen, for finding out what stutters on a real phone
    if (!ms) {
      this.profile?.remove()
      this.profile = null
      return
    }
    const profile = this.profile ||= (() => {
      const perfBox = $('pre', { id: 'perf' })
      this.hud.append(perfBox)
      perfBox.frames = []
      perfBox.time = 0
      return perfBox
    })()
    profile.frames.push([ms, cpu])
    if (profile.frames.length > 300) profile.frames.shift()
    if (performance.now() - profile.time < 500) return
    profile.time = performance.now()
    const innerTimes = profile.frames.map(frame => frame[0]).sort((a, b) => a - b)
    const times = profile.frames.map(frame => frame[1]).sort((a, b) => a - b)
    const percentile = (times, share) => times[Math.floor((times.length - 1) * share)].toFixed(0)
    profile.textContent = `${(1000 / innerTimes[innerTimes.length >> 1]).toFixed(0)} fps\nframe ${
      percentile(innerTimes, .5)
    } ms, worst ${percentile(innerTimes, 1)}, over 34: ${
      innerTimes.filter(v => v > 34).length
    }/${innerTimes.length}\nscript ${percentile(times, .5)} ms, worst ${percentile(times, 1)}\nsize ${
      game.renderer.size.join(' x ')
    } (${(game.renderer.scale / game.renderer.tier.scale * 100).toFixed(0)}%)\ntriangles ${
      (game.world.tris / 1000).toFixed(0)
    }k, rooms ${game.world.rooms.size}\n${this.opts.shaders(game.renderer)}`
  }

  state(lamp, low) {
    const classList = document.body.classList
    if (this._lit !== lamp) classList.toggle('lit', this._lit = lamp)
    if (this._low !== low) classList.toggle('low', this._low = low)
  }

  hurt() {
    this.hurtFrame.classList.remove('on')
    void this.hurtFrame.offsetWidth
    this.hurtFrame.classList.add('on')
  }

  foe(v) { // how much is left in what he has just hit. Below 0: put it away
    const foeBar = this.fedBack ||= (() => {
      const bar = $('u')
      const row = $('div', { id: 'foe' }, bar)
      this.hud.append(row)
      return Object.assign(row, { bar })
    })()
    const on = v >= 0
    if (foeBar.on !== on) foeBar.classList.toggle('on', foeBar.on = on)
    if (on && foeBar.value !== v) {
      foeBar.value = v
      foeBar.bar.style.width = Math.max(0, v) * 100 + '%'
    }
  }

  flash() {
    this.flashBox.classList.remove('on')
    void this.flashBox.offsetWidth
    this.flashBox.classList.add('on')
  }

  target(target) {
    const promptShown = target ? target.label + '|' + (target.sub || '') : ''
    if (promptShown === this.promptShown) return
    this.promptShown = promptShown
    document.body.classList.toggle('aim', !!target)
    this.dot.classList.toggle('on', !!target)
    this.prompt.replaceChildren(
      ...(target
        ? [$('b', {}, (this.touch ? '' : 'E  ') + target.label), ...(target.sub ? [$('small', {}, target.sub)] : [])]
        : [])
    )
  }

  dead({ time, text, note, again }) { // over the picture, never hiding it
    const node = $('button', { className: 'btn pri', onclick: () => {
      node.disabled = true
      node.textContent = 'Waking'
      again()
    } }, 'Wake up again')
    const element = $('div', { id: 'dead', className: 'full', role: 'dialog', ariaLabel: 'You died' },
      $('div', {}, $('b', {}, time), $('small', {}, 'survived')),
      $('div', {}, $('p', {}, text), $('small', {}, note), node))
    document.body.append(element)
    setTimeout(() => {
      element.classList.add('on')
      node.focus()
    }, 900)
  }

  // a line in the corner that goes away by itself. Several wait in line under each other
  goal(text, done) {
    const goalList = this.glassFrame ||= (() => {
      const goalBox = $('div', { id: 'goals', ariaLive: 'polite' })
      this.hud.append(goalBox)
      return goalBox
    })()
    const element = $('div', { className: done ? 'done' : '' }, $('i'), $('span', {}, text))
    goalList.append(element)
    setTimeout(() => element.classList.add('on'), 40)
    setTimeout(() => element.classList.remove('on'), done ? 5200 : 7500)
    setTimeout(() => element.remove(), done ? 6200 : 8500)
  }

  vitals(v) { // out of sight until one of them matters, or something you did just changed it
    const now = performance.now()
    for (const key in this.bars) {
      const bar = this.bars[key]
      const [node, element] = bar
      const x = Math.round(v[key] ?? 100)
      if (bar.x === undefined) bar.x = x
      if (Math.abs(x - bar.x) > 2) bar.time = now + 5000
      if (bar.x !== x) {
        bar.x = x
        element.style.width = x + '%'
        node.classList.toggle('low', x < 25)
      } else if (!element.style.width) element.style.width = x + '%'
      const on = x < 45 || now < (bar.time || 0) && x < 99
      if (bar.on !== on) {
        bar.on = on
        node.classList.toggle('off', !on)
      }
    }
  }

  build() { // what is running, and whether something newer is out
    const build = BUILD
    const element = $('div', { id: 'build' }, build.n ? `Build ${build.n}, ${build.date}` : 'Development build')
    if (build.n) {
      ;(this.newest && Date.now() - this.asked < 6e4
        ? this.newest
        : (this.asked = Date.now(),
          this.newest = fetch('version.json?' + Date.now(), { cache: 'no-store' }).then(room => room.json()))).then(
          v => {
            if (v.n > build.n) {
              element.append(' ', $('button', { className: 'btn', onclick: () => {
                this.keep?.()
                const query = new URLSearchParams(location.search)
                query.set('b', v.n)
                location.search = query
              } }, `Load build ${v.n}`))
            }
          }
        ).catch(() => {})
    }
    return element
  }

  title({ onStart, has, ship }) {
    const saveState = this.saveState = $('div', { id: 'status' }, 'Starting')
    const bar = this.bar = $('div', { id: 'bar' }, $('div', { className: 'line' }, $('i')))
    const row = this.trow = $('div', { className: 'go hide' })
    const again = $('button', { className: 'btn', onclick: () => {
      if (again.sure) return onStart(true)
      again.sure = 1
      again.textContent = 'Erase this journey?'
      setTimeout(() => {
        again.sure = 0
        again.textContent = 'Begin again'
      }, 4000)
    } }, 'Begin again')
    row.append($('button', { className: 'btn pri', onclick: () => onStart(false) }, has ? 'Continue' : 'Wake up'),
      $('div', {}, ...(has ? [again] : []), $('button', { className: 'btn', onclick: () => {
        this.nav = null
        this.help()
      } }, 'How to play'), $('button', { className: 'btn', onclick: () => this.setup() }, 'Settings'),
        $('button', { className: 'btn', onclick: () => this.news() }, 'What’s new')))
    this.titleScreen = $('div', { id: 'title', className: 'full boot' }, $('h1', {}, 'Lost in Deep Space'),
      $('p', {},
        'You went to sleep with everyone else. You wake up alone, more than a century late, on a ship half a kilometre long and seven decks high. Keep four things running, eat what you can catch, and see how far the corridors go.'),
      bar, row, saveState,
      $('div', { className: 'foot' }, this.build(), ...(ship ? [$('span', {}, 'Ship: ' + ship)] : [])))
    document.body.append(this.titleScreen)
  }

  news(done) {
    if (this.nav) this.nav = { ...this.nav, current: '', subs: null }
    const openPanel = this.openPanel
    if (openPanel) { this.onClose = null }
    this.panel('What’s new',
      $('div', { style: 'max-width:66ch' },
        ...NEWS.map(([name, target, text]) =>
          $('div', { className: 'note' }, target, $('small', {}, `${text}. Build ${name}`))
        )), done)
  }

  // The loading bar (waking.js). fill: be at p (0 to 1) in so many ms. vessel: the ship asleep and awake, the second
  // one uncovered as it fills
  say1(textContent) {
    this.saveState.textContent = textContent
  }

  fill(share, ms) {
    this.filled = [share, performance.now() + ms]
    const [bars, pictures] = [this.bar.querySelectorAll('i, .on'), this.bar.querySelectorAll('.on canvas')]
    for (const [row, x] of [[bars, share - 1], [pictures, 1 - share]]) {
      for (const element of row) {
        element.style.transitionDuration = ms + 'ms'
        element.style.transform = `translateX(${x * 100}%)`
      }
    }
  }

  // goes on from where the plain line was
  vessel(asleep, awake) {
    const on = $('div', { className: 'on' }, awake)
    const line = this.bar.querySelector('i').getBoundingClientRect()
    const all = this.bar.getBoundingClientRect()
    const share = Math.max(0, Math.min(1, (line.right - all.left) / all.width))
    this.bar.append(asleep, on)
    this.bar.classList.add('ship')
    for (const [element, x] of [[on, share - 1], [awake, 1 - share]]) {
      element.style.transform = `translateX(${x * 100}%)`
    }
    on.getBoundingClientRect()
    if (this.filled) {
      this.fill(this.filled[0], Math.max(100, this.filled[1] - performance.now()))
    }
  }

  ready() {
    this.titleScreen.classList.remove('boot')
    this.saveState.textContent = this.touch
      ? 'Walk with a thumb low on the left, look around anywhere else. Headphones help.'
      : 'WASD to walk, mouse to look, E to use, F for the lamp, Tab for the menu. Headphones help.'
    this.titleScreen.querySelector('#bar').remove()
    this.trow.classList.remove('hide')
  }

  fail(textContent) {
    this.saveState.textContent = textContent
    this.titleScreen.querySelector('#bar')?.remove()
  }

  play() {
    this.titleScreen.classList.add('hide')
    this.hud.classList.remove('hide')
  }

  // One page of the menu, or a panel by itself. nav: { tabs, cur, subs, sub, go }: the tabs along the top and, under
  // them, the pages of the tab that is open
  panel(title, body, onClose) {
    const quiet = !!this.openPanel || performance.now() - (this.left || -1e4) < 60
    const nav = this.nav
    const pick = (tabs, cur, cls, go) =>
      $('nav', { className: cls }, ...tabs.map(([key, name]) =>
        $('button', { ...(key === cur ? { 'aria-current': 'page' } : {}), onclick: () =>
          go(key) }, name)
      ))
    this.openPanel?.remove()
    this.onClose = null
    const openPanel = this.openPanel = $('div', { className: 'panel full' + (quiet ? ' still' : '') },
      $('div', { className: 'in' },
        $('header', {},
          $('div', { className: 'bar' },
            nav ? pick(nav.tabs, nav.current, 'tabs', kind => nav.go(kind)) : $('h2', {}, title),
            $('button', { className: 'x', ariaLabel: 'Close', innerHTML: icon('<path d="M5 5l14 14M19 5 5 19"/>'),
              onclick: () => this.close() })),
          ...(nav?.subs ? [pick(nav.subs, nav.sub, 'subs', kind => nav.go(nav.current, kind))] : [])), body,
        $('div', { className: 'foot' }, this.build(),
          $('button', { className: 'lnk', onclick: () => this.news(onClose) }, 'What’s new'))))
    if (title === 'What’s new') openPanel.querySelector('.lnk').remove()
    this.onClose = onClose
    document.body.append(openPanel)
    for (const current of openPanel.querySelectorAll('[aria-current]')) {
      current.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    }
  }

  bars_(list, v) {
    return list.map(([key, name]) =>
      $('div', { className: 'sys' }, name,
        $('i', {}, $('u', { style: `width:${v[key]}%` + (v[key] < 25 ? ';background:var(--rust)' : '') })),
        Math.round(v[key]) + '%')
    )
  }

  shut() {
    return !!(this.openPanel || this.crt)
  } // something covers the picture

  close() {
    if (this.openPanel) {
      this.openPanel.remove()
      this.openPanel = null
      this.left = performance.now()
      const onClose = this.onClose
      this.onClose = null
      onClose?.()
    }
  }

  bag(game, use, done) { // how he is on top, then everything he carries, by what it is for
    const save = game.save
    const element = $('div')
    const again = redraw => {
      redraw()
      const scrollTop = this.openPanel.scrollTop
      const nav = this.nav
      this.swap = 1
      this.close()
      this.swap = 0
      this.nav = nav
      this.bag(game, use, done)
      this.openPanel.scrollTop = scrollTop
    }
    const put = (name, lines) => {
      if (lines.length) element.append($('h3', {}, name), $('div', { className: 'kit' }, ...lines))
    }
    const itemRow = (name, small, thisName, act, onclick, kind) =>
      $('div', { className: 'it' }, $('span', {}, name, ...(thisName > 1 ? [$('b', {}, `× ${thisName}`)] : [])),
        $('small', {}, small), ...(kind
          ? [
            $('div', { className: 'acts' }, ...(act ? [$('button', { className: 'btn', onclick }, act)] : []),
              $('button', { className: 'btn drop', ariaLabel: 'Put down: ' + name, onclick: () =>
                again(() => game.pack.drop(kind)) }, 'Drop'))
          ]
          : act
          ? [$('button', { className: 'btn', onclick }, act)]
          : []))
    const weight = game.pack.kg
    const groups = { food: [], meds: [], parts: [], gear: [] }
    element.append(
      $('div', { className: 'strip' },
        ...this.bars_([['health', 'Health'], ['food', 'Hunger'], ['water', 'Thirst'], ['warmth', 'Warmth'], ['rest',
          'Rest'], ['lamp', 'Lamp']], save)),
      ...game.body.state.map(target => $('p', { style: 'margin:.1em 0 .4em' }, target + '.')),
      $('div', { className: 'load' + (weight > EASY ? ' much' : '') },
        $('i', {}, $('u', { style: `width:${Math.min(100, weight / MAX * 100)}%` }),
          $('s', { style: `left:${EASY / MAX * 100}%` })),
        $('small', {},
          `You carry ${weight.toFixed(1)} of ${MAX} kg` + (weight > EASY ? ', and walk slower for it' : '')))
    )
    put('Weapons', game.arms.owned().map(key => {
      const gun = GUNS[key]
      return itemRow(gun.name, gun.melee
        ? 'Opens what is stuck. Also breaks things'
        : `${save.rounds[key]} in it, ${game.arms.loose(key)} loose${game.arms.drums(key) ? ', and a drum' : ''}. ${
          gun.big ? 'Your bigger gun' : 'Your pistol'
        }`, 1, 0, null, key)
    }))
    for (const key of Object.keys(ITEMS).filter(kind => save.inventory[kind] > 0)) {
      const [name, weight, act] = ITEMS[key]
      groups[
        act === 'Eat' || act === 'Drink'
          ? 'food'
          : act === 'Take' || act === 'Use'
          ? 'meds'
          : ['fuse', 'filter', 'gasket', 'coil'].includes(key)
          ? 'parts'
          : 'gear'
      ].push(
        itemRow(name, `${weight}. ${kilos(game.pack.one(key) * save.inventory[key])}`, save.inventory[key], act, () =>
          again(() => use(key)), key)
      )
    }
    if (save.tracker) {
      const tracker = save.tracker
      const low = tracker.charge < 70 && save.inventory.battery > 0
      groups.gear.push(
        itemRow('Motion tracker',
          `${tracker.on ? 'On' : 'Off'}, ${Math.round(tracker.charge)}% left. Shows what moves near you`, 1,
          low ? 'Load a cell' : tracker.on ? 'Switch off' : 'Switch on', () =>
          again(() => low ? game.tracker.load() && (tracker.on = 1) : game.tracker.toggle()), 'tracker')
      )
    }
    if (!Object.values(groups).some(lines => lines.length)) {
      element.append($('p', {}, 'Nothing in your bag yet. Shelves, desks and lockers are worth a look.'))
    }
    put('Food and drink', groups.food)
    put('Medicine', groups.meds)
    put('Tools and supplies', groups.gear)
    put('Parts for the machines', groups.parts)
    put('Seeds',
      Object.entries(save.seeds || {}).filter(entry => entry[1] > 0).map(([kind, count]) =>
        itemRow(SEEDS[kind].name, 'For a box of earth and a little water', count)
      ))
    {
      const buttons = []
      put('Tapes', (save.tapes || []).map(tape => {
        const playing = () => game.tape && !game.tape.dead && game.tape.number === tape
        const row = itemRow(TAPES[tape].name, TAPES[tape].by, 1, 'Play', () => {
          game.playTape(tape)
          for (const refresh of buttons) refresh()
        })
        const lastChild = row.lastChild
        buttons.push(() => {
          lastChild.textContent = playing() ? 'Stop' : 'Play'
        })
        buttons.at(-1)()
        return row
      }))
    }
    {
      const boxes = Object.entries(SIGNS).map((
        [scale, v]
      ) => [scale, $('button', { className: 'btn', title: v[1], ariaLabel: v[1], onclick: () => {
        game.chalk.hold(scale)
        if (game.chalk.sign) {
          this.close()
        } else {
          boxes.forEach(point => point[1].removeAttribute('aria-pressed'))
        }
      } }, v[0])])
      for (const [mark, entry] of boxes) {
        if (game.chalk.sign === mark) entry.setAttribute('aria-pressed', 'true')
      }
      element.append($('h3', {}, 'A stub of chalk'), $('div', { className: 'chalk' }, ...boxes.map(event => event[1])),
        $('small', { style: 'color:#a3a295' },
          game.chalk.sign ? 'In your hand. Press the sign again to put it away.' : 'Pick a sign, then a bare wall.'))
    }
    this.panel('Bag', element, done)
  }

  // the first page of the journal: what he has on his mind, the ship, and how far he has come
  today(game, done) {
    const save = game.save
    const open = game.goals.open
    const row = (name, value) => $('div', {}, $('span', {}, name), $('span', {}, value))
    this.panel('Today', $('div', {}, $('h3', {}, 'On your mind'), ...(open.length
      ? [$('div', { className: 'kit' }, ...open.map(target => $('div', { className: 'it' }, $('span', {}, target))))]
      : [$('p', {}, 'Nothing pressing.')]), $('h3', {}, 'The ship, as far as you can tell'),
      $('div', { className: 'strip' },
        ...this.bars_([['power', 'Power'], ['air', 'Air'], ['water', 'Water'], ['heat', 'Heat']], save.ship)),
      $('h3', {}, 'This life'),
      $('div', { className: 'ctl' }, row('Alive for', hours(save.played)), row('Day', 1 + Math.floor(save.hours / 24)),
        row('Rooms seen', save.seen), row('Walked', `${(save.dist / 1000).toFixed(1)} km`))), done)
  }

  page(img, at) {
    this.shownPage?.remove()
    const shownPage = this.shownPage = $('img', { id: 'page', src: img,
      alt: /^Four/.test(at) ? at : 'Pencil drawing. ' + at })
    this.hud.append(shownPage)
    setTimeout(() => shownPage.classList.add('on'), 60)
    setTimeout(() => shownPage.classList.remove('on'), 5200)
    setTimeout(() => shownPage.remove(), 6400)
  }

  sketches(game, done) {
    const sketches = book().reverse()
    const boo = entry => /boo|left/.test(entry.id)
    this.panel('Sketches', sketches.length
      ? $('div', { className: 'book' },
        ...sketches.map(sketch =>
          $('figure', { className: boo(sketch) ? 'big' : '' },
            $('button', { ariaLabel: 'Enlarge or shrink', onclick: event =>
              event.currentTarget.parentNode.classList.toggle('big') },
              $('img', { src: sketch.img, alt: (boo(sketch) ? 'Photographs. ' : 'Pencil drawing. ') + sketch.at })),
            $('figcaption', {}, sketch.at, $('small', {}, `Day ${sketch.day}`)))
        ))
      : $('p', {}, 'Empty pages. Sit down somewhere worth remembering, and draw what you see.'), done)
  }

  notes(game, done) {
    const notes = game.save.notes
    const element = $('div', { style: 'max-width:66ch' })
    const loose = notes.filter(note => !(note.life >= 0)).slice(-60).reverse()
    if (!notes.length) {
      element.append($('p', {}, 'Nothing yet. People left notes on desks, bunks and shelves.'))
    }
    const lives = new Map()
    for (const note of notes) {
      if (note.life >= 0) lives.set(note.life, [...(lives.get(note.life) || []), note])
    }
    if (lives.size) element.append($('h3', {}, 'Diaries'))
    for (const points of [...lives.values()].reverse()) {
      element.append(
        $('details', { className: 'life', open: points.length < 5 },
          $('summary', {}, `${points[0].who}, ${points[0].job}`,
            $('small', {}, points.length < 5 ? `${points.length} of 5 pages` : 'all 5 pages')),
          ...points.sort((one, other) => one.part - other.part).map(name =>
            $('p', {}, name.text, $('small', {}, `Year ${name.year}`))
          ))
      )
    }
    if (loose.length) element.append($('h3', {}, 'Loose pages'))
    for (const note of loose) {
      element.append($('div', { className: 'note' }, note.text, $('small', {}, `${note.who}, year ${note.year}`)))
    }
    this.panel('Notes', element, done)
  }

  // The pages under Settings, in the game and from the start menu
  options(tab, game, done) {
    if (tab === 'gfx') {
      this.graphics(game, done)
    } else if (tab === 'keys') {
      this.controls(done)
    } else if (tab === 'dev') {
      this.opts.dev(done)
    } else {
      this.settings(game, done)
    }
  }

  // from the start menu
  setup(current = 'set') {
    this.nav = { tabs: OPTIONS, current, go: kind => this.setup(kind) }
    this.options(current, null)
  }

  settings(game, done) {
    const opts = this.opts
    const slide = (name, key, min, max) =>
      $('label', {}, name, $('input', { type: 'range', min, max, step: .05, value: opts[key], oninput: event => {
        opts[key] = +event.target.value
      } }))
    const snd = $('select', { onchange: () => {
      game?.store()
      opts.onSound(snd.value)
    } },
      ...[['simple', 'Simple'], ['full', 'Advanced']].map(([mode, name]) =>
        $('option', { value: mode, selected: mode === opts.sound }, name)
      ))
    this.panel('Settings',
      $('div', { className: 'set' }, $('h3', {}, 'Sound'), slide('Volume', 'vol', 0, 1.2),
        $('label', {}, $('span', {}, 'Kind of sound', tag()), snd),
        $('p', {}, 'Simple is lighter work. Choose it if the sound crackles.'), $('h3', {}, 'Darkness'),
        slide('Light in dark rooms', 'dusk', 0, 1.5),
        $('p', {},
          'How far your eyes open in the dark. All the way down they stay as they are, and only lamps and your flashlight help.'),
        $('h3', {}, 'Looking around'), slide('Look speed', 'sens', .3, 2.5),
        ...(fullscreen.ok ? [$('div', { className: 'row' }, fullscreen.button('btn'))] : [])), done)
  }

  // where the walking thumb goes, as a small drawing of the screen, with what can be changed about it
  thumb() {
    const box = $('div', { className: 'set' })
    const draw = () => {
      const width = innerWidth
      const height = innerHeight
      const up = height > width
      const scale = 170 / Math.max(width, height)
      const walk = $('i')
      const gun = $('i', { className: 'gun' })
      const pic = $('div', { className: 'phone', ariaHidden: 'true' }, walk, gun)
      pic.style.width = width * scale + 'px'
      pic.style.height = height * scale + 'px'
      const show = () => {
        const z = zone()
        for (const [element, amount] of [[walk, z.high], [gun, z.gun]]) {
          element.style.width = z.wide * 100 + '%'
          element.style.height = amount * 100 + '%'
        }
      }
      const slide = (name, query, min, max) =>
        $('label', {}, name, $('input', { type: 'range', min, max, step: .01, value: zone()[query], oninput: event => {
          setZone({ [query]: +event.target.value })
          show()
        } }))
      box.replaceChildren($('h3', {}, up ? 'Walking area, phone upright' : 'Walking area, phone on its side'),
        $('p', {},
          'A thumb that starts in here walks. Anywhere else it looks around. The line is its height with a weapon out. Turn the phone to set the other way.'),
        pic, slide('Height', 'high', .12, .9), slide('Height with a weapon out', 'gun', .12, .9),
        slide('Width', 'wide', .2, .6), $('div', { className: 'row' }, $('button', { className: 'btn', onclick: () => {
          setZone(null)
          draw()
        } }, 'Back to usual')))
      show()
    }
    draw()
    const turn = () => box.isConnected ? draw() : removeEventListener('resize', turn)
    addEventListener('resize', turn)
    return box
  }

  controls(done) {
    this.panel('Controls',
      $('div', {}, ...(this.touch ? [this.thumb(), $('h3', {}, 'Everything else')] : []),
        $('div', { className: 'ctl' },
          ...keysOf(this.touch).map(([name, does]) => $('div', {}, $('span', {}, name), $('span', {}, does))))), done)
  }

  help(done) {
    this.panel('How to play', helpPage($, fold, this.touch), done)
  }

  graphics(game, done) { // every setting in gfx.js, with the presets on top
    const opts = this.opts
    const gfx = opts.gfx
    const was = Gfx.read(opts.started)
    const again = $('button', { className: 'btn pri', onclick: () => {
      game?.store()
      opts.restart()
    } }, 'Restart the game with these')
    const selects = {}
    const sums = []
    const note = $('small', {})
    const show = () => {
      const due = DIALS.some(dial => !dial.live && gfx.get(dial.key) !== was.get(dial.key))
      again.classList.toggle('hide', !due)
      own.hidden = !gfx.own
      own.textContent = `${PRESETS[gfx.base][0]}, changed`
      base.value = gfx.own ? '' : gfx.base
      for (const dial of DIALS) selects[dial.key].value = gfx.get(dial.key)
      for (const [element, fields] of sums) {
        const count = fields.filter(i => gfx.set[i.key] !== undefined).length
        element.textContent = count ? `${count} changed` : ''
      }
      note.textContent = gfx.own
        ? `${gfx.own} changed from ${PRESETS[gfx.base][0]}. Choose a preset to put everything back.`
        : 'Choose the one nearest to what you have, then change what you like.'
    }
    const own = $('option', { value: '' })
    const base = $('select', { onchange: () => {
      if (!base.value) return show()
      gfx.base = base.value
      gfx.set = {}
      opts.onGfx()
      show()
    } }, own, ...Object.entries(PRESETS).map(([key, [name]]) => $('option', { value: key }, name)))
    const row = i =>
      $('div', {},
        $('label', {}, $('span', {}, i.title, ...(i.live ? [] : [tag()])),
          selects[i.key] = $('select', { onchange: event => {
            gfx.put(i.key, event.target.value)
            opts.onGfx()
            show()
          } }, ...Object.entries(i.of).sort((one, other) =>
            i.key === 'paint' ? Object.values(one[1][1])[0] - Object.values(other[1][1])[0] : 0
          ).map(([key, [name]]) =>
            $('option', { value: key }, name)
          ))), i.say && $('p', {}, i.say))
    const box = $('div', { className: 'set gfx' }, $('label', {}, 'Preset', base), $('p', {}, note),
      $('div', { className: 'due' }, again))
    const rest = DIALS.filter(dial => !Object.values(PARTS).flat().includes(dial.key))
    for (const [name, part] of Object.entries(PARTS)) {
      const lines = [...part.map(key => DIALS.find(dial => dial.key === key)), ...(name === 'The ship' ? rest : [])]
      const small = $('small')
      sums.push([small, lines])
      box.append(fold(name, name === 'Picture', small, $('div', { className: 'set gfx' }, ...lines.map(row))))
    }
    show()
    this.panel('Graphics', box, done)
  }

  // lines that come by themselves, each with a pause in 60ths of a second. A tap hurries it on
  boot(lines, hue, tick, done, onClose) {
    this.terminal([], [], onClose, hue)
    clearInterval(this.typing)
    const crt = this.crt
    const pre = crt.querySelector('pre')
    let i = 0
    let wait = 30
    let fast = 0
    pre.textContent = '_'
    crt.addEventListener('pointerdown', event => {
      if (event.target.tagName !== 'BUTTON') fast = 1
    })
    this.typing = setInterval(() => {
      if ((wait -= fast ? 12 : 1) > 0) return
      if (i >= lines.length) {
        clearInterval(this.typing)
        return done()
      }
      wait = lines[i][1] * 2
      i++
      pre.textContent = lines.slice(0, i).map(point => point[0]).join('\n') + '\n_'
      pre.scrollTop = 1e5
      crt.scrollTop = 1e5
      tick()
    }, 16)
  }

  // the colour of its phosphor: green, amber or white
  terminal(lines, buttons, onClose, hue = 'green') {
    this.crt?.remove()
    const pre = $('pre')
    const row = $('div', { className: 'row' })
    const crt = this.crt = $('div', { id: 'crt', className: 'full' }, pre, row)
    crt.dataset.hue = hue
    document.body.append(crt)
    this.crtClose = () => {
      crt.remove()
      clearInterval(this.typing)
      this.crt = null
      this.crtClose = null
      onClose?.()
    }
    const show = lines => {
      clearInterval(this.typing)
      const target = lines.join('\n')
      let i = 0
      pre.textContent = ''
      this.typing = setInterval(() => {
        i += 9
        pre.textContent = target.slice(0, i) + (i < target.length ? '█' : '\n_')
        if (i >= target.length) clearInterval(this.typing)
      }, 16)
    }
    for (const [name, act] of buttons) {
      row.append($('button', { onclick: () => {
        this.onKey?.()
        crt.querySelectorAll('.cam,.pad').forEach(element => element.remove())
        const lines = act()
        lines && show(lines)
      } }, name))
    }
    row.append($('button', { onclick: () => this.crtClose() }, 'LEAVE'))
    show(lines)
  }
}

export const fullscreen = { // not offered where the browser has no page fullscreen (some iPhones)
  ok: !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
  get on() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement)
  },
  toggle() {
    const page = document
    const documentElement = page.documentElement
    try {
      const measured = this.on
        ? (page.exitFullscreen || page.webkitExitFullscreen).call(page)
        : (documentElement.requestFullscreen || documentElement.webkitRequestFullscreen).call(documentElement, {
          navigationUI: 'hide'
        })
      measured?.catch?.(() => {})
    } catch {}
  },
  button(cls = '') {
    const element = $('button', { className: cls, onclick: () => this.toggle() })
    const relabel = () => {
      element.textContent = this.on ? 'Exit fullscreen' : 'Fullscreen'
    }
    relabel()
    for (const name of ['fullscreenchange', 'webkitfullscreenchange']) {
      document.addEventListener(name, relabel)
    }
    return element
  }
}

export { $ }
