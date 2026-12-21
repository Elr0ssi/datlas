"use client";
import { useState } from "react";
import s from "../atelier.module.css";
export function Empires({fond,couches}:{fond:string[];couches:{label:string;formes:string[]}[]}) {
 const [index,setIndex]=useState(3);
 const current=couches[index];
 return <><div className={s.tools} role="group" aria-label="Période historique">
 {couches.map((c,i)=><button key={c.label} type="button" aria-pressed={i===index} onClick={()=>setIndex(i)}>{c.label}</button>)}
 </div><figure className={s.figure}><svg viewBox="-12 -56 60 32" role="img" aria-label={`Étendue historique indicative · ${current.label}`}>
 {fond.map((d,i)=><path key={i} d={d} fill="#d8d2e3" fillRule="evenodd" />)}
 {current.formes.map((d,i)=><path key={i} d={d} fill="#6f45f0" fillRule="evenodd" stroke="#54349f" strokeWidth=".15" />)}
 </svg></figure><p className={s.caption} aria-live="polite">{current.label} · Reconstitution indicative</p></>;
}
