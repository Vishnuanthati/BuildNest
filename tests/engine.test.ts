import {describe,it,expect} from 'vitest';
import {calculate,sampleSite,concepts,roadMetres,toMetres,geometry,fit,schedule,defaultSchedule,noEvidence,workingDate} from '../src/lib/engine';
const site={...sampleSite,confirmed:true};
describe('rules and measurement provenance',()=>{
 it('requires confirmation before producing an envelope',()=>expect(calculate(sampleSite).footprint).toBeUndefined());
 it.each(['R1','R2'] as const)('supports %s sample residential use',zone=>{const r=calculate({...site,zone});expect(r.status).toBe('Preliminary Feasibility');expect(r.front).toBe(1.5);expect(r.side).toBe(1);expect(r.area).toBeCloseTo(185.80608,5);expect(r.footprint).toBeCloseTo(129.84608,5)});
 it('converts plot dimensions exactly and classifies nominal roads separately',()=>{expect(toMetres(40,'ft')).toBe(12.192);expect(roadMetres(40,'ft')).toBe(12);expect(roadMetres(40.1,'ft')).toBeCloseTo(12.22248)});
 it.each([[100,undefined],[100.01,1],[200,1],[200.01,1],[300,1],[300.01,undefined]])('handles area boundary %s', (area,side)=>{const r=calculate({...site,unit:'m',width:10,depth:area/10,road:12});expect(r.side).toBe(side)});
 it.each([[8.99,undefined],[9,2],[12,2],[12.001,3],[18,3],[24,3],[24.001,undefined]])('handles road boundary %s',(road,front)=>{const r=calculate({...site,unit:'m',width:10,depth:25,road});expect(r.front).toBe(front)});
 it('selects the height-conditioned side setback above 200 m²',()=>{const s={...site,unit:'m' as const,width:10,depth:25,road:12};expect(calculate(s,undefined,7).side).toBe(1);expect(calculate(s,undefined,7.01).side).toBe(1.5)});
 it('never upgrades user confirmation into live verification',()=>{const r=calculate({...site,sample:false});expect(r.status).toBe('Needs Verification');expect(r.footprint).toBeUndefined();expect(r.missing).toContain('Verified parcel boundary')});
 it('rejects ambiguous parcel matches even with other evidence',()=>{const r=calculate({...site,sample:false},{...noEvidence,parcelMatches:2,jurisdiction:true,zone:true,restrictions:true,rulesCurrent:true});expect(r.missing).toEqual(['Ambiguous parcel match'])});
 it('records the rule version with a result',()=>expect(calculate(site,{...noEvidence,ruleVersion:'next-version'}).version).toBe('next-version'));
 it('preserves road classification when displaying the same measurement in metres',()=>{const converted={...site,unit:'m' as const,width:12.192,depth:15.24,road:12.192,roadOriginFeet:40};expect(calculate(converted).road).toBe(12);expect(calculate(converted).footprint).toBeCloseTo(calculate(site).footprint!,8)});
 it('blocks unsupported zones, uses and area',()=>{expect(calculate({...site,zone:'Other'}).footprint).toBeUndefined();expect(calculate({...site,use:'Other'}).footprint).toBeUndefined()});
});
describe('shared geometry contract',()=>{
 it('places one model with identical checked coordinates for both renderers',()=>{const r=calculate(site),g=geometry(r,concepts[0]);expect(g.x).toBeCloseTo((r.width-9)/2);expect(g.y).toBeCloseTo((r.depth-11)/2);expect(fit(r,concepts[0])).toBe('Fits Checked Limits');expect(fit(r,concepts[1])).toBe('Exceeds Checked Limits')});
 it('rotation and translation change fit without changing built-up area',()=>{const r=calculate(site);const rotated={...concepts[0],rotation:90 as const};expect(geometry(r,rotated).width).toBe(11);expect(geometry(r,rotated).builtUp).toBe(198);expect(fit(r,rotated)).toBe('Exceeds Checked Limits');expect(fit(r,{...concepts[0],x:3})).toBe('Exceeds Checked Limits')});
 it('unverified rules never produce a fit pass',()=>expect(fit(calculate(sampleSite),concepts[0])).toBe('Needs Verification'));
});
describe('working-calendar dependency scheduler',()=>{
 it('skips weekends and holidays',()=>expect(workingDate('2027-01-02',0,{workdays:[1,2,3,4,5],holidays:['2027-01-04']})).toBe('2027-01-05'));
 it('overlaps MEP and finishing, joins both at handover',()=>{const s=schedule(concepts[0],defaultSchedule),m=s.phases.find(p=>p.id==='mep')!,f=s.phases.find(p=>p.id==='finish')!,h=s.phases.find(p=>p.id==='handover')!;expect(m.lateStart).toBe(f.lateStart);expect(h.lateStart).toBe(Math.max(m.lateEnd,f.lateEnd));expect(f.critical).toBe(true);expect(m.critical).toBe(false)});
 it('recalculates after design, working calendar, and material changes',()=>{const base=schedule(concepts[0],defaultSchedule);expect(schedule({...concepts[0],floors:3},defaultSchedule).totalMax).toBeGreaterThan(base.totalMax);expect(schedule(concepts[0],{...defaultSchedule,workdays:[1,2,3,4,5]}).latest>base.latest).toBe(true);expect(schedule(concepts[0],{...defaultSchedule,lead:200}).totalMax).toBeGreaterThan(base.totalMax)});
 it('labels contractor durations and respects their bounds',()=>{const s=schedule(concepts[0],{...defaultSchedule,overrides:{site:[20,25]}});expect(s.phases[0].source).toBe('Contractor-provided');expect(s.phases[0].min).toBe(20)});
 it('rejects invalid dates, inverted durations and no working days',()=>{expect(()=>schedule(concepts[0],{...defaultSchedule,start:'2027-02-30'})).toThrow();expect(()=>schedule(concepts[0],{...defaultSchedule,workdays:[]})).toThrow();expect(()=>schedule(concepts[0],{...defaultSchedule,overrides:{site:[20,10]}})).toThrow()});
});
