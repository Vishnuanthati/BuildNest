import {test,expect} from '@playwright/test';

test('explore rooms and retain interior finishes when switching studio tabs',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/studio');
  await page.getByRole('button',{name:'Interiors',exact:true}).click();
  const panel=page.locator('section.interior');
  await panel.getByLabel('Material palette').selectOption('Terracotta');
  await panel.getByLabel('Wall colour').selectOption('Sage');
  await panel.getByLabel('Floor finish').selectOption('Stone');
  await panel.getByRole('button',{name:'Eye level',exact:true}).click();
  await panel.getByLabel('Lighting').selectOption('Evening');
  await panel.getByRole('button',{name:'Next room'}).click();
  await expect(panel.locator('.room-caption strong')).toHaveText('Kitchen');
  await panel.getByRole('button',{name:'Floor plan',exact:true}).click();
  await panel.getByLabel('Floor',{exact:true}).selectOption('1');
  await expect(panel.getByRole('img',{name:'Concept room plan, Floor 1'})).toBeVisible();
  await page.getByRole('button',{name:'Your design',exact:true}).click();
  await page.getByRole('button',{name:'Interiors',exact:true}).click();
  await expect(panel.getByLabel('Wall colour')).toHaveValue('Sage');
  await expect(panel.getByLabel('Floor finish')).toHaveValue('Stone');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
