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

const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`

export const ICON = {
  hand: I(
    '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2 6.500-5.500 6.500S7 18.500 5.300 15l-1.500-3a1.400 1.400 0 0 1 2.400-1.400L8 13"/>'
  ),
  gun: I('<path d="M3 7h17v4h-8l-1.500 3H8l-1.500 5.500H3L4.500 11H3zM11.500 14l1.500-3"/>'),
  lamp: I('<path d="M3 9.500h9l3.500-2.500v10L12 14.500H3zM18.500 12H22m-4-5 2.500-2M18 17l2.500 2"/>'),
  jump: I('<path d="m6 12 6-6 6 6M12 6v9M5 20h14"/>'),
  duck: I('<path d="m6 7 6 5 6-5M6 13l6 5 6-5"/>')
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

const $ = (t, a = {}, ...k) => {
  const e = document.createElement(t)
  for (const i in a) i in e ? e[i] = a[i] : e.setAttribute(i, a[i])
  e.append(...k)
  return e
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
  const d = $('details', { className: 'fold', open: opened.get(name) ?? open }, $('summary', {}, name, small || ''),
    $('div', {}, body))
  d.addEventListener('toggle', () => opened.set(name, d.open))
  return d
}

// turns a page written as headings with things under them into such sections. open: the names that start open
export function folds(box, open) {
  const out = []
  let cur = null
  for (const e of [...box.childNodes]) {
    if (e.tagName === 'H3') {
      const [name, n] = e.textContent.split('  ')
      out.push(fold(name, open.includes(name), $('small', {}, n || ''), cur = $('div')))
    } else {
      cur ? cur.append(e) : out.push(e)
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
    this.vit = $('div', { id: 'vit' })
    this.top = $('div', { id: 'top' })
    this.am = $('div', { id: 'ammo' })
    this.hr = $('div', { id: 'hurt', className: 'full' })
    this.fl = $('div', { id: 'flash' })
    this.look = $('div', { id: 'look', className: 'touch' })
    this.nub = $('div', { id: 'nub' }, $('i'))
    this.act = $('div', { id: 'act', className: 'touch' })
    this.hud = $('div', { id: 'hud', className: 'full hide' }, ...(this.touch ? [this.look, this.nub] : []), this.hr,
      this.am, this.dot, this.prompt, this.msg, this.vit, ...(this.touch ? [this.act] : []), this.top)
    document.body.append(this.hud, this.fl)
    this.bars = {}
    for (const [k, n] of [['health', 'Health'], ['breath', 'Breath'], ['hold', 'Hold it'], ['food', 'Hunger'], ['water',
      'Thirst'], ['warmth', 'Warmth'], ['rest', 'Rest'], ['lamp', 'Lamp']])
    {
      const u = $('u')
      const d = $('div', {}, n, $('i', {}, u))
      this.vit.append(d)
      this.bars[k] = [d, u]
    }
  }

  say(t, s = 4.5) {
    this.msg.textContent = t
    this.msg.classList.add('on')
    clearTimeout(this.mt)
    this.mt = setTimeout(() => this.msg.classList.remove('on'), s * 1000)
  }

  ammo(a, own) {
    this.am.textContent = a?.length ? `${a[0]} / ${a[1]}` : ''
    document.body.classList.toggle('armed', !!own)
    document.body.classList.toggle('drawn', !!a)
  }

  sights(k) {
    if (k === (this.sk || '')) return
    const c = document.body.classList
    if (this.sk) c.remove('sights', this.sk)
    if (this.sk = k) c.add('sights', k)
  }

  perf(ms, cpu, g) { // frame times on screen, for finding out what stutters on a real phone
    if (!ms) {
      this.pf?.remove()
      this.pf = null
      return
    }
    const p = this.pf ||= (() => {
      const e = $('pre', { id: 'perf' })
      this.hud.append(e)
      e.f = []
      e.t = 0
      return e
    })()
    p.f.push([ms, cpu])
    if (p.f.length > 300) p.f.shift()
    if (performance.now() - p.t < 500) return
    p.t = performance.now()
    const s = p.f.map(f => f[0]).sort((a, b) => a - b)
    const c = p.f.map(f => f[1]).sort((a, b) => a - b)
    const q = (a, k) => a[Math.floor((a.length - 1) * k)].toFixed(0)
    p.textContent = `${(1000 / s[s.length >> 1]).toFixed(0)} fps\nframe ${q(s, .5)} ms, worst ${q(s, 1)}, over 34: ${
      s.filter(v => v > 34).length
    }/${s.length}\nscript ${q(c, .5)} ms, worst ${q(c, 1)}\nsize ${g.R.size.join(' x ')} (${
      (g.R.scale / g.R.t.scale * 100).toFixed(0)
    }%)\ntriangles ${(g.w.tris / 1000).toFixed(0)}k, rooms ${g.w.rooms.size}\n${this.opts.shaders(g.R)}`
  }

  state(lamp, low) {
    const c = document.body.classList
    if (this._l !== lamp) c.toggle('lit', this._l = lamp)
    if (this._c !== low) c.toggle('low', this._c = low)
  }

  hurt() {
    this.hr.classList.remove('on')
    void this.hr.offsetWidth
    this.hr.classList.add('on')
  }

  foe(v) { // how much is left in what he has just hit. Below 0: put it away
    const e = this.fb ||= (() => {
      const u = $('u')
      const d = $('div', { id: 'foe' }, u)
      this.hud.append(d)
      return Object.assign(d, { u })
    })()
    const on = v >= 0
    if (e.on !== on) e.classList.toggle('on', e.on = on)
    if (on && e.v !== v) {
      e.v = v
      e.u.style.width = Math.max(0, v) * 100 + '%'
    }
  }

  flash() {
    this.fl.classList.remove('on')
    void this.fl.offsetWidth
    this.fl.classList.add('on')
  }

  target(t) {
    const k = t ? t.label + '|' + (t.sub || '') : ''
    if (k === this.pk) return
    this.pk = k
    document.body.classList.toggle('aim', !!t)
    this.dot.classList.toggle('on', !!t)
    this.prompt.replaceChildren(
      ...(t ? [$('b', {}, (this.touch ? '' : 'E  ') + t.label), ...(t.sub ? [$('small', {}, t.sub)] : [])] : [])
    )
  }

  dead({ time, text, note, again }) { // over the picture, never hiding it
    const b = $('button', { className: 'btn pri', onclick: () => {
      b.disabled = true
      b.textContent = 'Waking'
      again()
    } }, 'Wake up again')
    const d = $('div', { id: 'dead', className: 'full', role: 'dialog', ariaLabel: 'You died' },
      $('div', {}, $('b', {}, time), $('small', {}, 'survived')),
      $('div', {}, $('p', {}, text), $('small', {}, note), b))
    document.body.append(d)
    setTimeout(() => {
      d.classList.add('on')
      b.focus()
    }, 900)
  }

  // a line in the corner that goes away by itself. Several wait in line under each other
  goal(text, done) {
    const b = this.gl ||= (() => {
      const e = $('div', { id: 'goals', ariaLive: 'polite' })
      this.hud.append(e)
      return e
    })()
    const e = $('div', { className: done ? 'done' : '' }, $('i'), $('span', {}, text))
    b.append(e)
    setTimeout(() => e.classList.add('on'), 40)
    setTimeout(() => e.classList.remove('on'), done ? 5200 : 7500)
    setTimeout(() => e.remove(), done ? 6200 : 8500)
  }

  vitals(v) { // out of sight until one of them matters, or something you did just changed it
    const now = performance.now()
    for (const k in this.bars) {
      const B = this.bars[k]
      const [d, u] = B
      const x = Math.round(v[k] ?? 100)
      if (B.x === undefined) B.x = x
      if (Math.abs(x - B.x) > 2) B.t = now + 5000
      if (B.x !== x) {
        B.x = x
        u.style.width = x + '%'
        d.classList.toggle('low', x < 25)
      } else if (!u.style.width) u.style.width = x + '%'
      const on = x < 45 || now < (B.t || 0) && x < 99
      if (B.on !== on) {
        B.on = on
        d.classList.toggle('off', !on)
      }
    }
  }

  build() { // what is running, and whether something newer is out
    const n = BUILD
    const el = $('div', { id: 'build' }, n.n ? `Build ${n.n}, ${n.date}` : 'Development build')
    if (n.n) {
      ;(this.newest && Date.now() - this.asked < 6e4
        ? this.newest
        : (this.asked = Date.now(), this.newest = fetch('version.json?' + Date.now(), { cache: 'no-store' }).then(r =>
          r.json()
        ))).then(v => {
          if (v.n > n.n) {
            el.append(' ', $('button', { className: 'btn', onclick: () => {
              this.keep?.()
              const q = new URLSearchParams(location.search)
              q.set('b', v.n)
              location.search = q
            } }, `Load build ${v.n}`))
          }
        }).catch(() => {})
    }
    return el
  }

  title({ onStart, has, ship }) {
    const st = this.st = $('div', { id: 'status' }, 'Starting')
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
    this.tt = $('div', { id: 'title', className: 'full boot' }, $('h1', {}, 'Lost in Deep Space'),
      $('p', {},
        'You went to sleep with everyone else. You wake up alone, more than a century late, on a ship half a kilometre long and seven decks high. Keep four things running, eat what you can catch, and see how far the corridors go.'),
      bar, row, st, $('div', { className: 'foot' }, this.build(), ...(ship ? [$('span', {}, 'Ship: ' + ship)] : [])))
    document.body.append(this.tt)
  }

  news(done) {
    if (this.nav) this.nav = { ...this.nav, cur: '', subs: null }
    const go = this.pn
    if (go) { this.onClose = null }
    this.panel('What’s new',
      $('div', { style: 'max-width:66ch' },
        ...NEWS.map(([n, t, w]) => $('div', { className: 'note' }, t, $('small', {}, `${w}. Build ${n}`)))), done)
  }

  // The loading bar (waking.js). fill: be at p (0 to 1) in so many ms. vessel: the ship asleep and awake, the second
  // one uncovered as it fills
  say1(t) {
    this.st.textContent = t
  }

  fill(p, ms) {
    this.filled = [p, performance.now() + ms]
    const [a, b] = [this.bar.querySelectorAll('i, .on'), this.bar.querySelectorAll('.on canvas')]
    for (const [L, x] of [[a, p - 1], [b, 1 - p]]) {
      for (const e of L) {
        e.style.transitionDuration = ms + 'ms'
        e.style.transform = `translateX(${x * 100}%)`
      }
    }
  }

  // goes on from where the plain line was
  vessel(asleep, awake) {
    const on = $('div', { className: 'on' }, awake)
    const line = this.bar.querySelector('i').getBoundingClientRect()
    const all = this.bar.getBoundingClientRect()
    const p = Math.max(0, Math.min(1, (line.right - all.left) / all.width))
    this.bar.append(asleep, on)
    this.bar.classList.add('ship')
    for (const [e, x] of [[on, p - 1], [awake, 1 - p]]) {
      e.style.transform = `translateX(${x * 100}%)`
    }
    on.getBoundingClientRect()
    if (this.filled) {
      this.fill(this.filled[0], Math.max(100, this.filled[1] - performance.now()))
    }
  }

  ready() {
    this.tt.classList.remove('boot')
    this.st.textContent = this.touch
      ? 'Walk with a thumb low on the left, look around anywhere else. Headphones help.'
      : 'WASD to walk, mouse to look, E to use, F for the lamp, Tab for the menu. Headphones help.'
    this.tt.querySelector('#bar').remove()
    this.trow.classList.remove('hide')
  }

  fail(t) {
    this.st.textContent = t
    this.tt.querySelector('#bar')?.remove()
  }

  play() {
    this.tt.classList.add('hide')
    this.hud.classList.remove('hide')
  }

  // One page of the menu, or a panel by itself. nav: { tabs, cur, subs, sub, go }: the tabs along the top and, under
  // them, the pages of the tab that is open
  panel(title, body, onClose) {
    const quiet = !!this.pn || performance.now() - (this.left || -1e4) < 60
    const N = this.nav
    const pick = (L, cur, cls, go) =>
      $('nav', { className: cls }, ...L.map(([k, n]) =>
        $('button', { ...(k === cur ? { 'aria-current': 'page' } : {}), onclick: () =>
          go(k) }, n)
      ))
    this.pn?.remove()
    this.onClose = null
    const p = this.pn = $('div', { className: 'panel full' + (quiet ? ' still' : '') },
      $('div', { className: 'in' },
        $('header', {},
          $('div', { className: 'bar' }, N ? pick(N.tabs, N.cur, 'tabs', k => N.go(k)) : $('h2', {}, title),
            $('button', { className: 'x', ariaLabel: 'Close', innerHTML: I('<path d="M5 5l14 14M19 5 5 19"/>'),
              onclick: () => this.close() })), ...(N?.subs ? [pick(N.subs, N.sub, 'subs', k => N.go(N.cur, k))] : [])),
        body,
        $('div', { className: 'foot' }, this.build(),
          $('button', { className: 'lnk', onclick: () => this.news(onClose) }, 'What’s new'))))
    if (title === 'What’s new') p.querySelector('.lnk').remove()
    this.onClose = onClose
    document.body.append(p)
    for (const e of p.querySelectorAll('[aria-current]')) {
      e.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    }
  }

  bars_(list, v) {
    return list.map(([k, n]) =>
      $('div', { className: 'sys' }, n,
        $('i', {}, $('u', { style: `width:${v[k]}%` + (v[k] < 25 ? ';background:var(--rust)' : '') })),
        Math.round(v[k]) + '%')
    )
  }

  shut() {
    return !!(this.pn || this.crt)
  } // something covers the picture

  close() {
    if (this.pn) {
      this.pn.remove()
      this.pn = null
      this.left = performance.now()
      const f = this.onClose
      this.onClose = null
      f?.()
    }
  }

  bag(g, use, done) { // how he is on top, then everything he carries, by what it is for
    const s = g.save
    const b = $('div')
    const again = f => {
      f()
      const y = this.pn.scrollTop
      const nav = this.nav
      this.swap = 1
      this.close()
      this.swap = 0
      this.nav = nav
      this.bag(g, use, done)
      this.pn.scrollTop = y
    }
    const put = (name, L) => {
      if (L.length) b.append($('h3', {}, name), $('div', { className: 'kit' }, ...L))
    }
    const it = (name, small, n, act, f, k) =>
      $('div', { className: 'it' }, $('span', {}, name, ...(n > 1 ? [$('b', {}, `× ${n}`)] : [])),
        $('small', {}, small), ...(k
          ? [
            $('div', { className: 'acts' }, ...(act ? [$('button', { className: 'btn', onclick: f }, act)] : []),
              $('button', { className: 'btn drop', ariaLabel: 'Put down: ' + name, onclick: () =>
                again(() => g.pack.drop(k)) }, 'Drop'))
          ]
          : act
          ? [$('button', { className: 'btn', onclick: f }, act)]
          : []))
    const kg = g.pack.kg
    const G = { food: [], meds: [], parts: [], gear: [] }
    b.append(
      $('div', { className: 'strip' },
        ...this.bars_([['health', 'Health'], ['food', 'Hunger'], ['water', 'Thirst'], ['warmth', 'Warmth'], ['rest',
          'Rest'], ['lamp', 'Lamp']], s)),
      ...g.body.state.map(t => $('p', { style: 'margin:.1em 0 .4em' }, t + '.')),
      $('div', { className: 'load' + (kg > EASY ? ' much' : '') },
        $('i', {}, $('u', { style: `width:${Math.min(100, kg / MAX * 100)}%` }),
          $('s', { style: `left:${EASY / MAX * 100}%` })),
        $('small', {}, `You carry ${kg.toFixed(1)} of ${MAX} kg` + (kg > EASY ? ', and walk slower for it' : '')))
    )
    put('Weapons', g.arms.owned().map(k => {
      const q = GUNS[k]
      return it(q.name, q.melee
        ? 'Opens what is stuck. Also breaks things'
        : `${s.mag[k]} in it, ${g.arms.loose(k)} loose${g.arms.drums(k) ? ', and a drum' : ''}. ${
          q.big ? 'Your bigger gun' : 'Your pistol'
        }`, 1, 0, null, k)
    }))
    for (const k of Object.keys(ITEMS).filter(k => s.inv[k] > 0)) {
      const [n, w, act] = ITEMS[k]
      G[
        act === 'Eat' || act === 'Drink'
          ? 'food'
          : act === 'Take' || act === 'Use'
          ? 'meds'
          : ['fuse', 'filter', 'gasket', 'coil'].includes(k)
          ? 'parts'
          : 'gear'
      ].push(it(n, `${w}. ${kilos(g.pack.one(k) * s.inv[k])}`, s.inv[k], act, () => again(() => use(k)), k))
    }
    if (s.tracker) {
      const T = s.tracker
      const low = T.c < 70 && s.inv.battery > 0
      G.gear.push(
        it('Motion tracker', `${T.on ? 'On' : 'Off'}, ${Math.round(T.c)}% left. Shows what moves near you`, 1,
          low ? 'Load a cell' : T.on ? 'Switch off' : 'Switch on', () =>
          again(() => low ? g.tracker.load() && (T.on = 1) : g.tracker.toggle()), 'tracker')
      )
    }
    if (!Object.values(G).some(L => L.length)) {
      b.append($('p', {}, 'Nothing in your bag yet. Shelves, desks and lockers are worth a look.'))
    }
    put('Food and drink', G.food)
    put('Medicine', G.meds)
    put('Tools and supplies', G.gear)
    put('Parts for the machines', G.parts)
    put('Seeds',
      Object.entries(s.seeds || {}).filter(e => e[1] > 0).map(([k, n]) =>
        it(SEEDS[k].name, 'For a box of earth and a little water', n)
      ))
    {
      const bs = []
      put('Tapes', (s.tapes || []).map(i => {
        const on = () => g.tape && !g.tape.dead && g.tape.i === i
        const e = it(TAPES[i].name, TAPES[i].by, 1, 'Play', () => {
          g.playTape(i)
          for (const f of bs) f()
        })
        const B = e.lastChild
        bs.push(() => {
          B.textContent = on() ? 'Stop' : 'Play'
        })
        bs.at(-1)()
        return e
      }))
    }
    {
      const B = Object.entries(SIGNS).map((
        [k, v]
      ) => [k, $('button', { className: 'btn', title: v[1], ariaLabel: v[1], onclick: () => {
        g.chalk.hold(k)
        if (g.chalk.sign) {
          this.close()
        } else {
          B.forEach(q => q[1].removeAttribute('aria-pressed'))
        }
      } }, v[0])])
      for (const [k, e] of B) {
        if (g.chalk.sign === k) e.setAttribute('aria-pressed', 'true')
      }
      b.append($('h3', {}, 'A stub of chalk'), $('div', { className: 'chalk' }, ...B.map(e => e[1])),
        $('small', { style: 'color:#a3a295' },
          g.chalk.sign ? 'In your hand. Press the sign again to put it away.' : 'Pick a sign, then a bare wall.'))
    }
    this.panel('Bag', b, done)
  }

  // the first page of the journal: what he has on his mind, the ship, and how far he has come
  today(g, done) {
    const s = g.save
    const O = g.goals.open
    const row = (a, b) => $('div', {}, $('span', {}, a), $('span', {}, b))
    this.panel('Today', $('div', {}, $('h3', {}, 'On your mind'), ...(O.length
      ? [$('div', { className: 'kit' }, ...O.map(t => $('div', { className: 'it' }, $('span', {}, t))))]
      : [$('p', {}, 'Nothing pressing.')]), $('h3', {}, 'The ship, as far as you can tell'),
      $('div', { className: 'strip' },
        ...this.bars_([['power', 'Power'], ['air', 'Air'], ['water', 'Water'], ['heat', 'Heat']], s.ship)),
      $('h3', {}, 'This life'),
      $('div', { className: 'ctl' }, row('Alive for', hours(s.played)), row('Day', 1 + Math.floor(s.hours / 24)),
        row('Rooms seen', s.seen), row('Walked', `${(s.dist / 1000).toFixed(1)} km`))), done)
  }

  page(img, at) {
    this.pg?.remove()
    const p = this.pg = $('img', { id: 'page', src: img, alt: /^Four/.test(at) ? at : 'Pencil drawing. ' + at })
    this.hud.append(p)
    setTimeout(() => p.classList.add('on'), 60)
    setTimeout(() => p.classList.remove('on'), 5200)
    setTimeout(() => p.remove(), 6400)
  }

  sketches(g, done) {
    const S = book().reverse()
    const boo = p => /boo|left/.test(p.id)
    this.panel('Sketches', S.length
      ? $('div', { className: 'book' },
        ...S.map(p =>
          $('figure', { className: boo(p) ? 'big' : '' }, $('button', { ariaLabel: 'Enlarge or shrink', onclick: e =>
            e.currentTarget.parentNode.classList.toggle('big') },
            $('img', { src: p.img, alt: (boo(p) ? 'Photographs. ' : 'Pencil drawing. ') + p.at })),
            $('figcaption', {}, p.at, $('small', {}, `Day ${p.day}`)))
        ))
      : $('p', {}, 'Empty pages. Sit down somewhere worth remembering, and draw what you see.'), done)
  }

  notes(g, done) {
    const L = g.save.notes
    const b = $('div', { style: 'max-width:66ch' })
    const loose = L.filter(n => !(n.life >= 0)).slice(-60).reverse()
    if (!L.length) {
      b.append($('p', {}, 'Nothing yet. People left notes on desks, bunks and shelves.'))
    }
    const lives = new Map()
    for (const n of L) {
      if (n.life >= 0) lives.set(n.life, [...(lives.get(n.life) || []), n])
    }
    if (lives.size) b.append($('h3', {}, 'Diaries'))
    for (const P of [...lives.values()].reverse()) {
      b.append(
        $('details', { className: 'life', open: P.length < 5 },
          $('summary', {}, `${P[0].who}, ${P[0].job}`,
            $('small', {}, P.length < 5 ? `${P.length} of 5 pages` : 'all 5 pages')), ...P.sort((a, b) =>
            a.part - b.part).map(n => $('p', {}, n.text, $('small', {}, `Year ${n.year}`))))
      )
    }
    if (loose.length) b.append($('h3', {}, 'Loose pages'))
    for (const n of loose) {
      b.append($('div', { className: 'note' }, n.text, $('small', {}, `${n.who}, year ${n.year}`)))
    }
    this.panel('Notes', b, done)
  }

  // The pages under Settings, in the game and from the start menu
  options(k, g, done) {
    if (k === 'gfx') {
      this.graphics(g, done)
    } else if (k === 'keys') {
      this.controls(done)
    } else if (k === 'dev') {
      this.opts.dev(done)
    } else {
      this.settings(g, done)
    }
  }

  // from the start menu
  setup(k = 'set') {
    this.nav = { tabs: OPTIONS, cur: k, go: k => this.setup(k) }
    this.options(k, null)
  }

  settings(g, done) {
    const o = this.opts
    const slide = (n, k, lo, hi) =>
      $('label', {}, n, $('input', { type: 'range', min: lo, max: hi, step: .05, value: o[k], oninput: e => {
        o[k] = +e.target.value
      } }))
    const snd = $('select', { onchange: () => {
      g?.store()
      o.onSound(snd.value)
    } },
      ...[['simple', 'Simple'], ['full', 'Advanced']].map(([t, n]) =>
        $('option', { value: t, selected: t === o.sound }, n)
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
      const W = innerWidth
      const H = innerHeight
      const up = H > W
      const k = 170 / Math.max(W, H)
      const a = $('i')
      const b = $('i', { className: 'gun' })
      const pic = $('div', { className: 'phone', ariaHidden: 'true' }, a, b)
      pic.style.width = W * k + 'px'
      pic.style.height = H * k + 'px'
      const show = () => {
        const z = zone()
        for (const [e, h] of [[a, z.h], [b, z.gun]]) {
          e.style.width = z.w * 100 + '%'
          e.style.height = h * 100 + '%'
        }
      }
      const slide = (n, q, lo, hi) =>
        $('label', {}, n, $('input', { type: 'range', min: lo, max: hi, step: .01, value: zone()[q], oninput: e => {
          setZone({ [q]: +e.target.value })
          show()
        } }))
      box.replaceChildren($('h3', {}, up ? 'Walking area, phone upright' : 'Walking area, phone on its side'),
        $('p', {},
          'A thumb that starts in here walks. Anywhere else it looks around. The line is its height with a weapon out. Turn the phone to set the other way.'),
        pic, slide('Height', 'h', .12, .9), slide('Height with a weapon out', 'gun', .12, .9),
        slide('Width', 'w', .2, .6), $('div', { className: 'row' }, $('button', { className: 'btn', onclick: () => {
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
          ...keysOf(this.touch).map(([n, k]) => $('div', {}, $('span', {}, n), $('span', {}, k))))), done)
  }

  help(done) {
    this.panel('How to play', helpPage($, fold, this.touch), done)
  }

  graphics(g, done) { // every setting in gfx.js, with the presets on top
    const o = this.opts
    const G = o.gfx
    const was = Gfx.read(o.started)
    const again = $('button', { className: 'btn pri', onclick: () => {
      g?.store()
      o.restart()
    } }, 'Restart the game with these')
    const S = {}
    const sums = []
    const note = $('small', {})
    const show = () => {
      const due = DIALS.some(i => !i.live && G.get(i.k) !== was.get(i.k))
      again.classList.toggle('hide', !due)
      own.hidden = !G.own
      own.textContent = `${PRESETS[G.base][0]}, changed`
      base.value = G.own ? '' : G.base
      for (const i of DIALS) S[i.k].value = G.get(i.k)
      for (const [e, L] of sums) {
        const n = L.filter(i => G.set[i.k] !== undefined).length
        e.textContent = n ? `${n} changed` : ''
      }
      note.textContent = G.own
        ? `${G.own} changed from ${PRESETS[G.base][0]}. Choose a preset to put everything back.`
        : 'Choose the one nearest to what you have, then change what you like.'
    }
    const own = $('option', { value: '' })
    const base = $('select', { onchange: () => {
      if (!base.value) return show()
      G.base = base.value
      G.set = {}
      o.onGfx()
      show()
    } }, own, ...Object.entries(PRESETS).map(([k, [n]]) => $('option', { value: k }, n)))
    const row = i =>
      $('div', {},
        $('label', {}, $('span', {}, i.n, ...(i.live ? [] : [tag()])), S[i.k] = $('select', { onchange: e => {
          G.put(i.k, e.target.value)
          o.onGfx()
          show()
        } }, ...Object.entries(i.of).sort((a, b) =>
          i.k === 'paint' ? Object.values(a[1][1])[0] - Object.values(b[1][1])[0] : 0
        ).map(([k, [n]]) =>
          $('option', { value: k }, n)
        ))), i.say && $('p', {}, i.say))
    const box = $('div', { className: 'set gfx' }, $('label', {}, 'Preset', base), $('p', {}, note),
      $('div', { className: 'due' }, again))
    const rest = DIALS.filter(i => !Object.values(PARTS).flat().includes(i.k))
    for (const [name, ks] of Object.entries(PARTS)) {
      const L = [...ks.map(k => DIALS.find(i => i.k === k)), ...(name === 'The ship' ? rest : [])]
      const e = $('small')
      sums.push([e, L])
      box.append(fold(name, name === 'Picture', e, $('div', { className: 'set gfx' }, ...L.map(row))))
    }
    show()
    this.panel('Graphics', box, done)
  }

  // lines that come by themselves, each with a pause in 60ths of a second. A tap hurries it on
  boot(L, hue, tick, done, onClose) {
    this.terminal([], [], onClose, hue)
    clearInterval(this.ty)
    const el = this.crt
    const pre = el.querySelector('pre')
    let i = 0
    let w = 30
    let fast = 0
    pre.textContent = '_'
    el.addEventListener('pointerdown', e => {
      if (e.target.tagName !== 'BUTTON') fast = 1
    })
    this.ty = setInterval(() => {
      if ((w -= fast ? 12 : 1) > 0) return
      if (i >= L.length) {
        clearInterval(this.ty)
        return done()
      }
      w = L[i][1] * 2
      i++
      pre.textContent = L.slice(0, i).map(l => l[0]).join('\n') + '\n_'
      pre.scrollTop = 1e5
      el.scrollTop = 1e5
      tick()
    }, 16)
  }

  // the colour of its phosphor: green, amber or white
  terminal(lines, buttons, onClose, hue = 'green') {
    this.crt?.remove()
    const pre = $('pre')
    const row = $('div', { className: 'row' })
    const el = this.crt = $('div', { id: 'crt', className: 'full' }, pre, row)
    el.dataset.hue = hue
    document.body.append(el)
    this.crtClose = () => {
      el.remove()
      clearInterval(this.ty)
      this.crt = null
      this.crtClose = null
      onClose?.()
    }
    const show = L => {
      clearInterval(this.ty)
      const t = L.join('\n')
      let i = 0
      pre.textContent = ''
      this.ty = setInterval(() => {
        i += 9
        pre.textContent = t.slice(0, i) + (i < t.length ? '█' : '\n_')
        if (i >= t.length) clearInterval(this.ty)
      }, 16)
    }
    for (const [n, f] of buttons) {
      row.append($('button', { onclick: () => {
        this.onKey?.()
        el.querySelectorAll('.cam,.pad').forEach(e => e.remove())
        const L = f()
        L && show(L)
      } }, n))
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
    const d = document
    const e = d.documentElement
    try {
      const p = this.on
        ? (d.exitFullscreen || d.webkitExitFullscreen).call(d)
        : (e.requestFullscreen || e.webkitRequestFullscreen).call(e, { navigationUI: 'hide' })
      p?.catch?.(() => {})
    } catch {}
  },
  button(cls = '') {
    const b = $('button', { className: cls, onclick: () => this.toggle() })
    const f = () => {
      b.textContent = this.on ? 'Exit fullscreen' : 'Fullscreen'
    }
    f()
    for (const n of ['fullscreenchange', 'webkitfullscreenchange']) {
      document.addEventListener(n, f)
    }
    return b
  }
}

export { $ }
