import {test,expect} from '@playwright/test';

test('compare two properties, view costs and restore a saved search',async({page})=>{
 await page.goto('/discover');
 await page.getByLabel('Compare',{exact:true}).nth(0).check();
 await page.getByLabel('Compare',{exact:true}).nth(1).check();
 await expect(page.getByRole('table')).toBeVisible();
 await page.getByRole('button',{name:'View cost and locality details'}).first().click();
 await expect(page.getByRole('dialog')).toContainText('Base price');
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByLabel('Buy or rent').selectOption('Rent');
 await page.getByRole('button',{name:'Save search on device'}).click();
 await page.reload();
 await page.getByRole('button',{name:'Load saved search'}).click();
 await expect(page.getByLabel('Buy or rent')).toHaveValue('Rent');
 await expect(page.getByText('Courtyard Apartments',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Property services',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Approved providers'})).toBeVisible();
});
