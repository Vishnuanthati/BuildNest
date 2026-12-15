import { describe, expect, it } from 'vitest';
import {
  applyNaturalLanguageEdit,
  computeConstructionEstimate,
  computeConstructionTimeline,
  computeExpansionPlan,
  defaultDesignBrief,
  generateBuildingPlan,
} from '../src/lib/design-studio';

describe('AI Building Design Studio engine', () => {
  it('generates synchronized 2D/3D building plan from brief and prompt preferences', () => {
    const plan = generateBuildingPlan({
      ...defaultDesignBrief,
      naturalPrompt:
        'I want a modern two-floor building with three bedrooms, a spacious living room, car parking, a small garden, white exterior walls and a modern interior design.',
    });

    expect(plan.floors).toBe(2);
    expect(plan.rooms.filter((r) => r.kind === 'bedroom').length).toBe(3);
    expect(plan.rooms.some((r) => r.kind === 'living')).toBe(true);
    expect(plan.rooms.some((r) => r.kind === 'kitchen')).toBe(true);
    expect(plan.rooms.some((r) => r.kind === 'parking')).toBe(true);
    expect(plan.rooms.some((r) => r.kind === 'garden')).toBe(true);
    expect(plan.utilizedPlotPct).toBeGreaterThan(0);
    expect(plan.utilizedPlotPct).toBeLessThan(100);
  });

  it('applies natural language edit commands dynamically to 2D/3D plan state', () => {
    const base = generateBuildingPlan(defaultDesignBrief);

    const c1 = applyNaturalLanguageEdit(base, 'Change the building colour to cream and brown.');
    expect(c1.plan.style.exteriorColor).toBe('#F5EFE2');
    expect(c1.plan.style.accentColor).toBe('#7A543E');

    const c2 = applyNaturalLanguageEdit(c1.plan, 'Increase the size of the living room.');
    const oldLiving = c1.plan.rooms.find((r) => r.kind === 'living')!;
    const newLiving = c2.plan.rooms.find((r) => r.kind === 'living')!;
    expect(newLiving.widthFt).toBeGreaterThan(oldLiving.widthFt);

    const c3 = applyNaturalLanguageEdit(c2.plan, 'Add another bedroom.');
    expect(c3.plan.rooms.filter((r) => r.kind === 'bedroom').length).toBe(
      c2.plan.rooms.filter((r) => r.kind === 'bedroom').length + 1
    );

    const c4 = applyNaturalLanguageEdit(c3.plan, 'Change the kitchen into a modular kitchen.');
    expect(c4.plan.style.kitchenStyle).toBe('Modular Kitchen');

    const c5 = applyNaturalLanguageEdit(c4.plan, 'Add a balcony to the first floor.');
    expect(c5.plan.features.balconyFloors.length).toBeGreaterThan(0);

    const c6 = applyNaturalLanguageEdit(c5.plan, 'Add wooden flooring to the bedrooms.');
    expect(c6.plan.style.bedroomFlooring).toBe('Engineered Oak Wood');
    expect(c6.plan.rooms.filter((r) => r.kind === 'bedroom').every((r) => r.flooring === 'Engineered Oak Wood')).toBe(true);
  });

  it('estimates 11 workforce trades, 14 materials, 3 budget tiers, and 13 construction phases', () => {
    const plan = generateBuildingPlan(defaultDesignBrief);
    const econ = computeConstructionEstimate(plan, defaultDesignBrief, 'Economy');
    const std = computeConstructionEstimate(plan, defaultDesignBrief, 'Standard');
    const prem = computeConstructionEstimate(plan, defaultDesignBrief, 'Premium');

    expect(std.workforce.length).toBe(11);
    expect(std.materials.length).toBe(14);
    expect(econ.totalEstimatedCostInr).toBeLessThan(std.totalEstimatedCostInr);
    expect(std.totalEstimatedCostInr).toBeLessThan(prem.totalEstimatedCostInr);

    const timeline = computeConstructionTimeline(plan, std);
    expect(timeline.phases.length).toBe(13);
    expect(timeline.totalDurationDays).toBeGreaterThan(100);
    expect(timeline.totalDurationMonths).toBeGreaterThan(3);
  });

  it('computes future expansion plan with before/after delta and structural disclaimer', () => {
    const base = generateBuildingPlan(defaultDesignBrief);
    const report = computeExpansionPlan(base, defaultDesignBrief, 'Standard', {
      addFloors: 1,
      addRooms: 1,
      extendBuildingSqFt: 0,
      terraceGarden: true,
      rooftopSeating: true,
      penthouse: false,
      additionalBalconies: true,
      expandParking: false,
      solarPanels: true,
      existingStructure: {
        foundationType: 'Isolated Footing',
        columnGrid: '9x15 RCC',
        buildingAgeYears: 2,
        loadBearingWall: false,
      },
    });

    expect(report.proposedPlan.floors).toBe(base.floors + 1);
    expect(report.addedBuiltUpSqFt).toBeGreaterThan(0);
    expect(report.additionalCostInr).toBeGreaterThan(0);
    expect(report.structuralIndicators.length).toBe(3);
    expect(report.safetyDisclaimer).toMatch(/licensed structural engineer/i);
  });
});
